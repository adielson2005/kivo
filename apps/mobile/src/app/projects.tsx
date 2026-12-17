import { Check, ChevronDown, ChevronUp, Clock, Hammer, Trophy } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Tag } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { type Project, projects } from '@/content/projects';
import { useProjects } from '@/store/projects';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const levelTone = {
  Básico: 'success',
  Intermediário: 'warning',
  Avançado: 'danger',
} as const;

/**
 * Projetos práticos guiados: mini-projetos reais para construir e pôr no portfólio.
 * Gratuitos para todos — plano nenhum bloqueia conteúdo.
 */
export default function ProjectsScreen() {
  const { c } = useTheme();
  const done = useProjects((s) => s.done);
  const toggle = useProjects((s) => s.toggle);
  const [open, setOpen] = useState<string | null>(null);

  const completed = Object.keys(done).length;

  const toneColor = (p: Project) => {
    const key = levelTone[p.level];
    return key === 'success'
      ? { bg: c.successSoft, fg: c.success }
      : key === 'warning'
        ? { bg: c.warningSoft, fg: c.warning }
        : { bg: c.dangerSoft, fg: c.danger };
  };

  return (
    <Screen topBar={<TopBar title="Projetos práticos" />} gap={space.lg}>
      <MascotTip
        text="Aprender de verdade é construindo! Escolha um projeto, siga os passos no seu editor e, ao terminar, coloque no seu portfólio. São todos gratuitos."
        face="focus"
        size={56}
      />
      {completed > 0 ? (
        <Text variant="caption" color="textMuted">
          {completed} {completed === 1 ? 'projeto concluído' : 'projetos concluídos'} de {projects.length}.
        </Text>
      ) : null}

      {projects.map((p) => {
        const isOpen = open === p.id;
        const isDone = !!done[p.id];
        const tc = toneColor(p);
        return (
          <View key={p.id} style={[styles.card, { backgroundColor: c.surface, borderColor: isDone ? c.successFill : c.border }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              accessibilityLabel={`${p.title}. ${p.level}. ${p.summary}`}
              onPress={() => setOpen(isOpen ? null : p.id)}
              testID={`project-${p.id}`}
              style={styles.head}>
              <View style={[styles.icon, { backgroundColor: isDone ? c.successSoft : c.surfaceMuted }]}>
                {isDone ? <Check size={18} color={c.success} strokeWidth={3} /> : <Hammer size={18} color={c.text} />}
              </View>
              <View style={styles.flex}>
                <Text variant="bodyStrong">{p.title}</Text>
                <Text variant="caption" color="textMuted" numberOfLines={isOpen ? undefined : 2}>
                  {p.summary}
                </Text>
                <View style={styles.meta}>
                  <Tag label={p.level} bg={tc.bg} fg={tc.fg} />
                  <View style={styles.metaItem}>
                    <Clock size={12} color={c.textSubtle} />
                    <Text variant="small" color="textMuted">
                      {p.minutes} min
                    </Text>
                  </View>
                  <Text variant="small" color="textMuted" numberOfLines={1} style={styles.flex}>
                    {p.area}
                  </Text>
                </View>
              </View>
              {isOpen ? <ChevronUp size={18} color={c.textSubtle} /> : <ChevronDown size={18} color={c.textSubtle} />}
            </Pressable>

            {isOpen ? (
              <View style={styles.body}>
                <Text variant="caption" color="textMuted">
                  Você pratica: {p.skills.join(' · ')}
                </Text>
                <View style={styles.steps}>
                  {p.steps.map((s, i) => (
                    <View key={s.title} style={styles.step}>
                      <View style={[styles.stepNum, { backgroundColor: c.primarySoft }]}>
                        <Text variant="small" color="primary">
                          {i + 1}
                        </Text>
                      </View>
                      <View style={styles.flex}>
                        <Text variant="bodyStrong">{s.title}</Text>
                        <Text variant="caption" color="textMuted">
                          {s.detail}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
                <View style={[styles.challenge, { backgroundColor: c.accentSoft }]}>
                  <Trophy size={15} color={c.accent} />
                  <Text variant="caption" color="textMuted" style={styles.flex}>
                    Desafio extra: {p.challenge}
                  </Text>
                </View>
                <Button
                  label={isDone ? 'Concluído — desmarcar' : 'Marcar como concluído'}
                  variant={isDone ? 'quiet' : 'secondary'}
                  icon={isDone ? undefined : Check}
                  onPress={() => toggle(p.id)}
                  testID={`project-done-${p.id}`}
                />
              </View>
            ) : null}
          </View>
        );
      })}

      <Text variant="small" color="textMuted" align="center">
        Todo o conteúdo da Kivo é gratuito. Assinar amplia ferramentas, nunca libera conteúdo.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  icon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  body: { gap: space.md, paddingTop: space.xs },
  steps: { gap: space.md },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  stepNum: { width: 24, height: 24, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  challenge: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md },
});
