import { Check, Play, Plus, Star, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { CodeBlock } from '@/components/learning/CodeBlock';
import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { useNatal } from '@/components/natal/kit';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Choice';
import { Text } from '@/components/ui/Text';
import {
  type ListCond,
  type ListJoin,
  type ListLevel,
  type ListOp,
  opsFor,
  sameRows,
  select,
  sqlText,
  valuesOf,
} from '@/domain/games/natal/lista';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Draft = { col?: string; op?: ListOp; value?: string | number };
const done = (d: Draft): d is ListCond => d.col !== undefined && d.op !== undefined && d.value !== undefined;
const OP_TEXT: Record<ListOp, string> = {
  '=': '=',
  '!=': '≠',
  '>': '>',
  '<': '<',
  '>=': '≥',
  '<=': '≤',
};

/**
 * Lista do Bom Velhinho: as linhas com estrela são as que a consulta precisa devolver. A
 * pessoa monta o WHERE (coluna, comparação e valor; com duas condições, AND ou OR) e roda.
 */
export default function ListaGame() {
  const run = useGameRun<ListLevel>('natal-lista', (l) => l.queries.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<ListLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const { read } = useReading();
  const table = run.level.table;
  const q = run.level.queries[run.index];
  const [drafts, setDrafts] = useState<Draft[]>([{}]);
  const [join, setJoin] = useState<ListJoin>('AND');
  const [result, setResult] = useState<string[] | null>(null);
  const [tries, setTries] = useState(0);
  const conds = drafts.filter(done);
  const ready = conds.length === drafts.length;
  const solved = result !== null && sameRows(result, q.target);
  const t = spoken.natal.lista;

  const edit = (i: number, change: Draft) => {
    if (result) return;
    setDrafts((ds) => ds.map((d, k) => (k === i ? { ...d, ...change } : d)));
  };
  const execute = () => {
    const rows = select(table.rows, conds, join);
    const right = sameRows(rows, q.target);
    if (tries === 0) run.answer(right);
    setResult(rows);
    if (right) {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      setTries((x) => x + 1);
      run.miss();
    }
  };

  const footer = solved ? (
    <SolvedPanel run={run} title={t.right} body={q.explanation} />
  ) : result ? (
    <MissPanel tries={tries} title={t.wrong} body={t.wrongBody} hint={q.hint} onRetry={() => setResult(null)} />
  ) : (
    <Button label="Rodar consulta" leadingIcon={Play} onPress={execute} disabled={!ready} testID="lista-run" />
  );

  return (
    <GameScreen
      run={run}
      tip={t.tip}
      footer={footer}
      unit="Consulta"
      summary={{
        title: 'Duende do banco de dados!',
        body: 'Você escreveu consultas SQL de verdade. O mesmo WHERE filtra pedidos de lojas, alunos de escolas e músicas de aplicativos.',
      }}>
      <View style={styles.ask}>
        <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header">
          {q.ask}
        </Text>
        <ListenButton text={q.ask} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={[styles.table, { borderColor: c.border }]} testID="lista-table">
          <View style={[styles.tr, { backgroundColor: n.red }]}>
            <View style={styles.mark} />
            {table.columns.map((col) => (
              <Text key={col.id} variant="small" color="#FFFFFF" style={styles.td}>
                {col.label}
              </Text>
            ))}
          </View>
          {table.rows.map((row) => {
            const wanted = q.target.includes(row.id);
            const got = result?.includes(row.id) ?? false;
            const bad = result !== null && wanted !== got;
            return (
              <View
                key={row.id}
                testID={`lista-row-${row.id}`}
                accessibilityLabel={`${table.columns.map((col) => `${col.label} ${row.cells[col.id]}`).join(', ')}${wanted ? '. Marcada' : ''}`}
                style={[
                  styles.tr,
                  {
                    borderTopColor: c.border,
                    backgroundColor: bad ? c.dangerSoft : wanted ? c.warningSoft : c.surface,
                  },
                ]}>
                <View style={styles.mark}>{wanted ? <Star size={14} color={n.goldDeep} fill={n.gold} /> : null}</View>
                {table.columns.map((col) => (
                  <Text key={col.id} variant="callout" style={styles.td}>
                    {String(row.cells[col.id])}
                  </Text>
                ))}
                <View style={styles.mark}>
                  {result !== null && got ? <Check size={14} color={bad ? c.danger : c.success} /> : null}
                  {bad && !got ? <X size={14} color={c.danger} /> : null}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <CodeBlock lines={[sqlText(table, conds, join)]} lang="sql" testID="lista-sql" />

      {drafts.map((d, i) => {
        const col = table.columns.find((x) => x.id === d.col);
        return (
          <View key={i} style={[styles.builder, { borderColor: c.border }]}>
            {i > 0 ? (
              <View style={styles.chips}>
                {(['AND', 'OR'] as const).map((j) => (
                  <Chip
                    key={j}
                    label={j}
                    role="radio"
                    selected={join === j}
                    onPress={() => !result && setJoin(j)}
                    testID={`lista-join-${j}`}
                  />
                ))}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Tirar a segunda condição"
                  onPress={() => !result && setDrafts((ds) => ds.slice(0, 1))}
                  hitSlop={8}
                  testID="lista-drop">
                  <X size={18} color={c.textMuted} />
                </Pressable>
              </View>
            ) : null}
            <Text variant="small" color="textMuted">
              Coluna
            </Text>
            <View style={styles.chips}>
              {table.columns.map((x) => (
                <Chip
                  key={x.id}
                  label={x.label}
                  role="radio"
                  selected={d.col === x.id}
                  onPress={() => edit(i, { col: x.id, op: undefined, value: undefined })}
                  testID={`lista-${i}-col-${x.id}`}
                />
              ))}
            </View>
            {col ? (
              <>
                <Text variant="small" color="textMuted">
                  Comparação
                </Text>
                <View style={styles.chips}>
                  {opsFor(col.kind).map((op) => (
                    <Chip
                      key={op}
                      label={OP_TEXT[op]}
                      role="radio"
                      selected={d.op === op}
                      onPress={() => edit(i, { op })}
                      testID={`lista-${i}-op-${op}`}
                    />
                  ))}
                </View>
                <Text variant="small" color="textMuted">
                  Valor
                </Text>
                <View style={styles.chips}>
                  {valuesOf(table, col.id).map((v) => (
                    <Chip
                      key={String(v)}
                      label={String(v)}
                      role="radio"
                      selected={d.value === v}
                      onPress={() => edit(i, { value: v })}
                      testID={`lista-${i}-val-${v}`}
                    />
                  ))}
                </View>
              </>
            ) : null}
          </View>
        );
      })}
      {drafts.length < q.maxConds && !result ? (
        <Button
          label="Juntar outra condição"
          variant="outline"
          leadingIcon={Plus}
          onPress={() => setDrafts((ds) => [...ds, {}])}
          testID="lista-add"
        />
      ) : null}
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  table: { borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  tr: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'transparent',
  },
  td: { width: 84, paddingHorizontal: space.xs },
  mark: { width: 24, alignItems: 'center' },
  builder: {
    gap: space.xs,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.xs,
  },
});
