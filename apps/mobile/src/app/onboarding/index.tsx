import { useRouter } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { useRef, useState } from 'react';
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Scene, type SceneId } from '@/components/art/Scenes';
import { KivoLogo } from '@/components/brand/Logo';
import { Mascot } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { StepDots } from '@/components/ui/Progress';
import { TextLink } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { gutter, size, space } from '@/theme/tokens';

const panels: { art: SceneId | 'mascot'; eyebrow: string; title: string; body: string }[] = [
  {
    art: 'mascot',
    eyebrow: 'Bem-vindo ao Kivo Lab',
    title: 'Tecnologia se aprende fazendo.',
    body: 'Aulas curtas, jogos e desafios para sair do zero e chegar aonde você quiser.',
  },
  {
    art: 'blocks',
    eyebrow: 'Como funciona',
    title: 'Você pratica na hora e entende o porquê.',
    body: 'Cada conceito vem com prática imediata e explicação para cada acerto — e para cada erro.',
  },
  {
    art: 'careers',
    eyebrow: 'Para onde ir',
    title: 'Descubra profissões e monte seu caminho.',
    body: 'Roadmaps de mais de 50 carreiras. Todo o conhecimento fundamental é gratuito.',
  },
];

/** Apresentação da marca (3 painéis deslizáveis). */
export default function OnboardingIntro() {
  const router = useRouter();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const width = Math.min(screenW, size.maxContentWidth + gutter * 2);
  const [index, setIndex] = useState(0);
  const scroller = useRef<ScrollViewInstance>(null);
  const last = index === panels.length - 1;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) setIndex(Math.max(0, Math.min(panels.length - 1, i)));
  };

  const next = () => {
    if (last) return router.push('/onboarding/language');
    scroller.current?.scrollTo({ x: (index + 1) * width, animated: true });
    setIndex(index + 1);
  };

  return (
    <View style={[styles.root, { backgroundColor: c.bg, paddingTop: insets.top + space.md, paddingBottom: Math.max(insets.bottom, space.lg) }]}>
      <View style={[styles.top, { width }]}>
        <KivoLogo height={28} />
        {!last ? <TextLink label="Pular" onPress={() => router.push('/onboarding/language')} /> : null}
      </View>

      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={32}
        style={{ width, flexGrow: 0 }}
        contentContainerStyle={styles.pager}>
        {panels.map((p, i) => (
          <View
            key={p.art}
            style={[styles.panel, { width }]}
            accessibilityElementsHidden={i !== index}
            importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'}>
            <View style={styles.art}>
              {p.art === 'mascot' ? (
                <Mascot pose="thumbsUp" size={Math.min(220, width * 0.55)} label="Mascote da Kivo Lab dando boas-vindas com sinal de positivo" />
              ) : (
                <Scene id={p.art} width={Math.min(width - gutter * 2, 340)} />
              )}
            </View>
            <View style={styles.copy}>
              <Text variant="eyebrow" color="textMuted">
                {p.eyebrow}
              </Text>
              <Text variant="display" accessibilityRole="header">
                {p.title}
              </Text>
              <Text variant="body" color="textMuted">
                {p.body}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={[styles.bottom, { width }]}>
        <StepDots total={panels.length} current={index} label={`Apresentação ${index + 1} de ${panels.length}`} />
        <Button label={last ? 'Começar' : 'Continuar'} onPress={next} icon={ArrowRight} testID="intro-next" />
        <Text variant="small" color="textSubtle" align="center">
          Grátis para começar. Sem cartão de crédito.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: gutter, height: 48 },
  pager: { alignItems: 'stretch' },
  panel: { paddingHorizontal: gutter, justifyContent: 'center', gap: space['2xl'] },
  art: { alignItems: 'center', paddingVertical: space.md },
  copy: { gap: space.sm },
  bottom: { marginTop: 'auto', paddingHorizontal: gutter, gap: space.lg },
});
