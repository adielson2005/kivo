import { type Href, useRouter } from 'expo-router';
import { BookA, BookOpen, Briefcase, CloudOff, Gamepad2, History, Compass, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MascotHead } from '@/components/mascot/Mascot';
import { HolidayGarland } from '@/components/natal/HolidayGarland';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Choice';
import { IconTile, ListGroup, ListRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { gameById, type GameId } from '@/content/games';
import { type Content, useContent } from '@/content/live';
import type { Activity } from '@/domain/activity';
import { isHolidaySeason } from '@/lib/season';
import { paidPlansOpen } from '@/services/config';
import { useLibrary } from '@/store/library';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Tab = 'saved' | 'favorites' | 'history' | 'downloads';

function Empty({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body: string; action?: { label: string; onPress: () => void } }) {
  const { c } = useTheme();
  return (
    <View style={[styles.empty, { backgroundColor: c.bgSubtle, borderColor: c.border }]}>
      <View style={styles.emptyArt}>
        <MascotHead size={68} face="curious" />
        <View style={[styles.emptyBadge, { backgroundColor: c.surface, borderColor: c.bgSubtle }]}>
          <Icon size={14} color={c.textMuted} />
        </View>
      </View>
      <Text variant="subheading" align="center">
        {title}
      </Text>
      <Text variant="callout" color="textMuted" align="center">
        {body}
      </Text>
      {action ? (
        <View style={styles.emptyAction}>
          <Button label={action.label} variant="outline" compact block={false} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}

/** O conteúdo vem por parâmetro (o de agora, lido com useContent): a lista acompanha o catálogo. */
function describe(a: Activity, all: Content): { title: string; subtitle: string; icon: LucideIcon; href?: Href } | null {
  const when = new Date(a.at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  const xp = a.xp > 0 ? ` · +${a.xp} XP` : '';
  switch (a.type) {
    case 'lesson_completed': {
      const l = all.lessons.find((x) => x.id === a.refId);
      return l ? { title: l.title, subtitle: `Aula concluída · ${when}${xp}`, icon: BookOpen, href: { pathname: '/lesson/[id]', params: { id: l.id } } } : null;
    }
    case 'game_level_completed': {
      const [gameId] = a.refId.split(':');
      const g = gameById(gameId as GameId);
      return g ? { title: g.title, subtitle: `Fase concluída · ${when}${xp}`, icon: Gamepad2, href: g.href } : null;
    }
    case 'term_viewed': {
      const t = all.terms.find((x) => x.id === a.refId);
      return t ? { title: t.name, subtitle: `Termo consultado · ${when}`, icon: BookA, href: { pathname: '/dictionary/[id]', params: { id: t.id } } } : null;
    }
    case 'profession_viewed': {
      const p = all.professions.find((x) => x.id === a.refId);
      return p ? { title: p.name, subtitle: `Profissão vista · ${when}`, icon: Compass, href: { pathname: '/career/[id]', params: { id: p.id } } } : null;
    }
    default:
      return null;
  }
}

export default function LibraryScreen() {
  const router = useRouter();
  const { c, tone } = useTheme();
  const [tab, setTab] = useState<Tab>('saved');
  const savedProfessions = useLibrary((s) => s.savedProfessions);
  const favoriteLessons = useLibrary((s) => s.favoriteLessons);
  const favoriteTerms = useLibrary((s) => s.favoriteTerms);
  const activities = useProgress((s) => s.activities);
  const all = useContent();

  const history = activities
    .map((a) => ({ a, d: describe(a, all) }))
    .filter((x): x is { a: Activity; d: NonNullable<ReturnType<typeof describe>> } => !!x.d)
    .slice(0, 25);

  return (
    <Screen gap={space.xl}>
      {isHolidaySeason() ? <HolidayGarland charm="candycane" /> : null}
      <View style={styles.head}>
        <Text variant="title" accessibilityRole="header">
          Biblioteca
        </Text>
      </View>

      <Segmented<Tab>
        label="Seções da biblioteca"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'saved', label: 'Salvos' },
          { value: 'favorites', label: 'Favoritos' },
          { value: 'history', label: 'Histórico' },
          { value: 'downloads', label: 'Downloads' },
        ]}
      />

      {tab === 'saved' ? (
        savedProfessions.length === 0 ? (
          <Empty
            icon={Briefcase}
            title="Nenhuma profissão salva"
            body="Salve carreiras que despertam sua curiosidade para comparar e voltar depois."
            action={{ label: 'Explorar profissões', onPress: () => router.push('/explore') }}
          />
        ) : (
          <Section eyebrow={`Profissões · ${savedProfessions.length}`}>
            <ListGroup>
              {savedProfessions.map((id) => {
                const p = all.professions.find((x) => x.id === id);
                if (!p) return null;
                return (
                  <ListRow
                    key={id}
                    title={p.name}
                    subtitle={p.oneLiner}
                    leading={
                      <IconTile bg={tone('career').soft}>
                        <Briefcase size={18} color={tone('career').ink} />
                      </IconTile>
                    }
                    onPress={() => router.push({ pathname: '/career/[id]', params: { id } })}
                  />
                );
              })}
            </ListGroup>
          </Section>
        )
      ) : null}

      {tab === 'favorites' ? (
        favoriteLessons.length + favoriteTerms.length === 0 ? (
          <Empty
            icon={BookOpen}
            title="Sem favoritos ainda"
            body="Toque no marcador de uma aula ou de um termo do dicionário para guardá-lo aqui."
            action={{ label: 'Abrir o dicionário', onPress: () => router.push('/dictionary') }}
          />
        ) : (
          <>
            {favoriteLessons.length > 0 ? (
              <Section eyebrow={`Aulas · ${favoriteLessons.length}`}>
                <ListGroup>
                  {favoriteLessons.map((id) => {
                    const l = all.lessons.find((x) => x.id === id);
                    return l ? (
                      <ListRow
                        key={id}
                        title={l.title}
                        subtitle={`${l.minutes} min · ${l.level}`}
                        leading={
                          <IconTile bg={tone('dev').soft}>
                            <BookOpen size={18} color={tone('dev').ink} />
                          </IconTile>
                        }
                        onPress={() => router.push({ pathname: '/lesson/[id]', params: { id } })}
                      />
                    ) : null;
                  })}
                </ListGroup>
              </Section>
            ) : null}
            {favoriteTerms.length > 0 ? (
              <Section eyebrow={`Termos · ${favoriteTerms.length}`}>
                <ListGroup>
                  {favoriteTerms.map((id) => {
                    const t = all.terms.find((x) => x.id === id);
                    return t ? (
                      <ListRow
                        key={id}
                        title={t.name}
                        subtitle={t.simple}
                        leading={
                          <IconTile bg={tone('ai').soft}>
                            <BookA size={18} color={tone('ai').ink} />
                          </IconTile>
                        }
                        onPress={() => router.push({ pathname: '/dictionary/[id]', params: { id } })}
                      />
                    ) : null;
                  })}
                </ListGroup>
              </Section>
            ) : null}
          </>
        )
      ) : null}

      {tab === 'history' ? (
        history.length === 0 ? (
          <Empty
            icon={History}
            title="Seu histórico aparece aqui"
            body="Aulas concluídas, fases de jogos, termos consultados e profissões vistas."
            action={{ label: 'Começar uma aula', onPress: () => router.push('/') }}
          />
        ) : (
          <ListGroup>
            {history.map(({ a, d }) => (
              <ListRow
                key={a.id}
                dense
                title={d.title}
                subtitle={d.subtitle}
                leading={
                  <IconTile bg={c.surfaceMuted} sizePx={36}>
                    <d.icon size={16} color={c.textMuted} />
                  </IconTile>
                }
                onPress={d.href ? () => router.push(d.href!) : undefined}
              />
            ))}
          </ListGroup>
        )
      ) : null}

      {tab === 'downloads' ? (
        <View style={styles.downloads}>
          <Empty
            icon={CloudOff}
            title="Estudar sem internet"
            body={
              paidPlansOpen()
                ? 'Downloads para estudar offline fazem parte do plano Pro. Todo o conteúdo continua disponível online, de graça, no plano Free.'
                : 'Downloads para estudar offline ainda não estão disponíveis. Todo o conteúdo continua online, de graça, no plano Free.'
            }
            action={{ label: paidPlansOpen() ? 'Comparar planos' : 'Ver meu plano', onPress: () => router.push('/plans') }}
          />
          <View style={[styles.plan, { borderColor: c.border }]}>
            <Text variant="eyebrow" color="textMuted">
              Seu plano
            </Text>
            <Text variant="heading">Free</Text>
            <Text variant="caption" color="textMuted">
              Todas as profissões, roadmaps, aulas, jogos e o dicionário completo. Seu progresso fica salvo e é sincronizado quando a
              conexão voltar. Laboratórios remotos nunca ficam disponíveis offline.
            </Text>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.xs },
  empty: { borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', paddingVertical: space['3xl'], paddingHorizontal: space['2xl'], gap: space.sm, alignItems: 'center' },
  emptyAction: { alignSelf: 'center', marginTop: space.sm },
  emptyArt: { marginBottom: space.xs },
  emptyBadge: {
    position: 'absolute',
    right: -6,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloads: { gap: space.lg },
  plan: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.xs },
});
