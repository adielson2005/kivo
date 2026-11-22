import { Segmented } from '@/components/ui/Choice';
import type { AuthMode } from '@/domain/auth';

const options: { value: AuthMode; label: string }[] = [
  { value: 'signin', label: 'Entrar' },
  { value: 'signup', label: 'Criar conta' },
];

/** "Entrar | Criar conta": o controle segmentado do app, em tamanho grande (pílula que desliza). */
export function AuthTabs({ value, onChange }: { value: AuthMode; onChange: (mode: AuthMode) => void }) {
  return <Segmented<AuthMode> options={options} value={value} onChange={onChange} label="Entrar ou criar conta" size="lg" glass />;
}
