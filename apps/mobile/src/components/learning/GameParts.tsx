import { Type } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { GameArt } from '@/components/art/GameArt';
import { ListenButton } from '@/components/learning/ListenButton';
import { spoken } from '@/domain/spoken';
import { ReadingSheet } from '@/components/learning/ReadingSheet';
import { MascotTip } from '@/components/mascot/Mascot';
import { IconButton } from '@/components/ui/IconButton';
import { Tag } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import type { GameId } from '@/content/games';
import { useReading } from '@/hooks/useReading';
import { useTheme } from '@/theme/ThemeProvider';
import type { CategoryKey } from '@/theme/tokens';
import { radius, space } from '@/theme/tokens';

/** Barra superior dos jogos: fechar, nome do jogo e ajustes de leitura. */
export function GameTopBar({ title, onClose }: { title: string; onClose: () => void }) {
  const [reading, setReading] = useState(false);
  return (
    <>
      <TopBar
        leading="close"
        onLeadingPress={onClose}
        center={
          <Text variant="subheading" numberOfLines={1}>
            {title}
          </Text>
        }
        right={<IconButton icon={Type} label="Ajustes de leitura" onPress={() => setReading(true)} />}
      />
      <ReadingSheet visible={reading} onClose={() => setReading(false)} />
    </>
  );
}

type IntroProps = {
  game: GameId;
  category: CategoryKey;
  concept: string;
  title: string;
  story: string;
  /** Como jogar, dito pelo mascote. */
  tip: string;
};

/** Abertura de cada fase: ilustração, conceito, objetivo e o mascote explicando como jogar. */
export function GameIntro({ game, category, concept, title, story, tip }: IntroProps) {
  const { tone } = useTheme();
  const { read, prose } = useReading();
  const t = tone(category);
  return (
    <Animated.View key={`intro-${title}`} entering={FadeInDown.duration(220)} style={styles.intro}>
      <View style={[styles.art, { backgroundColor: t.soft }]}>
        <GameArt game={game} width={220} />
      </View>
      <View style={styles.head}>
        <Tag label={`Conceito: ${concept}`} bg={t.soft} fg={t.ink} />
        <ListenButton text={spoken.gameIntro(title, story, tip)} />
      </View>
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      <Text variant="body" style={prose()}>
        {story}
      </Text>
      <MascotTip face="wink" text={tip} textStyle={read('callout')} testID="game-tip" />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.md },
  art: { alignItems: 'center', paddingVertical: space.lg, borderRadius: radius.lg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
});
