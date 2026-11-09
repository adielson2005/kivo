import { Check, History, Info, Minus, RefreshCw, ShieldCheck, Store, Users } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MascotHead, MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Choice';
import { Columns } from '@/components/ui/Columns';
import { IconTile, ListGroup, ListRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import {
  alwaysFree,
  annualSavings,
  type Billing,
  type FeatureValue,
  features,
  type Plan,
  type PlanId,
  planById,
  plans,
  priceFor,
} from '@/content/plans';
import { useLayout } from '@/hooks/useLayout';
import { useProfile } from '@/store/profile';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/** No protótipo todo mundo está no Free. No produto, vem do backend (recibo validado com a loja). */
const CURRENT: PlanId = 'free';

/**
 * Planos e assinatura (seção 19): comparação, contratação, gerenciamento,
 * histórico e cancelamento. Nada aqui simula uma cobrança: a contratação real
 * acontece pela loja (Google Play Billing / Apple IAP) e é validada no backend.
 */
export default function PlansScreen() {
  const { c } = useTheme();
  const { desktop, wide } = useLayout();
  const kids = useProfile((s) => s.ageGroup) === 'kids';
  const [billing, setBilling] = useState<Billing>('monthly');
  const [chosen, setChosen] = useState<PlanId | null>(null);
  const [manage, setManage] = useState(false);
  const savings = Math.round(annualSavings(planById('pro')) * 100);
  const cardBasis = desktop ? '22%' : wide ? '45%' : '100%';

  return (
    <Screen testID="plans" width="wide" gap={space['3xl']} topBar={<TopBar title="Planos" fallbackHref="/profile" width="wide" />}>
      {/* Cabeçalho: o que é pago e o que nunca é */}
      <View style={[styles.intro, desktop && styles.introRow]}>
        <View style={[styles.introText, desktop && styles.flex]}>
          <Text variant="eyebrow" color="textMuted">
            Assinatura opcional
          </Text>
          <Text variant="title" accessibilityRole="header">
            Escolha como quer estudar
          </Text>
          <Text variant="callout" color="textMuted">
            Todo o conhecimento fundamental é gratuito. Os planos pagos ampliam recursos que custam para manter, como tutor de IA, downloads e
            armazenamento.
          </Text>
        </View>
        <View style={desktop ? styles.billingDesktop : null} testID="plans-billing">
          <Segmented<Billing>
            label="Ciclo de cobrança"
            value={billing}
            onChange={setBilling}
            options={[
              { value: 'monthly', label: 'Mensal' },
              { value: 'annual', label: `Anual · economize ${savings}%` },
            ]}
          />
        </View>
      </View>

      <MascotTip
        face="wink"
        text={
          kids
            ? 'Tudo o que você precisa para aprender já é seu. Assinaturas só podem ser feitas por um responsável.'
            : 'Aqui ninguém compra XP, ranking ou certificado. Os planos só ampliam ferramentas — o conteúdo é o mesmo para todo mundo.'
        }
      />

      {/* Cartões dos planos: 4 colunas no desktop, 2 no tablet, 1 no celular */}
      <View style={styles.grid}>
        {plans.map((p) => (
          <View key={p.id} style={[styles.cardWrap, { flexBasis: cardBasis }]}>
            <PlanCard plan={p} billing={billing} current={p.id === CURRENT} onChoose={() => setChosen(p.id)} />
          </View>
        ))}
      </View>

      {/* Comparação lado a lado */}
      <Section eyebrow="Comparar" title="Lado a lado">
        <View style={[styles.table, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[styles.tr, styles.thead]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={styles.th} />
            {plans.map((p) => (
              <View key={p.id} style={styles.td}>
                <View style={styles.planHead}>
                  {p.id === CURRENT ? <View style={[styles.dot, { backgroundColor: c.accent }]} /> : null}
                  <Text variant="bodyStrong">{p.name}</Text>
                </View>
              </View>
            ))}
          </View>
          {features.map((f) => (
            <View
              key={f.label}
              accessible
              accessibilityLabel={`${f.label}: ${plans.map((p) => `${p.name}, ${spoken(f.values[p.id])}`).join('; ')}`}
              style={[styles.tr, { borderTopColor: c.border }]}>
              <View style={styles.th}>
                <Text variant="caption">{f.label}</Text>
              </View>
              {plans.map((p) => (
                <View key={p.id} style={styles.td}>
                  <Value value={f.values[p.id]} />
                </View>
              ))}
            </View>
          ))}
        </View>
      </Section>

      <Columns
        main={
          <Section eyebrow="Gerenciar" title="Sua assinatura">
            <ListGroup>
              <ListRow
                title="Plano atual"
                subtitle="Free · ativo. Sem cobrança e sem prazo."
                leading={
                  <IconTile bg={c.accentSoft}>
                    <MascotHead size={30} face="happy" />
                  </IconTile>
                }
                testID="plans-current"
              />
              <ListRow
                title="Histórico de cobranças"
                subtitle="Nenhuma cobrança até agora."
                leading={
                  <IconTile bg={c.surfaceMuted}>
                    <History size={20} color={c.text} />
                  </IconTile>
                }
              />
              <ListRow
                title="Trocar ou cancelar"
                subtitle="Pela loja do aparelho, quando quiser."
                leading={
                  <IconTile bg={c.surfaceMuted}>
                    <Store size={20} color={c.text} />
                  </IconTile>
                }
                onPress={() => setManage(true)}
                testID="plans-manage"
              />
              <ListRow
                title="Restaurar assinatura"
                subtitle="Já assinou em outro aparelho?"
                leading={
                  <IconTile bg={c.surfaceMuted}>
                    <RefreshCw size={20} color={c.text} />
                  </IconTile>
                }
                onPress={() => setManage(true)}
              />
            </ListGroup>
          </Section>
        }
        side={
          <Section eyebrow="Compromisso" title="O que nunca é pago">
            <View style={styles.never}>
              {alwaysFree.map((item) => (
                <View key={item} style={styles.neverRow}>
                  <ShieldCheck size={20} color={c.success} />
                  <Text variant="callout" style={styles.flex}>
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          </Section>
        }
      />

      <Text variant="small" color="textMuted" align={desktop ? 'center' : 'left'}>
        Preços em reais, com impostos. A assinatura renova sozinha até ser cancelada, sem multa, a qualquer momento. Ao cancelar, você
        mantém o plano até o fim do período pago e nunca perde progresso, XP ou certificados.
      </Text>

      <SubscribeSheet planId={chosen} billing={billing} kids={kids} onClose={() => setChosen(null)} />
      <ManageSheet visible={manage} onClose={() => setManage(false)} />
    </Screen>
  );
}

function PlanCard({ plan, billing, current, onChoose }: { plan: Plan; billing: Billing; current: boolean; onChoose: () => void }) {
  const { c } = useTheme();
  const price = priceFor(plan, billing);
  return (
    <View
      testID={`plan-card-${plan.id}`}
      style={[styles.card, { backgroundColor: c.surface, borderColor: current ? c.borderStrong : c.border }, current && styles.cardCurrent]}>
      <View style={styles.cardHead}>
        <Text variant="heading" accessibilityRole="header">
          {plan.name}
        </Text>
        {current ? (
          <View style={[styles.currentTag, { backgroundColor: c.surfaceMuted }]}>
            <View style={[styles.dot, { backgroundColor: c.accent }]} />
            <Text variant="small">Seu plano</Text>
          </View>
        ) : null}
      </View>
      <Text variant="caption" color="textMuted">
        {plan.pitch}
      </Text>

      <View>
        <View style={styles.price}>
          <Text variant="stat">{price.main}</Text>
          {price.suffix ? (
            <Text variant="caption" color="textMuted">
              {price.suffix}
            </Text>
          ) : null}
        </View>
        <Text variant="small" color="textMuted">
          {price.note ?? (plan.monthlyCents ? 'cancele quando quiser' : 'sem cartão e sem prazo')}
        </Text>
      </View>

      <View style={styles.highlights}>
        {plan.highlights.map((h) => (
          <View key={h} style={styles.highlight}>
            <Check size={16} color={c.success} strokeWidth={2.6} style={styles.highlightIcon} />
            <Text variant="caption" style={styles.flex}>
              {h}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.cardCta}>
        {current ? (
          <Button label="Plano atual" variant="outline" disabled compact />
        ) : (
          <Button label={`Assinar ${plan.name}`} variant="secondary" compact onPress={onChoose} testID={`plan-cta-${plan.id}`} />
        )}
      </View>
    </View>
  );
}

function Value({ value }: { value: FeatureValue }) {
  const { c } = useTheme();
  if (value === true) return <Check size={18} color={c.success} strokeWidth={2.6} />;
  if (value === false) return <Minus size={18} color={c.textSubtle} />;
  return (
    <Text variant="small" color="textMuted" align="center">
      {value}
    </Text>
  );
}

function spoken(value: FeatureValue) {
  if (value === true) return 'incluído';
  if (value === false) return 'não incluído';
  return value;
}

/**
 * O que acontece ao assinar — sem fingir uma compra.
 * No app publicado, o botão abre a folha de pagamento nativa da loja.
 */
function SubscribeSheet({ planId, billing, kids, onClose }: { planId: PlanId | null; billing: Billing; kids: boolean; onClose: () => void }) {
  const { c } = useTheme();
  // Mantém o último plano durante a animação de saída.
  const [shown, setShown] = useState<PlanId>('pro');
  if (planId && planId !== shown) setShown(planId);
  const plan = planById(planId ?? shown);
  const price = priceFor(plan, billing);

  const steps = [
    { title: 'Confirmação na loja', body: 'A compra é feita pelo Google Play ou pela App Store, com a forma de pagamento que você já usa lá.' },
    { title: 'Validação segura', body: 'O servidor da Kivo Lab confere o recibo com a loja antes de liberar qualquer recurso.' },
    { title: 'Recursos liberados', body: 'O plano vale em todos os seus aparelhos. Cancele quando quiser, pela própria loja.' },
  ];

  return (
    <Sheet
      visible={planId !== null}
      onClose={onClose}
      label={`Assinar o plano ${plan.name}`}
      footer={<Button label="Entendi" onPress={onClose} testID="plans-sheet-close" />}>
      <View style={styles.sheetHead}>
        <Text variant="eyebrow" color="textMuted">
          {billing === 'annual' ? 'Plano anual' : 'Plano mensal'}
        </Text>
        <Text variant="title">Kivo Lab {plan.name}</Text>
        <View style={styles.price}>
          <Text variant="stat">{price.main}</Text>
          <Text variant="caption" color="textMuted">
            {price.suffix}
            {price.note ? ` · ${price.note}` : ''}
          </Text>
        </View>
      </View>

      {kids ? (
        <Notice icon={Users} tone="primary">
          Assinaturas só podem ser feitas por um responsável, com a conta dele na loja. Peça para um adulto ver esta tela com você.
        </Notice>
      ) : null}

      <View style={styles.steps}>
        {steps.map((s, i) => (
          <View key={s.title} style={styles.step}>
            <View style={[styles.stepNum, { backgroundColor: c.surfaceMuted }]}>
              <Text variant="caption">{i + 1}</Text>
            </View>
            <View style={styles.flex}>
              <Text variant="bodyStrong">{s.title}</Text>
              <Text variant="caption" color="textMuted">
                {s.body}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <Notice icon={Info} tone="warning" testID="plans-demo-notice">
        Versão de demonstração: a assinatura ainda não está disponível e nenhuma cobrança é feita.
      </Notice>
    </Sheet>
  );
}

function ManageSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} label="Gerenciar assinatura" footer={<Button label="Entendi" onPress={onClose} />}>
      <Text variant="title">Gerenciar assinatura</Text>
      <Text variant="callout" color="textMuted">
        Troca de plano, cancelamento e reembolso são feitos pela loja onde você assinou — é ela que guarda seus dados de pagamento.
      </Text>
      <ListGroup inset={false}>
        <ListRow title="Android" subtitle="Google Play › Pagamentos e assinaturas › Assinaturas" dense />
        <ListRow title="iPhone e iPad" subtitle="Ajustes › seu nome › Assinaturas" dense />
      </ListGroup>
      <Text variant="callout" color="textMuted">
        Para restaurar, entre com a mesma conta da loja: o servidor da Kivo Lab confere o recibo e libera o plano neste aparelho.
      </Text>
      <Notice icon={Info} tone="warning">
        Versão de demonstração: ainda não há assinaturas para gerenciar.
      </Notice>
    </Sheet>
  );
}

function Notice({
  icon: Icon,
  tone,
  children,
  testID,
}: {
  icon: typeof Info;
  tone: 'warning' | 'primary';
  children: string;
  testID?: string;
}) {
  const { c } = useTheme();
  const bg = tone === 'warning' ? c.warningSoft : c.primarySoft;
  const fg = tone === 'warning' ? c.warning : c.primary;
  return (
    <View testID={testID} style={[styles.notice, { backgroundColor: bg }]}>
      <Icon size={18} color={fg} style={styles.highlightIcon} />
      <Text variant="caption" style={styles.flex}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  intro: { gap: space.lg },
  introRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space['3xl'] },
  introText: { gap: space.sm },
  billingDesktop: { width: 340 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  cardWrap: { flexGrow: 1, minWidth: 0 },
  card: { flex: 1, borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  cardCurrent: { borderWidth: 1.5 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  currentTag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.sm, paddingVertical: 3, borderRadius: radius.xs },
  dot: { width: 6, height: 6, borderRadius: 3 },
  price: { flexDirection: 'row', alignItems: 'baseline', gap: 4, flexWrap: 'wrap' },
  highlights: { gap: space.sm },
  highlight: { flexDirection: 'row', gap: space.sm },
  highlightIcon: { marginTop: 1 },
  cardCta: { marginTop: 'auto', paddingTop: space.xs },
  table: { borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden' },
  tr: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, minHeight: 48, paddingHorizontal: space.md },
  thead: { borderTopWidth: 0 },
  th: { flex: 1.6, paddingVertical: space.sm, paddingRight: space.sm },
  td: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: space.sm, paddingHorizontal: 2 },
  planHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  never: { gap: space.md },
  neverRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  sheetHead: { gap: space.xs },
  steps: { gap: space.lg },
  step: { flexDirection: 'row', gap: space.md },
  stepNum: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  notice: { flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md },
});
