import { useRouter } from 'expo-router';

import { OnboardingFrame } from '@/components/onboarding/OnboardingFrame';
import { OptionCard } from '@/components/ui/Choice';
import { Text } from '@/components/ui/Text';

const languages = [
  { id: 'pt-BR', name: 'Português (Brasil)', native: 'Idioma completo', available: true },
  { id: 'en', name: 'English', native: 'Inglês', available: false },
  { id: 'es', name: 'Español', native: 'Espanhol', available: false },
  { id: 'fr', name: 'Français', native: 'Francês', available: false },
  { id: 'zh', name: '中文（简体）', native: 'Mandarim · com pinyin', available: false },
];

export default function LanguageStep() {
  const router = useRouter();
  return (
    <OnboardingFrame
      step={1}
      eyebrow="Idioma"
      title="Em qual idioma você quer estudar?"
      subtitle="Você pode mudar depois, nas configurações."
      cta="Continuar"
      onNext={() => router.push('/onboarding/age')}>
      {languages.map((l) => (
        <OptionCard
          key={l.id}
          title={l.name}
          description={l.native}
          selected={l.id === 'pt-BR'}
          disabled={!l.available}
          badge={l.available ? undefined : 'Em breve'}
          onPress={() => {}}
        />
      ))}
      <Text variant="caption" color="textMuted">
        Os termos técnicos do dicionário já têm tradução para inglês, espanhol, francês e mandarim.
      </Text>
    </OnboardingFrame>
  );
}
