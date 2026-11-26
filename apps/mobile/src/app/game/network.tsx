import { BookUser, Building2, Check, Globe, Laptop, type LucideIcon, Mail, Printer, Router, Server, Smartphone, Tv, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { Text } from '@/components/ui/Text';
import { deliver, type NetKind, type NetworkLevel } from '@/domain/games/network';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, typography } from '@/theme/tokens';

const ICONS: Record<NetKind, LucideIcon> = {
  laptop: Laptop,
  phone: Smartphone,
  printer: Printer,
  tv: Tv,
  server: Server,
  office: Building2,
  internet: Globe,
};

/**
 * Monte sua Rede: cada pacote tem um endereço, e quem joga faz o papel do roteador. Ensina IP
 * (o número de cada aparelho), o roteador (dentro ou fora de casa), o DNS (nome vira número)
 * e as rotas (o começo do endereço decide o caminho).
 */
export default function NetworkGame() {
  const run = useGameRun<NetworkLevel>('network', (l) => l.packets.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<NetworkLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const level = run.level;
  const packet = level.packets[run.index];
  const answer = deliver(level, packet.to);
  const [chosen, setChosen] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const solved = chosen !== null && chosen === answer;

  const pick = (id: string) => {
    if (solved || wrong.includes(id)) return;
    const right = id === answer;
    if (wrong.length === 0) run.answer(right);
    setChosen(id);
    if (right) {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      setWrong((w) => [...w, id]);
      run.miss();
    }
  };

  const nameOf = (id: string) => level.targets.find((t) => t.id === id)?.name ?? id;

  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.network.right} body={packet.explanation} />
  ) : chosen !== null ? (
    <MissPanel tries={wrong.length} title={spoken.network.wrong} body={spoken.network.wrongBody} hint={packet.hint} onRetry={() => setChosen(null)} />
  ) : null;

  return (
    <GameScreen
      run={run}
      tip={spoken.network.tip}
      footer={footer}
      unit="Pacote"
      summary={{
        title: 'Rede no ar!',
        body: 'IP é o endereço, o DNS troca nomes por números e o roteador escolhe o caminho. É assim que cada mensagem sua chega ao lugar certo.',
      }}>
      <View style={[styles.packet, { backgroundColor: c.surface, borderColor: c.accent }]} testID="network-packet">
        <View style={[styles.packetIcon, { backgroundColor: c.accent }]}>
          <Mail size={20} color={c.onAccent} />
        </View>
        <View style={styles.flex}>
          <Text variant="caption" color="textMuted">
            Pacote
          </Text>
          <Text variant="bodyStrong" style={read('bodyStrong')}>
            {packet.what}
          </Text>
          <View style={styles.toRow}>
            <Text variant="callout" color="textMuted">
              Para:
            </Text>
            <RNText style={[typography.code, { color: c.text }]} testID="network-to">
              {packet.to}
            </RNText>
          </View>
        </View>
        <ListenButton text={spoken.network.question(packet)} />
      </View>

      {level.dns.length ? (
        <Table icon={BookUser} title="Agenda de nomes (DNS)" rows={level.dns.map((d) => [d.name, d.ip])} label="Agenda de nomes" />
      ) : null}
      {level.routes.length ? (
        <Table
          icon={Router}
          title="Regras do roteador"
          rows={level.routes.map((r) => [r.prefix === '*' ? 'qualquer outro' : `começa com ${r.prefix}`, nameOf(r.to)])}
          label="Regras do roteador"
        />
      ) : null}

      <Text variant="subheading" accessibilityRole="header">
        Para onde vai?
      </Text>
      <View style={styles.grid}>
        {level.targets.map((t) => {
          const Icon = ICONS[t.kind];
          const ok = solved && t.id === answer;
          const bad = wrong.includes(t.id);
          return (
            <Pressable
              key={t.id}
              testID={`network-target-${t.id}`}
              accessibilityRole="button"
              accessibilityLabel={`${t.name}${t.ip ? `, endereço ${t.ip}` : ''}${ok ? ', certo' : bad ? ', não é este' : ''}`}
              disabled={solved || bad}
              onPress={() => pick(t.id)}
              style={(s) => [
                styles.target,
                {
                  borderColor: ok ? c.success : bad ? c.danger : c.border,
                  backgroundColor: ok ? c.successSoft : bad ? c.dangerSoft : s.pressed || isHovered(s) ? c.surfaceMuted : c.surface,
                },
              ]}>
              <View style={styles.targetHead}>
                <Icon size={24} color={ok ? c.success : bad ? c.danger : c.text} />
                {ok ? <Check size={16} color={c.success} strokeWidth={3} /> : bad ? <X size={16} color={c.danger} strokeWidth={3} /> : null}
              </View>
              <Text variant="bodyStrong" numberOfLines={2}>
                {t.name}
              </Text>
              <RNText style={[typography.codeSmall, { color: c.textMuted }]}>{t.ip ?? 'saída do roteador'}</RNText>
            </Pressable>
          );
        })}
      </View>
    </GameScreen>
  );
}

function Table({ icon: Icon, title, rows, label }: { icon: LucideIcon; title: string; rows: [string, string][]; label: string }) {
  const { c } = useTheme();
  return (
    <View style={[styles.table, { backgroundColor: c.codeBg }]} accessible accessibilityLabel={`${label}: ${rows.map(([a, b]) => `${a}, ${b}`).join('; ')}`}>
      <View style={styles.tableHead}>
        <Icon size={16} color={c.codeComment} />
        <RNText style={[typography.codeSmall, { color: c.codeComment }]}>{title}</RNText>
      </View>
      {rows.map(([a, b]) => (
        <View key={`${a}-${b}`} style={styles.tableRow}>
          <RNText style={[typography.codeSmall, styles.flex, { color: c.codeString }]}>{a}</RNText>
          <RNText style={[typography.codeSmall, { color: c.codeLineNo }]}>→</RNText>
          <RNText style={[typography.codeSmall, styles.flex, { color: c.codeText }]}>{b}</RNText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  packet: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, borderWidth: 1.5 },
  packetIcon: { width: 40, height: 40, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  toRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: 2, flexWrap: 'wrap' },
  table: { borderRadius: radius.lg, padding: space.md, gap: 6 },
  tableHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: 2 },
  tableRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  target: { flexGrow: 1, flexBasis: '45%', minWidth: 140, gap: space.xs, padding: space.md, borderRadius: radius.md, borderWidth: 1.5 },
  targetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
