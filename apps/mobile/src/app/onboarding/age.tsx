import { useRouter } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MascotHead } from '@/components/mascot/Mascot';
import { OnboardingFrame } from '@/components/onboarding/OnboardingFrame';
import { CheckRow, InlineLink } from '@/components/ui/CheckRow';
import { OptionCard } from '@/components/ui/Choice';
import { Text } from '@/components/ui/Text';
import { ageGroups } from '@/domain/profile';
import { useConsent } from '@/store/consent';
import { usePreferences } from '@/store/preferences';
import { useProfile } from '@/store/profile';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export default function AgeStep() {
  const router = useRouter();
  const { c } = useTheme();
  const ageGroup = useProfile((s) => s.ageGroup);
  const update = useProfile((s) => s.update);
  const setPrefs = usePreferences((s) => s.set);
  const guardianAt = useConsent((s) => s.guardianConsentAt);
  const authorizeGuardian = useConsent((s) => s.authorizeGuardian);
  // Criança (até 12 anos): um responsável autoriza antes de continuar (LGPD, art. 14 §1º).
  const [guardianChecked, setGuardianChecked] = useState(guardianAt !== null);
  const kids = ageGroup === 'kids';

  return (
    <OnboardingFrame
      step={2}
      eyebrow="Faixa etária"
      title="Quantos anos você tem?"
      subtitle="Isso ajusta a linguagem e a segurança. Todo o conteúdo continua disponível para todas as idades."
      cta="Continuar"
      canContinue={!!ageGroup && (!kids || guardianChecked)}
      onNext={() => {
        if (kids) authorizeGuardian();
        router.push('/onboarding/about');
      }}>
      {ageGroups.map((g) => (
        <OptionCard
          key={g.id}
          testID={`age-${g.id}`}
          title={g.range}
          description={g.note}
          selected={ageGroup === g.id}
          onPress={() => {
            update({ ageGroup: g.id });
            // Crianças: competição pública desligada por padrão (LGPD / ECA).
            setPrefs({ competition: g.id !== 'kids' });
          }}
        />
      ))}
      {kids ? (
        <View style={[styles.note, { backgroundColor: c.warningSoft }]}>
          <MascotHead size={48} face="wink" />
          <View style={styles.noteText}>
            <View style={styles.row}>
              <ShieldCheck size={16} color={c.warning} />
              <Text variant="bodyStrong" color="warning">
                Chame um adulto responsável
              </Text>
            </View>
            <Text variant="caption">
              Para crianças, rankings públicos ficam desligados e existe uma área dos responsáveis no perfil.
            </Text>
          </View>
        </View>
      ) : null}
      {kids ? (
        <CheckRow
          checked={guardianChecked}
          onChange={setGuardianChecked}
          accessibilityLabel="Sou pai, mãe ou responsável legal e autorizo o uso do Kivo Lab por esta criança"
          testID="age-guardian">
          {'Sou pai, mãe ou responsável legal e autorizo o uso do Kivo Lab por esta criança, como explica a '}
          <InlineLink label="Política de Privacidade" onPress={() => router.push('/legal/privacy')} />
          {'.'}
        </CheckRow>
      ) : null}
    </OnboardingFrame>
  );
}

const styles = StyleSheet.create({
  note: { flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.md, alignItems: 'center' },
  noteText: { flex: 1, gap: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
