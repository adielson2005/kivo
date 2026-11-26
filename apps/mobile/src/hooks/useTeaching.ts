import { teachingFor } from '@/domain/teaching';
import { useProfile } from '@/store/profile';

/** O jeito de ensinar da idade escolhida no perfil (domain/teaching). */
export function useTeaching() {
  return teachingFor(useProfile((s) => s.ageGroup));
}
