import { type Href, useRouter } from 'expo-router';
import { ArrowRight, Code2, RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameArt } from '@/components/art/GameArt';
import { GameTile } from '@/components/learning/GameTile';
import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Columns } from '@/components/ui/Columns';
import { IconTile, ListGroup, ListRow } from '@/components/ui/List';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Section, Tag } from '@/components/ui/Section';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { concepts } from '@/content/concepts';
import { type Course, courses } from '@/content/courses';
import { games } from '@/content/games';
import { useLayout } from '@/hooks/useLayout';
import { useTrack } from '@/hooks/useTrack';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

function relativeDays(iso: string | null): string {
  if (!iso) return '';
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return days <= 0 ? 'hoje' : days === 1 ? 'ontem' : `há ${days} dias`;
}

export default function LearnScreen() {
  const router = useRouter();
  const { c, tone } = useTheme();
  const track = useTrack();
  const conceptStats = useProgress((s) => s.concepts);
  const [course, setCourse] = useState<Course | null>(null);
  const { desktop } = useLayout();

  // Revisão inteligente: conceitos com erros, mais erros primeiro — sem repetir o curso inteiro.
  const review = Object.entries(conceptStats)
    .filter(([, s]) => s.wrong > 0)
    .map(([id, s]) => ({ id, ...s, concept: concepts[id] }))
    .filter((r) => r.concept)
    .sort((a, b) => b.wrong - b.correct - (a.wrong - a.correct))
    .slice(0, 3);

  const available = games.filter((g) => g.status === 'available');
  const upcoming = games.filter((g) => g.status !== 'available');

  const trail = (
    <Section eyebrow="Sua trilha">
      <View style={[styles.track, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text variant="heading">{track.roadmap.title}</Text>
        <Text variant="callout" color="textMuted">
          {track.next ? `Próximo: ${track.next.title}` : 'Tudo o que está disponível foi concluído.'}
        </Text>
        <View style={styles.progressRow}>
          <View style={styles.flex}>
            <ProgressBar value={track.progress.ratio} label="Progresso da trilha" />
          </View>
          <Text variant="small" color="textMuted">
            {track.progress.done}/{track.progress.total}
          </Text>
        </View>
        <Button
          label="Abrir o mapa"
          variant="secondary"
          icon={ArrowRight}
          onPress={() => router.push({ pathname: '/roadmap/[id]', params: { id: track.roadmap.id } })}
          testID="learn-open-roadmap"
        />
        {track.profession ? (
          <Button
            label={`Roadmap de ${track.profession.name}`}
            variant="quiet"
            compact
            onPress={() => router.push({ pathname: '/roadmap/[id]', params: { id: track.profession!.id } })}
          />
        ) : null}
      </View>
    </Section>
  );

  const reviewSec = (
    <Section eyebrow="Revisão inteligente" title="O que vale praticar de novo">
      {review.length === 0 ? (
        <MascotTip text="Nada para revisar agora. Quando você errar algo, a revisão aparece aqui — com o motivo e sem pressa." />
      ) : (
        <ListGroup>
          {review.map((r) => {
            const href: Href | null = r.concept.lessonId
              ? { pathname: '/lesson/[id]', params: { id: r.concept.lessonId } }
              : (r.concept.gameHref ?? null);
            return (
              <ListRow
                key={r.id}
                testID={`review-${r.id}`}
                title={r.concept.name}
                subtitle={`${r.wrong} ${r.wrong === 1 ? 'erro' : 'erros'}${r.correct > 0 ? `, ${r.correct} ${r.correct === 1 ? 'acerto' : 'acertos'}` : ''} · último erro ${relativeDays(r.lastWrongAt)} · revisão de 3 min`}
                leading={
                  <IconTile bg={c.warningSoft}>
                    <RotateCcw size={18} color={c.warning} />
                  </IconTile>
                }
                onPress={href ? () => router.push(href) : undefined}
                accessibilityHint="Abre uma revisão curta deste conceito"
              />
            );
          })}
        </ListGroup>
      )}
    </Section>
  );

  const gamesSec = (
    <Section eyebrow="Mini-jogos" title="Prática que ensina">
      <View style={styles.gameGrid}>
        {available.map((g) => (
          <GameTile key={g.id} game={g} />
        ))}
      </View>
      <Text variant="caption" color="textMuted">
        Em desenvolvimento
      </Text>
      <View style={styles.upcoming}>
        {upcoming.map((g) => (
          <View
            key={g.id}
            accessible
            accessibilityLabel={`${g.title}, em desenvolvimento. ${g.pitch}`}
            style={[styles.upcomingItem, { borderColor: c.border }]}>
            <GameArt game={g.id} width={64} muted />
            <View style={styles.flex}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {g.title}
              </Text>
              <Text variant="small" color="textMuted" numberOfLines={1}>
                {g.teaches.join(' · ')}
              </Text>
            </View>
            <Tag label="Em breve" bg={c.surfaceMuted} fg={c.textMuted} />
          </View>
        ))}
      </View>
    </Section>
  );

  const coursesSec = (
    <Section eyebrow="Linguagens" title="Cursos completos">
      <ListGroup>
        {courses.map((co) => (
          <ListRow
            key={co.id}
            title={co.name}
            subtitle={`${co.kind} · ${co.blurb}`}
            leading={
              <IconTile bg={tone('dev').soft}>
                <Code2 size={18} color={tone('dev').ink} />
              </IconTile>
            }
            onPress={() => setCourse(co)}
          />
        ))}
      </ListGroup>
    </Section>
  );

  return (
    <Screen gap={space['3xl']} width="wide">
      <View style={styles.head}>
        <Text variant="eyebrow" color="textMuted">
          Aprender
        </Text>
        <Text variant="title" accessibilityRole="header">
          Sua trilha, jogos e revisões
        </Text>
      </View>

      {/* Desktop: estudo na coluna principal, jogos ao lado. Celular: a ordem de sempre. */}
      {desktop ? (
        <Columns
          main={
            <>
              {trail}
              {reviewSec}
              {coursesSec}
            </>
          }
          side={gamesSec}
        />
      ) : (
        <>
          {trail}
          {reviewSec}
          {gamesSec}
          {coursesSec}
        </>
      )}

      <Sheet visible={!!course} onClose={() => setCourse(null)} label={course?.name ?? 'Curso'}>
        {course ? (
          <>
            <Text variant="eyebrow" color="textMuted">
              {course.kind}
            </Text>
            <Text variant="title">{course.name}</Text>
            <Text variant="body" color="textMuted">
              {course.blurb}
            </Text>
            <View style={[styles.empty, { backgroundColor: c.surfaceMuted }]}>
              <Text variant="callout" style={styles.flex}>
                O curso completo ({course.modules} módulos) está em produção pela equipe pedagógica. A base que ele usa — lógica,
                variáveis e condições — já está disponível em Fundamentos de Programação.
              </Text>
            </View>
            <Button
              label="Ir para Fundamentos"
              icon={ArrowRight}
              onPress={() => {
                setCourse(null);
                router.push({ pathname: '/roadmap/[id]', params: { id: 'fundamentos' } });
              }}
            />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: space.xs },
  track: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  empty: { flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.md, alignItems: 'center' },
  gameGrid: { gap: space.md },
  upcoming: { gap: space.sm },
  upcomingItem: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, borderBottomWidth: StyleSheet.hairlineWidth },
});
