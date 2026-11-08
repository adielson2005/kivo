import { ArrowRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { space } from '@/theme/tokens';

export const ONBOARDING_STEPS = 5;

type Props = {
  step: number;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  cta: string;
  onNext: () => void;
  canContinue?: boolean;
  secondary?: { label: string; onPress: () => void };
  onBack?: () => void;
};

/** Moldura comum das perguntas do onboarding: uma pergunta curta por tela. */
export function OnboardingFrame({
  step,
  eyebrow,
  title,
  subtitle,
  children,
  cta,
  onNext,
  canContinue = true,
  secondary,
  onBack,
}: Props) {
  return (
    <Screen
      topBar={
        <TopBar
          onLeadingPress={onBack}
          fallbackHref="/onboarding"
          center={
            <View style={styles.progress}>
              <ProgressBar value={step / ONBOARDING_STEPS} height={6} color="#FF7A2F" label={`Passo ${step} de ${ONBOARDING_STEPS}`} />
            </View>
          }
          right={
            <Text variant="eyebrow" color="textMuted" style={styles.count}>
              {step}/{ONBOARDING_STEPS}
            </Text>
          }
        />
      }
      footer={
        <>
          <Button label={cta} onPress={onNext} disabled={!canContinue} icon={ArrowRight} testID="onboarding-next" />
          {secondary ? <Button label={secondary.label} onPress={secondary.onPress} variant="quiet" compact /> : null}
        </>
      }>
      <View style={styles.head}>
        {eyebrow ? (
          <Text variant="eyebrow" color="textMuted">
            {eyebrow}
          </Text>
        ) : null}
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="body" color="textMuted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.body}>{children}</View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { width: '100%', maxWidth: 220 },
  count: { paddingRight: space.md },
  head: { gap: space.sm, paddingTop: space.md },
  body: { gap: space.md },
});
