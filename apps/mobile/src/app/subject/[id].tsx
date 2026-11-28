import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Check, Lightbulb, Play, Shuffle } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Mascot } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { IconTile, ListGroup, ListRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { Section, Tag } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { checksOf } from '@/content/videoChecks';
import { themesOf } from '@/content/themes';
import { subjectById, videoById, videosOf } from '@/content/videoLessons';
import { episodeMinutes } from '@/domain/episode';
import { useTeaching } from '@/hooks/useTeaching';
import { isHovered } from '@/lib/interaction';
import { shuffled } from '@/lib/random';
import { useVideos } from '@/store/videos';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/** Uma matéria (uma tecnologia): a videoaula de introdução, as curiosidades e o curso completo. */
export default function SubjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const watched = useVideos((s) => s.watched);
  const subject = subjectById(id ?? '');
  const teaching = useTeaching();
  // As curiosidades saem em outra ordem cada vez que a matéria é aberta.
  const [curiosities] = useState(() => shuffled(subject ? videosOf(subject.id, 'curiosidade') : []));

  if (!subject) {
    return (
      <Screen topBar={<TopBar title="Matéria" fallbackHref="/learn" />}>
        <Text variant="body">Esta matéria não existe mais.</Text>
      </Screen>
    );
  }

  const lessons = videosOf(subject.id, 'aula');
  // Em destaque: a primeira aula ainda não assistida (todas vistas: a primeira, para rever).
  const lesson = lessons.find((v) => !watched[v.id]) ?? lessons[0];
  const started = lessons.some((v) => watched[v.id]);
  const practice = videosOf(subject.id).some((v) => checksOf(v.id).length);
  const open = (videoId: string) => router.push({ pathname: '/video/[id]', params: { id: videoId } });
  const minutes = (v: Parameters<typeof episodeMinutes>[0]) => episodeMinutes(v, teaching.id);
  const subjectThemes = themesOf(subject.id);

  return (
    <Screen topBar={<TopBar title={subject.name} fallbackHref="/learn" />} gap={space['2xl']}>
      <View style={styles.head}>
        <Text variant="eyebrow" color="textMuted">
          {subject.kind}
        </Text>
        <Text variant="title" accessibilityRole="header">
          {subject.name}
        </Text>
        <Text variant="callout" color="textMuted">
          {subject.blurb}
        </Text>
      </View>

      {lesson ? (
        <Section title={started ? 'Próxima aula' : 'Comece por aqui'}>
          <Pressable
            testID={`subject-video-${lesson.id}`}
            accessibilityRole="button"
            accessibilityLabel={`Assistir: ${lesson.title}, ${minutes(lesson)} ${minutes(lesson) === 1 ? 'minuto' : 'minutos'}`}
            onPress={() => open(lesson.id)}
            style={(s) => [styles.feature, { backgroundColor: s.pressed || isHovered(s) ? c.heroRaised : c.hero }]}>
            <Mascot pose="wave" size={112} animate={false} interactive={false} motion={false} />
            <View style={styles.flex}>
              <Text variant="heading" color={c.onHero}>
                {lesson.title}
              </Text>
              <Text variant="callout" color={c.onHeroMuted}>
                {lesson.summary}
              </Text>
              <View style={styles.meta}>
                <View style={[styles.play, { backgroundColor: c.accent }]}>
                  <Play size={16} color={c.onAccent} fill={c.onAccent} />
                </View>
                <Text variant="caption" color={c.onHero}>
                  {watched[lesson.id] ? 'Assistida · ' : ''}
                  {minutes(lesson)} min
                </Text>
              </View>
            </View>
          </Pressable>
        </Section>
      ) : null}

      {practice ? (
        <Section title="Praticar">
          <View style={[styles.note, { backgroundColor: c.surfaceMuted }]}>
            <Text variant="callout">
              {teaching.practiceSize} perguntas sorteadas de todas as aulas de {subject.name}. A cada vez, outras perguntas e outra ordem.
            </Text>
            <Button
              label={`Praticar ${subject.name}`}
              icon={Shuffle}
              onPress={() => router.push({ pathname: '/practice/[id]', params: { id: subject.id } })}
              testID="subject-practice"
            />
          </View>
        </Section>
      ) : null}

      {subjectThemes.map((t, ti) => {
        const list = t.lessons.map((lid) => videoById(lid)).filter((v): v is NonNullable<typeof v> => !!v);
        const seenCount = list.filter((v) => watched[v.id]).length;
        return (
          <Section key={t.id} title={`Tema ${ti + 1}: ${t.title}`}>
            <View style={styles.themeHead} testID={`subject-theme-${t.id}`}>
              <Text variant="callout" color="textMuted" style={styles.flex}>
                {t.goal}
              </Text>
              <Tag
                label={seenCount === list.length ? 'Concluído' : `${seenCount}/${list.length}`}
                bg={seenCount === list.length ? c.successSoft : c.surfaceMuted}
                fg={seenCount === list.length ? c.success : c.textMuted}
              />
            </View>
            <ListGroup>
              {list.map((v) => {
                const seen = !!watched[v.id];
                const n = lessons.findIndex((l) => l.id === v.id) + 1;
                return (
                  <ListRow
                    key={v.id}
                    testID={`subject-lesson-${v.id}`}
                    title={v.title}
                    subtitle={`Episódio ${n} · ${minutes(v)} min`}
                    leading={
                      <IconTile bg={seen ? c.successSoft : c.surfaceMuted}>
                        {seen ? <Check size={18} color={c.success} strokeWidth={3} /> : <Play size={16} color={c.text} />}
                      </IconTile>
                    }
                    meta={seen ? <Tag label="Assistido" bg={c.successSoft} fg={c.success} style={styles.tag} /> : null}
                    onPress={() => open(v.id)}
                  />
                );
              })}
            </ListGroup>
          </Section>
        );
      })}

      {curiosities.length ? (
        <Section title="Curiosidades rápidas">
          <ListGroup>
            {curiosities.map((v) => {
              const seen = !!watched[v.id];
              return (
                <ListRow
                  key={v.id}
                  testID={`subject-video-${v.id}`}
                  title={v.title}
                  subtitle={`${v.summary} · ${minutes(v)} min`}
                  leading={
                    <IconTile bg={seen ? c.successSoft : c.accentSoft}>
                      {seen ? <Check size={18} color={c.success} strokeWidth={3} /> : <Lightbulb size={18} color={c.accentPressed} />}
                    </IconTile>
                  }
                  meta={seen ? <Tag label="Assistida" bg={c.successSoft} fg={c.success} style={styles.tag} /> : null}
                  onPress={() => open(v.id)}
                />
              );
            })}
          </ListGroup>
        </Section>
      ) : null}

      <Section title="Curso completo">
        <View style={[styles.note, { backgroundColor: c.surfaceMuted }]}>
          <Text variant="callout">
            O curso completo de {subject.name} ({subject.modules} módulos) está em produção pela equipe pedagógica. A base
            que ele usa (lógica, variáveis e condições) já está em Fundamentos de Programação.
          </Text>
          <Button
            label="Ir para Fundamentos"
            variant="outline"
            icon={ArrowRight}
            onPress={() => router.push({ pathname: '/roadmap/[id]', params: { id: 'fundamentos' } })}
          />
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: space.xs },
  feature: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm },
  play: { width: 30, height: 30, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  note: { gap: space.md, padding: space.lg, borderRadius: radius.md },
  tag: { marginTop: space.xs },
  themeHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
