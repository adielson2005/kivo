/**
 * ID do cliente OAuth "Web" do Google, para o botão "Entrar com Google" do painel. É o mesmo
 * do app web, lido na hora de montar a página (nunca no build): na Vercel, o projeto já tem
 * EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (app) e KIVO_GOOGLE_CLIENT_IDS (API); em outro servidor,
 * defina KIVO_GOOGLE_WEB_CLIENT_ID no painel. Sem nenhum deles, o botão não aparece.
 */
export function googleClientId(env: Record<string, string | undefined> = process.env): string | undefined {
  const direct = env.KIVO_GOOGLE_WEB_CLIENT_ID?.trim() || env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
  if (direct) return valid(direct);
  try {
    const list: unknown = JSON.parse(env.KIVO_GOOGLE_CLIENT_IDS ?? '[]');
    const first = Array.isArray(list) ? list.find((id): id is string => typeof id === 'string') : undefined;
    return first ? valid(first.trim()) : undefined;
  } catch {
    return undefined;
  }
}

const valid = (id: string) => (/^[\w.-]+\.apps\.googleusercontent\.com$/.test(id) ? id : undefined);
