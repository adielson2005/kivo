import { type Href, useRouter } from 'expo-router';
import { ArrowRight, BookOpen, Check, ClipboardCheck, Clapperboard, Layers, RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameTile } from '@/components/learning/GameTile';
import { HolidayGarland } from '@/components/natal/HolidayGarland';
import { ReadingSheet } from '@/components/learning/ReadingSheet';
import { Button } from '@/components/ui/Button';
import { Columns } from '@/components/ui/Columns';
import { IconTile, ListGroup, ListRow } from '@/components/ui/List';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Section, Tag, TextLink } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { concepts } from '@/content/concepts';
import { games } from '@/content/games';
import { gradedSteps, passMark } from '@/content/lessons';
import { assessmentsOf, levelsOf, useContent } from '@/content/live';
import { areas, themesOf } from '@/content/themes';
import { subjects, videosOf } from '@/content/videoLessons';
import { useLayout } from '@/hooks/useLayout';
import { useTrack } from '@/hooks/useTrack';
import { isHolidaySeason } from '@/lib/season';
import { useProgress } from '@/store/progress';
import { useVideos } from '@/store/videos';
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
  const watched = useVideos((s) => s.watched);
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

  const gameLevels = useProgress((s) => s.gameLevels);
  // Fora da temporada de Natal, os jogos especiais não contam nem aparecem aqui.
  const holiday = isHolidaySeason();
  const available = games.filter((g) => g.status === 'available' && (holiday || !g.season));
  // Na aba, só três jogos (primeiro os que ainda têm fase por vencer); o resto fica na tela Jogos.
  const unfinished = (id: (typeof games)[number]['id']) =>
    Object.keys(gameLevels[id] ?? {}).length < (levelsOf(all, id)?.length ?? 0);
  const picks = [...available.filter((g) => unfinished(g.id)), ...available.filter((g) => !unfinished(g.id))].slice(0, 3);

  const trail = (
    <Section title="Sua trilha">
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
    <Section title="Para revisar" action={{ label: 'Flashcards', onPress: () => router.push('/flashcards') }}>
      <ListGroup>
        <ListRow
          testID="review-flashcards"
          title="Revisar com flashcards"
          subtitle="Revisão espaçada: o Kivo repete mais o que você erra · 5 min"
          leading={
            <IconTile bg={c.accentSoft}>
              <Layers size={18} color={c.accent} />
            </IconTile>
          }
          onPress={() => router.push('/flashcards')}
        />
      </ListGroup>
      {review.length === 0 ? (
        <Text variant="callout" color="textMuted">
          Nada específico para revisar agora. Quando você errar algo, ele aparece aqui para praticar de novo.
        </Text>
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
    <Section title="Jogos">
      <View style={styles.gameGrid}>
        {picks.map((g) => (
          <GameTile key={g.id} game={g} layout="row" />
        ))}
      </View>
      <Button
        label={`Ver os ${available.length} jogos`}
        variant="outline"
        icon={ArrowRight}
        onPress={() => router.push('/games')}
        testID="learn-all-games"
      />
    </Section>
  );

  const lessonsSec =
    extraLessons.length > 0 ? (
      <Section title="Mais para aprender">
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
    <Section title="Provas">
      <Text variant="callout" color="textMuted">
        Sem limite de tempo, com explicação a cada resposta. Dá para refazer quantas vezes quiser, e nenhuma prova depende de plano.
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
                <IconTile bg={passed ? c.successSoft : c.surfaceMuted}>
                  {passed ? <Check size={18} color={c.success} strokeWidth={3} /> : <ClipboardCheck size={18} color={c.text} />}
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

  const subjectsSec = (
    <Section title="Matérias por tema">
      <Text variant="callout" color="textMuted">
        Episódios em vídeo, organizados na ordem em que um assunto ajuda o próximo. Comece pela primeira área, ou vá direto ao que quiser.
      </Text>
      {areas.map((area, ai) => (
        <View key={area.id} style={styles.area} testID={`area-${area.id}`}>
          <View style={styles.head}>
            <Text variant="subheading">
              {ai + 1}. {area.title}
            </Text>
            <Text variant="caption" color="textMuted">
              {area.blurb}
            </Text>
          </View>
          <ListGroup>
            {area.subjects.map((subId) => {
              const sub = subjects.find((s) => s.id === subId);
              if (!sub) return null;
              const list = videosOf(sub.id);
              const seen = list.filter((v) => watched[v.id]).length;
              const topics = themesOf(sub.id).map((t) => t.title).join(' · ');
              return (
                <ListRow
                  key={sub.id}
                  testID={`subject-${sub.id}`}
                  title={sub.name}
                  subtitle={`${topics}${seen ? ` · ${seen}/${list.length} vistos` : ''}`}
                  leading={
                    <IconTile bg={tone('dev').soft}>
                      <Clapperboard size={18} color={tone('dev').ink} />
                    </IconTile>
                  }
                  onPress={() => router.push({ pathname: '/subject/[id]', params: { id: sub.id } })}
                />
              );
            })}
          </ListGroup>
        </View>
      ))}
    </Section>
  );

  return (
    <Screen gap={space['3xl']} width="wide">
      {holiday ? <HolidayGarland charm="holly" /> : null}
      <View style={styles.headRow}>
        <Text variant="title" accessibilityRole="header">
          Aprender
        </Text>
        <TextLink label="Ajustar a leitura" onPress={() => setReading(true)} />
      </View>

      {/* Desktop: estudo na coluna principal, jogos ao lado. Celular: a ordem de sempre. */}
      {desktop ? (
        <Columns
          main={
            <>
              {trail}
              {subjectsSec}
              {reviewSec}
              {lessonsSec}
              {provasSec}
            </>
          }
          side={gamesSec}
        />
      ) : (
        <>
          {trail}
          {subjectsSec}
          {reviewSec}
          {gamesSec}
          {lessonsSec}
          {provasSec}
        </>
      )}

      <ReadingSheet visible={reading} onClose={() => setReading(false)} />

    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: space.xs },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  track: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  gameGrid: { gap: space.md },
  tag: { marginTop: space.xs },
  area: { gap: space.sm },
});
