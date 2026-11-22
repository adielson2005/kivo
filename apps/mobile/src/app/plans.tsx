import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, CircleAlert, CircleCheck, Clock, Info, KeyRound, Lock, Minus, School, ShieldCheck, UserMinus, Users } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { MascotHead } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { OptionCard, Segmented } from '@/components/ui/Choice';
import { Columns } from '@/components/ui/Columns';
import { IconTile, ListGroup, ListRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { TopBar } from '@/components/ui/TopBar';
import {
  alwaysFree,
  annualSavings,
  type Billing,
  familyPlan,
  type FeatureValue,
  features,
  formatBRL,
  type Plan,
  type PlanId,
  planById,
  plans,
  priceFor,
  SCHOOL_SEAT_MONTHLY_CENTS,
} from '@/content/plans';
import { useLayout } from '@/hooks/useLayout';
import { paidPlansOpen } from '@/services/config';
import { billing as api, formatDate, METHOD_LABEL, type MyPlan, type Offer, type Offers, type PaidPlanId } from '@/services/billing';
import { useProfile } from '@/store/profile';
import { isRemoteAccount, useSession } from '@/store/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const TRIES = 20;

/**
 * Planos e assinatura (seção 19): comparação, contratação pelo Mercado Pago, gerenciamento,
 * cancelamento, plano Família e plano escolar.
 *
 * Nada aqui simula cobrança: o plano só muda quando o Mercado Pago confirma o pagamento para o
 * servidor. Sem a API (ou sem as credenciais no servidor), a tela explica que os planos pagos
 * ainda não estão ativos.
 */
export default function PlansScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const { desktop, wide } = useLayout();
  const ageGroup = useProfile((s) => s.ageGroup);
  const session = useSession((s) => s.session);
  const signed = isRemoteAccount(session);
  const minor = ageGroup === 'kids' || ageGroup === 'teens';
  const [cycle, setCycle] = useState<Billing>('monthly');
  const [chosen, setChosen] = useState<PaidPlanId | null>(null);
  const [offers, setOffers] = useState<Offers | null>(null);
  const [mine, setMine] = useState<MyPlan | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [codeOpen, setCodeOpen] = useState(false);
  const [schoolOpen, setSchoolOpen] = useState(false);
  const [invite, setInvite] = useState<{ code: string; expires_at: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { pagamento } = useLocalSearchParams<{ pagamento?: string }>();
  const [payment, setPayment] = useState<'checking' | 'paid' | 'pending' | 'failed' | null>(pagamento ? 'checking' : null);
  const savings = Math.round(annualSavings(planById('pro')) * 100);
  const cardBasis = desktop ? '22%' : wide ? '45%' : '100%';
  const current: PlanId = mine?.plan ?? 'free';

  const refresh = useCallback(async () => {
    setMine(await api.myPlan());
  }, []);

  useEffect(() => {
    if (!api.available()) return;
    void api.offers().then((r) => setOffers(r.ok ? r.value : null));
    void api.myPlan().then(setMine);
  }, []);

  // Voltou do Mercado Pago: confere a compra até a confirmação chegar (o Pix pode levar um pouco).
  useEffect(() => {
    if (!pagamento || !signed) return;
    let stop = false;
    void (async () => {
      for (let i = 0; i < TRIES && !stop; i += 1) {
        const r = await api.checkoutStatus(pagamento);
        const status = r.ok ? r.value.status : 'unknown';
        if (['paid', 'authorized'].includes(status)) {
          setPayment('paid');
          await refresh();
          return;
        }
        if (['rejected', 'cancelled', 'refunded', 'charged_back'].includes(status)) {
          setPayment('failed');
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
      if (!stop) setPayment('pending');
    })();
    return () => {
      stop = true;
    };
  }, [pagamento, signed, refresh]);

  const generateInvite = async () => {
    const r = await api.familyInvite();
    if (r.ok) setInvite(r.value);
    else setNotice(r.message);
  };

  // Planos pagos fechados por enquanto: só o Free, sem nenhum caminho até o pagamento.
  if (!paidPlansOpen()) {
    const subscriptions = mine?.subscriptions ?? [];
    return (
      <Screen testID="plans" width="wide" gap={space['3xl']} topBar={<TopBar title="Planos" fallbackHref="/profile" width="wide" />}>
        {payment ? <PaymentBanner state={payment} /> : null}

        <View style={[styles.freeOnly, desktop && styles.freeOnlyWide]}>
          <View style={styles.introText}>
            <Text variant="title" accessibilityRole="header">
              Seu plano
            </Text>
            <Text variant="callout" color="textMuted">
              Por enquanto, o Kivo Lab tem só o plano Free, e ele já traz todo o conhecimento fundamental: sem cartão e sem prazo.
            </Text>
          </View>

          <PlanCard plan={planById('free')} billing="monthly" current onChoose={() => undefined} />

          <View style={[styles.notice, { backgroundColor: c.surfaceMuted }]} testID="plans-locked">
            <Lock size={20} color={c.textMuted} />
            <Text variant="callout" color="textMuted" style={styles.flex}>
              Os planos pagos estão fechados por enquanto. Nada muda no que você já tem: progresso, XP e certificados continuam seus.
            </Text>
          </View>

          {subscriptions.length ? (
            <Section title="Sua assinatura">
              <ListGroup>
                {subscriptions.map((s) => (
                  <ListRow
                    key={s.id}
                    title={`${s.plan_name} · ${s.mode === 'recurring' ? 'mensal no cartão' : 'pré-pago'}`}
                    subtitle={s.renews ? `Renova em ${formatDate(s.current_period_end)}. Cancele quando quiser.` : `Vale até ${formatDate(s.current_period_end)}.`}
                    trailing={s.renews ? <Button label="Cancelar" variant="quiet" compact block={false} onPress={() => setCancelId(s.id)} /> : undefined}
                  />
                ))}
              </ListGroup>
            </Section>
          ) : null}

          <Section title="O que nunca é pago">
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
        </View>

        <CancelSheet
          id={cancelId}
          onClose={() => setCancelId(null)}
          onDone={async () => {
            setCancelId(null);
            await refresh();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen testID="plans" width="wide" gap={space['3xl']} topBar={<TopBar title="Planos" fallbackHref="/profile" width="wide" />}>
      {payment ? <PaymentBanner state={payment} /> : null}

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
            value={cycle}
            onChange={setCycle}
            options={[
              { value: 'monthly', label: 'Mensal' },
              { value: 'annual', label: `Anual · economize ${savings}%` },
            ]}
          />
        </View>
      </View>

      <Text variant="callout" color="textMuted">
        {ageGroup === 'kids'
          ? 'Tudo o que você precisa para aprender já é seu. Assinaturas só podem ser feitas por um responsável.'
          : 'Aqui ninguém compra XP, ranking ou certificado. Os planos só ampliam ferramentas — o conteúdo é o mesmo para todo mundo.'}
      </Text>

      <View style={styles.grid}>
        {plans.map((p) => (
          <View key={p.id} style={[styles.cardWrap, { flexBasis: cardBasis }]}>
            <PlanCard plan={p} billing={cycle} current={p.id === current} onChoose={() => setChosen(p.id as PaidPlanId)} />
          </View>
        ))}
      </View>

      <Section title="Comparar planos">
        <View style={[styles.table, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[styles.tr, styles.thead]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={styles.th} />
            {plans.map((p) => (
              <View key={p.id} style={styles.td}>
                <View style={styles.planHead}>
                  {p.id === current ? <View style={[styles.dot, { backgroundColor: c.accent }]} /> : null}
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
          <>
            <Section title="Sua assinatura">
              <ListGroup>
                <ListRow
                  title={`Plano atual: ${mine?.plan_name ?? 'Free'}`}
                  subtitle={currentSubtitle(mine)}
                  leading={
                    <IconTile bg={c.accentSoft}>
                      <MascotHead size={30} face="happy" />
                    </IconTile>
                  }
                  testID="plans-current"
                />
                {(mine?.subscriptions ?? []).map((s) => (
                  <ListRow
                    key={s.id}
                    title={`${s.plan_name} · ${s.mode === 'recurring' ? 'mensal no cartão' : 'pré-pago'}`}
                    subtitle={
                      s.renews
                        ? `Renova em ${formatDate(s.current_period_end)}. Cancele quando quiser.`
                        : s.status === 'expired'
                          ? 'Terminou.'
                          : `Vale até ${formatDate(s.current_period_end)}${s.canceled_at ? ' · renovação cancelada' : ''}.`
                    }
                    trailing={s.renews ? <Button label="Cancelar" variant="quiet" compact block={false} onPress={() => setCancelId(s.id)} /> : undefined}
                  />
                ))}
                <ListRow
                  title="Tenho um código"
                  subtitle="Convite do plano Família ou código da escola"
                  leading={
                    <IconTile bg={c.surfaceMuted}>
                      <KeyRound size={20} color={c.text} />
                    </IconTile>
                  }
                  onPress={() => setCodeOpen(true)}
                  testID="plans-code"
                />
              </ListGroup>
            </Section>

            <Section title="Plano Família">
              <View style={[styles.box, { backgroundColor: c.surface, borderColor: c.border }]} testID="plans-family">
                <View style={styles.boxHead}>
                  <IconTile bg={c.surfaceMuted}>
                    <Users size={20} color={c.text} />
                  </IconTile>
                  <View style={styles.flex}>
                    <Text variant="bodyStrong">{familyPlan.pitch}</Text>
                    <Text variant="caption" color="textMuted">
                      {`${formatBRL(familyPlan.monthlyCents)}/mês ou ${formatBRL(familyPlan.annualCents)}/ano · ${familyPlan.highlights[2]}`}
                    </Text>
                  </View>
                </View>
                {mine?.family?.role === 'owner' ? (
                  <View style={styles.boxBody}>
                    {mine.family.members.map((m) => (
                      <View key={m.id} style={styles.memberRow}>
                        <Text variant="callout" style={styles.flex}>
                          {m.name}
                        </Text>
                        <Button
                          label="Tirar"
                          variant="quiet"
                          compact
                          block={false}
                          leadingIcon={UserMinus}
                          onPress={async () => {
                            const r = await api.familyRemove(m.id);
                            if (!r.ok) setNotice(r.message);
                            await refresh();
                          }}
                        />
                      </View>
                    ))}
                    <Text variant="small" color="textMuted">{`${mine.family.members.length} de ${mine.family.max} contas convidadas`}</Text>
                    {mine.family.active && mine.family.members.length < mine.family.max ? (
                      <Button label="Convidar uma conta" variant="outline" compact onPress={generateInvite} testID="plans-family-invite" />
                    ) : null}
                  </View>
                ) : mine?.family?.role === 'member' ? (
                  <View style={styles.boxBody}>
                    <Text variant="callout">{`Você está no plano Família de ${mine.family.owner_name}.`}</Text>
                    <Button
                      label="Sair do plano Família"
                      variant="quiet"
                      compact
                      block={false}
                      onPress={async () => {
                        await api.familyLeave();
                        await refresh();
                      }}
                    />
                  </View>
                ) : (
                  <Button label="Assinar o Família" variant="secondary" compact onPress={() => setChosen('family')} testID="plan-cta-family" />
                )}
              </View>
            </Section>

            <Section title="Plano escolar">
              <View style={[styles.box, { backgroundColor: c.surface, borderColor: c.border }]} testID="plans-school">
                <View style={styles.boxHead}>
                  <IconTile bg={c.surfaceMuted}>
                    <School size={20} color={c.text} />
                  </IconTile>
                  <View style={styles.flex}>
                    <Text variant="bodyStrong">Para escolas, ONGs e empresas</Text>
                    <Text variant="caption" color="textMuted">
                      {`${formatBRL(SCHOOL_SEAT_MONTHLY_CENTS)} por aluno por mês. A escola recebe um código e cada aluno entra com a própria conta — sem coletar dados extras dos alunos.`}
                    </Text>
                  </View>
                </View>
                {mine?.school ? (
                  <Text variant="callout">{`Você usa as vagas de ${mine.school.name}${mine.school.until ? ` até ${formatDate(mine.school.until)}` : ''}.`}</Text>
                ) : (
                  <Button label="Pedir uma proposta" variant="outline" compact onPress={() => setSchoolOpen(true)} testID="plans-school-request" />
                )}
              </View>
            </Section>
          </>
        }
        side={
          <Section title="O que nunca é pago">
            <View style={styles.never}>
              {alwaysFree.map((item) => (
                <View key={item} style={styles.neverRow}>
                  <ShieldCheck size={20} color={c.success} />
                  <Text variant="callout" style={styles.flex}>
                    {item}
                  </Text>
                </View>
              ))}
              <View style={styles.neverRow}>
                <Lock size={20} color={c.success} />
                <Text variant="callout" style={styles.flex}>
                  Pagamento no ambiente do Mercado Pago: os dados do seu cartão nunca passam pelo Kivo Lab.
                </Text>
              </View>
            </View>
          </Section>
        }
      />

      {notice ? (
        <Text variant="small" color="danger" accessibilityRole="alert">
          {notice}
        </Text>
      ) : null}

      <Text variant="small" color="textMuted" align={desktop ? 'center' : 'left'}>
        Preços em reais, com impostos. O mensal no cartão renova sozinho até ser cancelado, sem multa, a qualquer momento; Pix, boleto e o anual não
        renovam. Ao cancelar, você mantém o plano até o fim do período pago e nunca perde progresso, XP ou certificados. Arrependeu-se? Em até 7 dias
        da compra, devolvemos o valor (Código de Defesa do Consumidor, art. 49).
      </Text>

      <SubscribeSheet
        planId={chosen}
        cycle={cycle}
        offers={offers}
        signed={signed}
        minor={minor}
        ageGroup={ageGroup}
        onLogin={() => {
          setChosen(null);
          router.push('/login');
        }}
        onClose={() => setChosen(null)}
      />
      <CancelSheet
        id={cancelId}
        onClose={() => setCancelId(null)}
        onDone={async () => {
          setCancelId(null);
          await refresh();
        }}
      />
      <CodeSheet
        visible={codeOpen}
        signed={signed}
        onClose={() => setCodeOpen(false)}
        onDone={async () => {
          setCodeOpen(false);
          await refresh();
        }}
      />
      <SchoolSheet visible={schoolOpen} signed={signed} onClose={() => setSchoolOpen(false)} />
      <Sheet visible={invite !== null} onClose={() => setInvite(null)} label="Convite do plano Família" footer={<Button label="Pronto" onPress={() => setInvite(null)} />}>
        <Text variant="title">Convite do plano Família</Text>
        <Text variant="callout" color="textMuted">
          Passe este código para a pessoa. Ela entra na conta dela, abre Planos › Tenho um código e digita. Vale uma vez, por 7 dias.
        </Text>
        <Text variant="display" align="center" selectable testID="plans-invite-code">
          {invite?.code ?? ''}
        </Text>
      </Sheet>
    </Screen>
  );
}

function currentSubtitle(mine: MyPlan | null): string {
  if (!mine || mine.plan === 'free') return 'Free · ativo. Sem cobrança e sem prazo.';
  const from = mine.source === 'family' ? 'pelo plano Família' : mine.source === 'school' ? 'pela escola' : 'assinatura';
  return `${from}${mine.until ? ` · até ${formatDate(mine.until)}` : ''}`;
}

function PaymentBanner({ state }: { state: 'checking' | 'paid' | 'pending' | 'failed' }) {
  const { c } = useTheme();
  const copy = {
    checking: { icon: Clock, bg: c.primarySoft, fg: c.primary, text: 'Conferindo seu pagamento com o Mercado Pago…' },
    paid: { icon: CircleCheck, bg: c.successSoft, fg: c.success, text: 'Pagamento confirmado! Seu plano já está ativo.' },
    pending: {
      icon: Clock,
      bg: c.warningSoft,
      fg: c.warning,
      text: 'Ainda esperando a confirmação. Pix e boleto podem levar alguns minutos (boleto, até 2 dias úteis). O plano ativa sozinho.',
    },
    failed: { icon: CircleAlert, bg: c.dangerSoft, fg: c.danger, text: 'O pagamento não foi aprovado. Nada foi cobrado; você pode tentar de novo.' },
  }[state];
  const Icon = copy.icon;
  return (
    <View style={[styles.notice, { backgroundColor: copy.bg }]} accessibilityRole="alert" testID={`plans-payment-${state}`}>
      <Icon size={20} color={copy.fg} />
      <Text variant="callout" style={styles.flex}>
        {copy.text}
      </Text>
    </View>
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
        ) : plan.id === 'free' ? null : (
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

/** Ofertas de um plano: do servidor quando há API; sem ela, as do app (só para mostrar). */
function offersFor(planId: PaidPlanId, offers: Offers | null): Offer[] {
  if (offers) return offers.offers.filter((o) => o.plan === planId);
  return [];
}

function SubscribeSheet({
  planId,
  cycle,
  offers,
  signed,
  minor,
  ageGroup,
  onLogin,
  onClose,
}: {
  planId: PaidPlanId | null;
  cycle: Billing;
  offers: Offers | null;
  signed: boolean;
  minor: boolean;
  ageGroup: string | null;
  onLogin: () => void;
  onClose: () => void;
}) {
  // Mantém o último plano durante a animação de saída.
  const [shown, setShown] = useState<PaidPlanId>('pro');
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (planId && planId !== shown) {
    setShown(planId);
    setPick(null);
    setError(null);
  }
  const id = planId ?? shown;
  const name = id === 'family' ? familyPlan.name : planById(id).name;
  const list = offersFor(id, offers);
  const enabled = !!offers?.enabled;
  const preferred = list.find((o) => (cycle === 'annual' ? o.months === 12 : o.kind === 'subscription'))?.id ?? list[0]?.id ?? null;
  const selected = pick ?? preferred;
  const canBuy = signed && !minor && ageGroup === 'adults' && enabled && list.length > 0;

  const go = async () => {
    if (!selected || busy) return;
    setBusy(true);
    setError(null);
    const r = await api.checkout(selected);
    setBusy(false);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    // Checkout do Mercado Pago (fora do app). A volta cai em /plans?pagamento=<id>.
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(r.value);
    else await Linking.openURL(r.value);
  };

  return (
    <Sheet
      visible={planId !== null}
      onClose={onClose}
      label={`Assinar o plano ${name}`}
      footer={
        canBuy ? (
          <Button label="Continuar para o pagamento" loading={busy} disabled={!selected} onPress={go} testID="plans-checkout" />
        ) : !signed && enabled ? (
          <Button label="Entrar para assinar" onPress={onLogin} testID="plans-login" />
        ) : (
          <Button label="Entendi" onPress={onClose} testID="plans-sheet-close" />
        )
      }>
      <View style={styles.sheetHead}>
        <Text variant="eyebrow" color="textMuted">
          Assinar
        </Text>
        <Text variant="title">Kivo Lab {name}</Text>
      </View>

      {ageGroup === 'kids' || minor ? (
        <Notice icon={Users} tone="primary">
          Assinaturas só podem ser feitas por um responsável. Peça para um adulto assinar o plano Família e convidar a sua conta.
        </Notice>
      ) : null}

      {!enabled ? (
        <Notice icon={Info} tone="warning" testID="plans-demo-notice">
          Os planos pagos ainda não estão ativos: nenhuma cobrança é feita. Todo o conteúdo fundamental continua grátis.
        </Notice>
      ) : (
        <View style={styles.options}>
          {list.map((o) => (
            <OptionCard
              key={o.id}
              title={`${formatBRL(o.amount_cents)} · ${o.label}`}
              description={
                o.kind === 'subscription'
                  ? 'Cobrança mensal no cartão. Renova sozinho; cancele quando quiser.'
                  : `${o.months === 12 ? '12 meses' : o.months === 1 ? '1 mês' : `${o.months} meses`} de uma vez, sem renovação · ${o.methods.map((m) => METHOD_LABEL[m]).join(', ')}`
              }
              selected={selected === o.id}
              onPress={() => setPick(o.id)}
              testID={`plans-offer-${o.id}`}
            />
          ))}
        </View>
      )}

      {enabled && !signed ? (
        <Notice icon={Info} tone="primary">
          Para assinar, entre na sua conta: o plano fica nela e vale em todos os seus aparelhos.
        </Notice>
      ) : null}

      {canBuy ? (
        <Notice icon={Lock} tone="primary">
          Você vai para o ambiente seguro do Mercado Pago. Os dados do cartão ficam com ele; o Kivo Lab recebe só a confirmação.
        </Notice>
      ) : null}

      {error ? (
        <Text variant="small" color="danger" accessibilityRole="alert" testID="plans-checkout-error">
          {error}
        </Text>
      ) : null}
    </Sheet>
  );
}

function CancelSheet({ id, onClose, onDone }: { id: string | null; onClose: () => void; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Sheet
      visible={id !== null}
      onClose={onClose}
      label="Cancelar a renovação"
      footer={
        <>
          <Button
            label="Cancelar a renovação"
            variant="secondary"
            loading={busy}
            onPress={async () => {
              if (!id) return;
              setBusy(true);
              const r = await api.cancel(id);
              setBusy(false);
              if (r.ok) onDone();
              else setError(r.message);
            }}
            testID="plans-cancel-confirm"
          />
          <Button label="Manter" variant="outline" onPress={onClose} />
        </>
      }>
      <Text variant="title">Cancelar a renovação?</Text>
      <Text variant="body" color="textMuted">
        Não há multa. Você continua com o plano até o fim do período já pago e não perde progresso, XP nem certificados.
      </Text>
      {error ? (
        <Text variant="small" color="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </Sheet>
  );
}

function CodeSheet({ visible, signed, onClose, onDone }: { visible: boolean; signed: boolean; onClose: () => void; onDone: () => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      label="Tenho um código"
      footer={
        signed ? (
          <Button
            label="Usar o código"
            loading={busy}
            disabled={code.replace(/[^0-9a-z]/gi, '').length < 8}
            onPress={async () => {
              setBusy(true);
              setError(null);
              const r = await api.redeem(code);
              setBusy(false);
              if (r.ok) {
                setCode('');
                onDone();
              } else setError(r.message);
            }}
            testID="plans-code-submit"
          />
        ) : (
          <Button label="Entendi" onPress={onClose} />
        )
      }>
      <Text variant="title">Tenho um código</Text>
      <Text variant="callout" color="textMuted">
        {signed ? 'Digite o convite do plano Família ou o código que a sua escola recebeu.' : 'Entre na sua conta para usar um código.'}
      </Text>
      {signed ? (
        <TextField label="Código" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} placeholder="ABCD-EFGH" maxLength={16} testID="plans-code-input" />
      ) : null}
      {error ? (
        <Text variant="small" color="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </Sheet>
  );
}

function SchoolSheet({ visible, signed, onClose }: { visible: boolean; signed: boolean; onClose: () => void }) {
  const [form, setForm] = useState({ institution: '', contact_name: '', contact_email: '', city: 'Parauapebas', students: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const students = Number(form.students.replace(/\D/g, ''));
  const ready = form.institution.trim().length > 1 && form.contact_name.trim().length > 1 && form.contact_email.includes('@') && students > 0;
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      label="Plano escolar"
      footer={
        signed && !result?.ok ? (
          <Button
            label="Enviar pedido"
            loading={busy}
            disabled={!ready}
            onPress={async () => {
              setBusy(true);
              const r = await api.schoolRequest({ ...form, students, message: form.message || undefined });
              setBusy(false);
              setResult(r.ok ? { ok: true, text: r.value.message } : { ok: false, text: r.message });
            }}
            testID="plans-school-send"
          />
        ) : (
          <Button label="Fechar" onPress={onClose} />
        )
      }>
      <Text variant="title">Plano escolar</Text>
      <Text variant="callout" color="textMuted">
        {signed
          ? 'Conte sobre a escola. A equipe do Kivo Lab responde com uma proposta pelo e-mail informado.'
          : 'Entre na sua conta para pedir uma proposta.'}
      </Text>
      {signed && !result?.ok ? (
        <>
          <TextField label="Escola ou instituição" value={form.institution} onChangeText={set('institution')} maxLength={120} />
          <TextField label="Seu nome" value={form.contact_name} onChangeText={set('contact_name')} maxLength={80} />
          <TextField label="E-mail para contato" value={form.contact_email} onChangeText={set('contact_email')} keyboardType="email-address" autoCapitalize="none" maxLength={254} />
          <TextField label="Cidade" value={form.city} onChangeText={set('city')} maxLength={80} />
          <TextField label="Quantos alunos" value={form.students} onChangeText={set('students')} keyboardType="number-pad" maxLength={6} />
          <TextField label="Mensagem (opcional)" value={form.message} onChangeText={set('message')} multiline maxLength={600} />
        </>
      ) : null}
      {result ? (
        <Text variant="callout" color={result.ok ? 'success' : 'danger'} accessibilityRole="alert">
          {result.text}
        </Text>
      ) : null}
    </Sheet>
  );
}

function Notice({ icon: Icon, tone, children, testID }: { icon: typeof Info; tone: 'warning' | 'primary'; children: string; testID?: string }) {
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
  freeOnly: { gap: space['2xl'], width: '100%' },
  freeOnlyWide: { maxWidth: 560, alignSelf: 'center' },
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
  options: { gap: space.sm },
  box: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  boxHead: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  boxBody: { gap: space.sm },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  notice: { flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md },
});
