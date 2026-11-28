import { Check, Flame, Star, Zap } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInRight, ZoomIn } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import type { Board } from '@/content/videoLessons';
import { rankOf, type Score } from '@/domain/episode';
import type { AgeGroup } from '@/domain/profile';
import { fontFamily, radius, space } from '@/theme/tokens';

import { STUDIO, VIVID } from './palette';

type Props = {
  age: AgeGroup;
  score: Score;
  /** Episódio (com pausas) ou vídeo curto (curiosidade). */
  episode: boolean;
  /** O quadro do resumo da aula ("Para lembrar"). */
  recap?: Board;
  /** XP ganho agora (só na primeira vez que o episódio termina). */
  xp: number;
};

/**
 * O fim do episódio, do jeito de cada idade: crianças contam as estrelas, jovens recebem a nota
 * (de S a C), o XP e o maior combo, adultos ficam com o resumo para guardar.
 */
export function EpisodeEnd({ age, score, episode, recap, xp }: Props) {
  if (!episode) {
    return (
      <View style={styles.center} testID="video-end">
        <Animated.Text entering={ZoomIn.springify()} style={styles.big}>
          Curiosidade concluída!
        </Animated.Text>
        <Text variant="callout" color={STUDIO.muted} align="center">
          Agora você sabe uma coisa que muita gente não sabe.
        </Text>
      </View>
    );
  }

  if (age === 'kids') {
    return (
      <View style={styles.center} testID="video-end">
        <Animated.Text entering={ZoomIn.springify()} style={styles.big}>
          Missão cumprida!
        </Animated.Text>
        <View style={styles.stars} accessibilityLabel={`${score.right} de ${score.answered} estrelas`}>
          {Array.from({ length: Math.max(1, score.answered) }, (_, i) => (
            <Animated.View key={i} entering={ZoomIn.delay(250 + i * 220).springify().damping(9)}>
              <Star size={46} color={STUDIO.yellow} fill={i < score.right ? STUDIO.yellow : 'transparent'} strokeWidth={2} />
            </Animated.View>
          ))}
        </View>
        <Text variant="subheading" color={STUDIO.ink} align="center">
          Você ganhou {score.right} {score.right === 1 ? 'estrela' : 'estrelas'}
          {xp ? ` e ${xp} XP` : ''}!
        </Text>
      </View>
    );
  }

  if (age === 'teens') {
    const rank = rankOf(score);
    const rankColor = { S: STUDIO.yellow, A: STUDIO.green, B: STUDIO.cyan, C: STUDIO.pink }[rank];
    return (
      <View style={styles.row} testID="video-end">
        <Animated.View entering={ZoomIn.springify().damping(10)} style={[styles.rank, { borderColor: rankColor }]}>
          <Text style={[styles.rankText, { color: rankColor }]}>{rank}</Text>
        </Animated.View>
        <View style={styles.stats}>
          <Animated.View entering={FadeInRight.delay(200)}>
            <Text variant="title" color={STUDIO.ink}>
              Episódio fechado!
            </Text>
          </Animated.View>
          <Stat delay={350} icon={<Check size={18} color={STUDIO.green} strokeWidth={3} />} text={`${score.right} de ${score.answered} acertos`} />
          <Stat delay={500} icon={<Flame size={18} color={STUDIO.orange} />} text={`Maior combo: ${score.best}`} />
          <Stat delay={650} icon={<Zap size={18} color={STUDIO.yellow} />} text={xp ? `+${xp} XP` : 'XP já ganho neste episódio'} />
        </View>
      </View>
    );
  }

  const items = recap?.kind === 'points' ? recap.items : [];
  return (
    <View style={styles.adult} testID="video-end">
      <Animated.View entering={FadeInDown}>
        <Text variant="title" color={STUDIO.ink}>
          Resumo para guardar
        </Text>
      </Animated.View>
      {items.map((item, i) => (
        <Animated.View key={item} entering={FadeInRight.delay(200 + i * 200)} style={styles.recapRow}>
          <View style={[styles.recapMark, { backgroundColor: VIVID[i % VIVID.length] }]} />
          <Text variant="bodyStrong" color={STUDIO.ink} style={styles.flex}>
            {item}
          </Text>
        </Animated.View>
      ))}
      <Animated.View entering={FadeIn.delay(300 + items.length * 200)}>
        <Text variant="callout" color={STUDIO.muted}>
          {score.right} de {score.answered} respostas certas{xp ? ` · +${xp} XP` : ''}
        </Text>
      </Animated.View>
    </View>
  );
}

function Stat({ delay, icon, text }: { delay: number; icon: ReactNode; text: string }) {
  return (
    <Animated.View entering={FadeInRight.delay(delay)} style={styles.stat}>
      {icon}
      <Text variant="bodyStrong" color={STUDIO.ink}>
        {text}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', gap: space.md, paddingVertical: space.lg },
  big: { fontFamily: fontFamily.extrabold, fontSize: 32, lineHeight: 38, letterSpacing: -0.8, color: STUDIO.ink, textAlign: 'center' },
  stars: { flexDirection: 'row', gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xl, paddingVertical: space.md, flexWrap: 'wrap', justifyContent: 'center' },
  rank: { width: 120, height: 120, borderRadius: radius.full, borderWidth: 5, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontFamily: fontFamily.extrabold, fontSize: 68, lineHeight: 74 },
  stats: { gap: space.sm, minWidth: 180 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  adult: { gap: space.md, paddingVertical: space.sm },
  recapRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  recapMark: { width: 10, height: 10, borderRadius: 3 },
});
