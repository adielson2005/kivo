import { Award, BadgeCheck, Crown, Share2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { KivoSymbol } from '@/components/brand/Logo';
import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { assessmentsOf, useContent } from '@/content/live';
import { fundamentalsRoadmap, roadmapProgress } from '@/content/roadmaps';
import { type Certificate, certificateShareText, earnedCertificates } from '@/domain/certificate';
import { billing } from '@/services/billing';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(iso));
}

/**
 * Meus certificados: credenciais ganhas em marcos reais (provas aprovadas e Fundamentos
 * concluídos), cada uma com código de verificação. Assinantes ganham o selo Pro.
 */
export default function CertificatesScreen() {
  const { c } = useTheme();
  const nickname = useProfile((s) => s.nickname);
  const completedLessons = useProgress((s) => s.completedLessons);
  const completedNodes = useProgress((s) => s.completedNodes);
  const all = useContent();
  const [pro, setPro] = useState(false);

  // Selo Pro: confirma pela API (se ligada); sem API, não mostra selo.
  useEffect(() => {
    let alive = true;
    if (billing.available()) {
      void billing.myPlan().then((p) => {
        if (alive && p && p.plan !== 'free') setPro(true);
      });
    }
    return () => {
      alive = false;
    };
  }, []);

  const assessmentList = assessmentsOf(all);
  const passed = assessmentList
    .filter((a) => completedLessons[a.id])
    .map((a) => ({ id: a.id, title: a.title, date: completedLessons[a.id] }));

  const prog = roadmapProgress(fundamentalsRoadmap, completedNodes);
  const nodeDates = Object.values(completedNodes).sort();
  const fundamentalsDate = prog.total > 0 && prog.done >= prog.total ? (nodeDates.at(-1) ?? new Date().toISOString()) : null;

  const certs = earnedCertificates({ name: nickname, assessments: passed, fundamentalsDate });

  const share = async (cert: Certificate) => {
    try {
      await Share.share({ message: certificateShareText(nickname, cert) });
    } catch {
      // Cancelado.
    }
  };

  return (
    <Screen topBar={<TopBar title="Meus certificados" />} gap={space.xl}>
      {certs.length === 0 ? (
        <>
          <MascotTip
            text="Seus certificados aparecem aqui quando você for aprovado numa prova ou concluir os Fundamentos. Cada um vem com um código de verificação — e, se você for assinante, com o selo Pro."
            face="happy"
            size={56}
          />
          <Text variant="callout" color="textMuted" align="center">
            Faça uma prova em Aprender para ganhar seu primeiro certificado.
          </Text>
        </>
      ) : (
        <>
          <Text variant="callout" color="textMuted">
            {certs.length} {certs.length === 1 ? 'certificado conquistado' : 'certificados conquistados'}. Toque em compartilhar para enviar com o código de verificação.
          </Text>
          {certs.map((cert) => (
            <View key={cert.id} style={[styles.cert, { backgroundColor: c.surface, borderColor: pro ? c.accent : c.border }]}>
              <View style={styles.certTop}>
                <KivoSymbol size={30} />
                <View style={styles.flex}>
                  <Text variant="eyebrow" color="textMuted">
                    Certificado · Kivo Lab
                  </Text>
                  <Text variant="subheading">{cert.title}</Text>
                </View>
                {pro ? (
                  <View style={[styles.seal, { backgroundColor: c.accentSoft }]}>
                    <Crown size={13} color={c.accent} />
                    <Text variant="small" color="accent">
                      Pro
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text variant="bodyStrong">{nickname.trim() || 'Estudante Kivo'}</Text>
              <Text variant="caption" color="textMuted">
                {cert.subtitle} · {formatDate(cert.date)}
              </Text>
              <View style={[styles.codeRow, { borderTopColor: c.border }]}>
                <BadgeCheck size={15} color={c.success} />
                <Text variant="small" color="textMuted">
                  Verificação:{' '}
                </Text>
                <Text variant="small" color="text" style={styles.code}>
                  {cert.code}
                </Text>
              </View>
              <Button label="Compartilhar" variant="outline" icon={Share2} compact onPress={() => share(cert)} testID={`cert-share-${cert.id}`} />
            </View>
          ))}
          <View style={styles.foot}>
            <Award size={15} color={c.textSubtle} />
            <Text variant="small" color="textMuted" style={styles.flex}>
              O código identifica o certificado e será conferível online quando a verificação pública estiver disponível.
            </Text>
          </View>
        </>
      )}

      {!pro && certs.length > 0 ? (
        <View style={[styles.proHint, { backgroundColor: c.accentSoft }]}>
          <Crown size={16} color={c.accent} />
          <Text variant="caption" color="textMuted" style={styles.flex}>
            Assinantes Pro ganham o selo Pro nos certificados. O conteúdo e a aprovação são os mesmos para todo mundo.
          </Text>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  cert: { borderWidth: 1, borderRadius: radius.xl, padding: space.xl, gap: space.sm, borderCurve: 'continuous' },
  certTop: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  seal: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: space.sm, borderRadius: radius.full },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingTop: space.md, marginTop: space.xs, borderTopWidth: StyleSheet.hairlineWidth },
  code: { fontFamily: 'monospace', letterSpacing: 1 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs },
  proHint: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.lg, borderRadius: radius.lg },
});
