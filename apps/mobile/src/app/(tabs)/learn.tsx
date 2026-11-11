import { type Href, useRouter } from 'expo-router';
import { ArrowRight, BookOpen, Check, ClipboardCheck, Code2, RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameArt } from '@/components/art/GameArt';
import { GameTile } from '@/components/learning/GameTile';
import { ReadingSheet } from '@/components/learning/ReadingSheet';
import { Mascot, MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Columns } from '@/components/ui/Columns';
import { IconTile, ListGroup, ListRow } from '@/components/ui/List';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Section, Tag, TextLink } from '@/components/ui/Section';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { concepts } from '@/content/concepts';
import { type Course, courses } from '@/content/courses';
import { games } from '@/content/games';
import { gradedSteps, passMark } from '@/content/lessons';
import { assessmentsOf, useContent } from '@/content/live';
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
  const completedLessons = useProgress((s) => s.completedLessons);
  const [reading, setReading] = useState(false);
  const [course, setCourse] = useState<Course | null>(null);
  const { desktop } = useLayout();
  const all = useContent();
  const assessmentList = assessmentsOf(all);
  // Aulas publicadas no painel que ainda não têm lugar na trilha aparecem numa lista própria.
  const inTrail = new Set(track.nodes.map((n) => (n.target?.type === 'lesson' ? n.target.id : '')));
  const extraLessons = all.lessons.filter((l) => l.kind === 'lesson' && !inTrail.has(l.id));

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
          <GameTile key={g.id} game={g} layout="row" />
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

  const lessonsSec =
    extraLessons.length > 0 ? (
      <Section eyebrow="Aulas" title="Mais para aprender">
        <ListGroup>
          {extraLessons.map((l) => {
            const done = !!completedLessons[l.id];
            return (
              <ListRow
                key={l.id}
                testID={`aula-${l.id}`}
                title={l.title}
                subtitle={`${l.subtitle ? `${l.subtitle} · ` : ''}${l.minutes} min · ${l.level}`}
                leading={
                  <IconTile bg={done ? c.successSoft : c.primarySoft}>
                    {done ? <Check size={18} color={c.success} strokeWidth={3} /> : <BookOpen size={18} color={c.primary} />}
                  </IconTile>
                }
                meta={done ? <Tag label="Concluída" bg={c.successSoft} fg={c.success} style={styles.tag} /> : null}
                onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: l.id } })}
              />
            );
          })}
        </ListGroup>
      </Section>
    ) : null;

  const provasSec = (
    <Section eyebrow="Provas" title="Mostre o que você sabe">
      <Text variant="callout" color="textMuted">
        Sem limite de tempo, com explicação a cada resposta. Dá para refazer quantas vezes quiser — e nenhuma prova depende de plano.
      </Text>
      <ListGroup>
        {assessmentList.map((a) => {
          const passed = !!completedLessons[a.id];
          return (
            <ListRow
              key={a.id}
              testID={`prova-${a.id}`}
              title={a.title}
              subtitle={`${gradedSteps(a).length} questões · aprovação com ${passMark(a)} acertos · ${a.minutes} min`}
              leading={
                <IconTile bg={passed ? c.successSoft : c.primarySoft}>
                  {passed ? <Check size={18} color={c.success} strokeWidth={3} /> : <ClipboardCheck size={18} color={c.primary} />}
                </IconTile>
              }
              meta={passed ? <Tag label="Aprovada" bg={c.successSoft} fg={c.success} style={styles.tag} /> : null}
              onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: a.id } })}
            />
          );
        })}
      </ListGroup>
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
          Sua trilha, jogos e provas
        </Text>
      </View>

      <View style={[styles.studyHero, { backgroundColor: c.hero, borderColor: c.border }]}>
        <View style={styles.studyHeroBody}>
          <Mascot pose="laptop" face="happy" size={120} />
          <View style={styles.flex}>
            <Text variant="eyebrow" color={c.onHeroMuted}>
              Área de estudo
            </Text>
            <Text variant="title" color={c.onHero}>
              O Kivo te guia em cada passo
            </Text>
            <Text variant="callout" color={c.onHeroMuted}>
              Aulas, revisão e desafio em um só lugar, com o mascote da marca sempre presente.
            </Text>
          </View>
        </View>
      </View>

      <MascotTip
        face="wink"
        text="Escolha no seu ritmo: **aula**, **jogo** ou **prova**. Errar aqui faz parte — o que ficar difícil volta na Revisão, explicado de outro jeito.">
        <TextLink label="Ajustar a leitura (texto maior)" onPress={() => setReading(true)} />
      </MascotTip>

      {/* Desktop: estudo na coluna principal, jogos ao lado. Celular: a ordem de sempre. */}
      {desktop ? (
        <Columns
          main={
            <>
              {trail}
              {reviewSec}
              {lessonsSec}
              {provasSec}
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
          {lessonsSec}
          {provasSec}
          {coursesSec}
        </>
      )}

      <ReadingSheet visible={reading} onClose={() => setReading(false)} />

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
  studyHero: { borderWidth: 1, borderRadius: radius.xl, padding: space.lg },
  studyHeroBody: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  track: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  empty: { flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.md, alignItems: 'center' },
  gameGrid: { gap: space.md },
  tag: { marginTop: space.xs },
  upcoming: { gap: space.sm },
  upcomingItem: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, borderBottomWidth: StyleSheet.hairlineWidth },
});
