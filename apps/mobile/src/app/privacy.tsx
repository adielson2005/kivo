import { useRouter } from 'expo-router';
import {
  BookMarked,
  ChartLine,
  Download,
  FileText,
  Heart,
  IdCard,
  KeyRound,
  Mail,
  PencilLine,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  UserX,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MascotTip } from '@/components/mascot/Mascot';
import { IconTile, ListGroup, ListRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { PRIVACY_EMAIL, TERMS_DATE_LABEL, TERMS_VERSION } from '@/content/legal';
import { exportMyData } from '@/services/privacy';
import { useConsent } from '@/store/consent';
import { useProfile } from '@/store/profile';
import { isRemoteAccount, useSession } from '@/store/session';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const date = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }) : null;

/**
 * Privacidade e dados (LGPD): tudo num lugar só — o que guardamos e onde, os documentos,
 * os consentimentos dados, baixar os dados, corrigir e excluir a conta.
 */
export default function PrivacyScreen() {
  const router = useRouter();
  const { c, tone } = useTheme();
  const session = useSession((s) => s.session);
  const remote = isRemoteAccount(session);
  const consent = useConsent();
  const kids = useProfile((s) => s.ageGroup === 'kids');
  const documentMasked = useProfile((s) => s.documentMasked);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const where = remote ? 'Na sua conta, no nosso servidor' : 'Só neste aparelho';
  const tile = (Icon: typeof UserRound, color = tone('data')) => (
    <IconTile bg={color.soft}>
      <Icon size={18} color={color.ink} />
    </IconTile>
  );

  const exportData = async () => {
    setExporting(true);
    setExportMessage(null);
    const result = await exportMyData();
    setExporting(false);
    setExportMessage(result.ok ? 'Pronto: o arquivo com os seus dados foi gerado.' : result.message);
  };

  const accepted = date(consent.acceptedAt);
  const outdated = consent.termsVersion !== null && consent.termsVersion !== TERMS_VERSION;

  return (
    <Screen topBar={<TopBar title="Privacidade e dados" fallbackHref="/profile" width="narrow" />} gap={space['2xl']}>
      <MascotTip
        face="happy"
        size={44}
        text="Aqui está tudo o que o Kivo Lab guarda sobre você, onde fica e como baixar ou apagar. Sem letras miúdas."
      />

      <Section eyebrow="O que guardamos">
        <ListGroup>
          <ListRow
            subtitleLines={0}
            title="Conta"
            subtitle={
              session?.kind === 'account'
                ? `Nome, e-mail e faixa etária. A senha nunca é guardada: só um código que não revela a senha. ${where}.`
                : 'Você está como visitante: não há conta, nome nem e-mail.'
            }
            leading={tile(UserRound)}
          />
          {isRemoteAccount(session) && !kids ? (
            <ListRow
              subtitleLines={0}
              title="CPF e amigos"
              subtitle={`Do CPF, só uma impressão que não revela o número e os 2 últimos dígitos${documentMasked ? ` (${documentMasked})` : ''}: uma pessoa, uma conta. Também seu ID público, seus amigos, pedidos e bloqueios. Na sua conta.`}
              leading={tile(IdCard)}
              testID="privacy-cpf"
            />
          ) : null}
          <ListRow
            subtitleLines={0}
            title="Perfil de estudo"
            subtitle={`Apelido, nível, objetivo, interesses e meta diária, para montar sua trilha. ${where}.`}
            leading={tile(PencilLine)}
          />
          <ListRow
            subtitleLines={0}
            title="Progresso"
            subtitle={`Aulas, jogos, respostas e desafios, com data e hora. ${where}.`}
            leading={tile(ChartLine)}
          />
          <ListRow
            subtitleLines={0}
            title="Preferências e biblioteca"
            subtitle={`Tema, leitura, voz e seus favoritos. ${where}.`}
            leading={tile(SlidersHorizontal)}
          />
          <ListRow
            subtitleLines={0}
            title="Sessão"
            subtitle="Um código para você continuar conectado, no cofre seguro do aparelho. Expira em até 30 dias sem uso."
            leading={tile(KeyRound)}
          />
        </ListGroup>
        <Text variant="small" color="textMuted">
          Não usamos publicidade, rastreadores nem ferramentas de análise de terceiros, e não vendemos dados.
        </Text>
      </Section>

      <Section eyebrow="Documentos">
        <ListGroup>
          <ListRow
            subtitleLines={0}
            title="Política de Privacidade"
            subtitle={`Versão de ${TERMS_DATE_LABEL}`}
            leading={tile(ShieldCheck, tone('logic'))}
            onPress={() => router.push('/legal/privacy')}
            testID="privacy-policy"
          />
          <ListRow
            subtitleLines={0}
            title="Termos de Uso"
            subtitle={`Versão de ${TERMS_DATE_LABEL}`}
            leading={tile(ScrollText, tone('logic'))}
            onPress={() => router.push('/legal/terms')}
            testID="privacy-terms"
          />
        </ListGroup>
      </Section>

      <Section eyebrow="Seus consentimentos">
        <ListGroup>
          <ListRow
            subtitleLines={0}
            title="Termos e Política"
            subtitle={
              accepted
                ? `Aceitos em ${accepted}${outdated ? ' (há uma versão nova para ler)' : ''}.`
                : session?.kind === 'account'
                  ? 'Aceite registrado no cadastro.'
                  : 'Visitantes não precisam aceitar: nada sai deste aparelho.'
            }
            leading={tile(FileText, tone('ai'))}
            testID="privacy-consent"
          />
          {kids ? (
            <ListRow
            subtitleLines={0}
              title="Autorização do responsável"
              subtitle={
                consent.guardianConsentAt
                  ? `Dada em ${date(consent.guardianConsentAt)}.`
                  : 'Ainda não registrada neste aparelho.'
              }
              leading={tile(Heart, tone('ai'))}
            />
          ) : null}
        </ListGroup>
      </Section>

      <Section eyebrow="Seus direitos">
        <ListGroup>
          <ListRow
            subtitleLines={0}
            title={exporting ? 'Gerando o arquivo…' : 'Baixar meus dados'}
            subtitle="Um arquivo com tudo o que guardamos sobre você (acesso e portabilidade)."
            leading={tile(Download, tone('dev'))}
            onPress={exporting ? undefined : exportData}
            testID="privacy-export"
          />
          <ListRow
            subtitleLines={0}
            title="Corrigir meus dados"
            subtitle="Nome, apelido, faixa etária e escolhas se ajustam no Perfil."
            leading={tile(BookMarked, tone('dev'))}
            onPress={() => router.push('/profile')}
          />
          {remote ? (
            <ListRow
            subtitleLines={0}
              title="Excluir a conta e os dados"
              subtitle="Apaga a conta, o progresso, as preferências e a biblioteca, para sempre."
              leading={
                <IconTile bg={c.dangerSoft}>
                  <UserX size={18} color={c.danger} />
                </IconTile>
              }
              onPress={() => router.push({ pathname: '/profile', params: { excluir: String(Date.now()) } })}
              testID="privacy-delete"
            />
          ) : null}
        </ListGroup>
        {exportMessage ? (
          <Text variant="small" color="textMuted" accessibilityRole="alert" testID="privacy-export-message">
            {exportMessage}
          </Text>
        ) : null}
      </Section>

      <Section eyebrow="Fale com o encarregado de dados">
        <View style={[styles.contact, { backgroundColor: c.surfaceMuted }]}>
          <Mail size={18} color={c.textMuted} />
          <Text variant="small" color="textMuted" style={styles.flex}>
            {PRIVACY_EMAIL
              ? `Dúvidas, pedidos ou reclamações sobre seus dados: ${PRIVACY_EMAIL}. Você também pode procurar a ANPD.`
              : 'Dúvidas, pedidos ou reclamações sobre seus dados: pelo canal de contato informado na loja ou no site. Você também pode procurar a ANPD.'}
          </Text>
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  contact: { flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: 12, alignItems: 'flex-start' },
});
