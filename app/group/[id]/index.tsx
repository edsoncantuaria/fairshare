import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGlobalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../src/theme/ThemeContext';
import { useAppStore } from '../../../src/store/appStore';
import { computeBalances } from '../../../src/domain/balances';
import { computeSettlements } from '../../../src/domain/settle';
import { formatMinor } from '../../../src/domain/currencies';
import { RouteStopCard } from '../../../src/components/RouteStopCard';
import { RouteBadge } from '../../../src/components/RouteBadge';
import { AvatarTag } from '../../../src/components/AvatarTag';
import { ConfirmModal } from '../../../src/components/ConfirmModal';
import { SkeletonCard } from '../../../src/components/SkeletonCard';
import { AppModal } from '../../../src/components/AppModal';
import { Columns } from '../../../src/components/Columns';
import { PressScale } from '../../../src/components/PressScale';
import { useToast } from '../../../src/components/ToastContext';
import { SHELL_MAX_WIDTH } from '../../../src/hooks/useWideLayout';

export default function GroupRouteScreen() {
  const { id } = useGlobalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { theme } = useTheme();
  const {
    ready,
    groups,
    expensesByGroup,
    settlementsByGroup,
    ratesByGroup,
    loadGroup,
    deleteExpense,
  } = useAppStore();
  const router = useRouter();
  const showToast = useToast();
  const [query, setQuery] = useState('');
  const group = groups.find((g) => g.id === id);
  const expenses = useMemo(() => expensesByGroup[id ?? ''] ?? [], [expensesByGroup, id]);
  const settlements = useMemo(() => settlementsByGroup[id ?? ''] ?? [], [settlementsByGroup, id]);
  const rates = useMemo(() => ratesByGroup[id ?? ''] ?? {}, [ratesByGroup, id]);

  const [heroTab, setHeroTab] = useState<'me' | 'all'>('me');
  const [showInfo, setShowInfo] = useState(false);
  const [personFilter, setPersonFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  useEffect(() => {
    if (id) void loadGroup(id);
  }, [id, loadGroup]);

  const balances = useMemo(() => {
    if (!group) return null;
    return computeBalances(group, expenses, settlements, rates);
  }, [group, expenses, settlements, rates]);

  const suggestions = useMemo(() => {
    if (!balances) return [];
    return computeSettlements(
      balances.balances.map((b) => ({ memberId: b.memberId, netMinor: b.netMinor })),
    );
  }, [balances]);

  const categoriesPresent = useMemo(() => {
    const set = new Set<string>();
    for (const e of expenses) set.add(e.category);
    return Array.from(set);
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...expenses].reverse().filter((e) => {
      if (q && !e.description.toLowerCase().includes(q)) return false;
      if (personFilter !== 'all' && e.payerId !== personFilter) return false;
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      return true;
    });
  }, [expenses, personFilter, categoryFilter, query]);

  const styles = useMemo(() => makeStyles(theme), [theme]);
  const locale = i18n.language;

  if (!ready) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.container}>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={2} />
        </View>
      </SafeAreaView>
    );
  }

  if (!group) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.container}>
          <Text style={styles.muted}>{t('errors.notFound')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={() => router.replace('/')}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>{t('common.back')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const total = balances?.totalBaseMinor ?? 0;
  const myEntry = balances?.balances[0];
  const myNet = myEntry?.netMinor ?? 0;
  const myTone = myNet > 0 ? 'receive' : myNet < 0 ? 'owe' : 'settled';
  const myBadgeLabel =
    myNet > 0 ? t('group.receives') : myNet < 0 ? t('group.owes') : t('group.settled');
  const myAmountColor =
    myNet > 0 ? theme.colors.receiveText : myNet < 0 ? theme.colors.oweText : theme.colors.ink;

  const dateSpan =
    group.startDate && group.endDate
      ? `${group.startDate} – ${group.endDate}`
      : (group.startDate ?? group.endDate ?? '');

  const confirmDeleteExpense = async () => {
    if (!pendingDelete || !id) return;
    await deleteExpense(pendingDelete, id);
    setPendingDelete(null);
    showToast(t('toast.expenseDeleted'));
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={styles.safe}
        contentContainerStyle={styles.container}
      >
        <View style={styles.headerRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('a11y.goBack')}
            onPress={() => router.replace('/')}
            style={styles.backButton}
          >
            <Text style={styles.backIcon}>‹</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} testID="screen-content-start" numberOfLines={1}>
              {group.name}
            </Text>
            <Text style={styles.sub} numberOfLines={1}>
              {dateSpan ? `${dateSpan} · ` : ''}
              {group.baseCurrency} · {t('route.peopleCount', { count: group.members.length })}
            </Text>
          </View>
        </View>

        <Columns
          left={
            <View style={styles.heroCard}>
              <View style={styles.heroTopRow}>
                <View style={styles.segmentedTrack}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('route.myBalance')}
                    accessibilityState={{ selected: heroTab === 'me' }}
                    onPress={() => setHeroTab('me')}
                    style={[styles.segmentBtn, heroTab === 'me' && styles.segmentBtnActive]}
                  >
                    <Text
                      style={[styles.segmentText, heroTab === 'me' && styles.segmentTextActive]}
                    >
                      {t('route.myBalance')}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('route.allBalances')}
                    accessibilityState={{ selected: heroTab === 'all' }}
                    onPress={() => setHeroTab('all')}
                    style={[styles.segmentBtn, heroTab === 'all' && styles.segmentBtnActive]}
                  >
                    <Text
                      style={[styles.segmentText, heroTab === 'all' && styles.segmentTextActive]}
                    >
                      {t('route.allBalances')}
                    </Text>
                  </Pressable>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('route.balanceInfoTitle')}
                  onPress={() => setShowInfo(true)}
                  style={styles.infoButton}
                >
                  <Text style={styles.infoIcon}>i</Text>
                </Pressable>
              </View>

              {heroTab === 'me' ? (
                <View style={styles.heroBody}>
                  <View style={styles.heroLabelRow}>
                    <Text style={styles.sectionLabel}>
                      {group.members[0]?.name ?? t('common.you')}
                    </Text>
                    <RouteBadge label={myBadgeLabel} tone={myTone} />
                  </View>
                  <Text
                    style={[styles.heroAmount, { color: myAmountColor }]}
                    accessibilityRole="text"
                  >
                    {formatMinor(Math.abs(myNet), group.baseCurrency, locale)}
                  </Text>
                  <Text style={styles.metaMono}>
                    {t('route.groupTotal')}: {formatMinor(total, group.baseCurrency, locale)}
                  </Text>
                  {suggestions.length > 0 ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('route.seeSettlements', { count: suggestions.length })}
                      onPress={() => router.push(`/group/${id}/settle`)}
                      style={styles.inlineLink}
                    >
                      <Text style={styles.inlineLinkText}>
                        {t('route.seeSettlements', { count: suggestions.length })}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : (
                <View style={styles.allBalancesList}>
                  {balances?.balances.map((b, idx) => {
                    const member = group.members.find((m) => m.id === b.memberId);
                    const name = member?.name ?? b.memberId;
                    const net = b.netMinor;
                    const tone = net > 0 ? 'receive' : net < 0 ? 'owe' : 'settled';
                    const label =
                      net > 0
                        ? t('group.receives')
                        : net < 0
                          ? t('group.owes')
                          : t('group.settled');
                    const amountColor =
                      net > 0
                        ? theme.colors.receiveText
                        : net < 0
                          ? theme.colors.oweText
                          : theme.colors.muted;
                    return (
                      <View
                        key={b.memberId}
                        style={[styles.balanceRow, idx > 0 && styles.balanceRowBorder]}
                        accessibilityLabel={`${name} ${label} ${formatMinor(Math.abs(net), group.baseCurrency, locale)}`}
                      >
                        <View style={styles.balanceLeft}>
                          <AvatarTag
                            name={name}
                            color={member?.color ?? theme.colors.accent}
                            size={30}
                          />
                          <View style={{ flex: 1, gap: 3 }}>
                            <Text style={styles.memberName} numberOfLines={1}>
                              {name}
                            </Text>
                            <RouteBadge label={label} tone={tone} />
                          </View>
                        </View>
                        <Text style={[styles.balanceAmount, { color: amountColor }]}>
                          {formatMinor(net, group.baseCurrency, locale)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          }
          right={
            <>
              <View style={styles.routeHeader}>
                <Text style={styles.sectionLabel}>
                  {t('route.eyebrow')} · {t('route.stops', { count: expenses.length })}
                </Text>
                <Text style={styles.metaMono}>
                  {formatMinor(total, group.baseCurrency, locale)}
                </Text>
              </View>

              {expenses.length > 0 ? (
                <View style={styles.filterGroup}>
                  <View style={styles.searchRow}>
                    <TextInput
                      accessibilityLabel={t('route.searchLabel')}
                      value={query}
                      onChangeText={setQuery}
                      placeholder={t('route.searchPlaceholder')}
                      placeholderTextColor={theme.colors.muted}
                      style={styles.searchInput}
                    />
                    {query ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('route.clearSearch')}
                        onPress={() => setQuery('')}
                        style={styles.searchClear}
                      >
                        <Text style={styles.backIcon}>×</Text>
                      </Pressable>
                    ) : null}
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.filterRow}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('route.allPeople')}
                        accessibilityState={{ selected: personFilter === 'all' }}
                        onPress={() => setPersonFilter('all')}
                        style={[
                          styles.filterPill,
                          personFilter === 'all' && styles.filterPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.filterPillText,
                            personFilter === 'all' && styles.filterPillTextActive,
                          ]}
                        >
                          {t('route.allPeople')}
                        </Text>
                      </Pressable>
                      {group.members.map((m) => {
                        const active = personFilter === m.id;
                        return (
                          <Pressable
                            key={m.id}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                            onPress={() => setPersonFilter(active ? 'all' : m.id)}
                            style={[styles.filterPill, active && styles.filterPillActive]}
                          >
                            <AvatarTag name={m.name} color={m.color} size={22} decorative />
                            <Text
                              style={[styles.filterPillText, active && styles.filterPillTextActive]}
                            >
                              {m.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </ScrollView>

                  {categoriesPresent.length > 1 ? (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={styles.filterRow}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={t('route.allCategories')}
                          accessibilityState={{ selected: categoryFilter === 'all' }}
                          onPress={() => setCategoryFilter('all')}
                          style={[
                            styles.filterPill,
                            categoryFilter === 'all' && styles.filterPillActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.filterPillText,
                              categoryFilter === 'all' && styles.filterPillTextActive,
                            ]}
                          >
                            {t('route.allCategories')}
                          </Text>
                        </Pressable>
                        {categoriesPresent.map((cat) => {
                          const active = categoryFilter === cat;
                          return (
                            <Pressable
                              key={cat}
                              accessibilityRole="button"
                              accessibilityLabel={t(`categories.${cat}`, { defaultValue: cat })}
                              accessibilityState={{ selected: active }}
                              onPress={() => setCategoryFilter(active ? 'all' : cat)}
                              style={[styles.filterPill, active && styles.filterPillActive]}
                            >
                              <Text
                                style={[
                                  styles.filterPillText,
                                  active && styles.filterPillTextActive,
                                ]}
                              >
                                {t(`categories.${cat}`, { defaultValue: cat })}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </ScrollView>
                  ) : null}
                </View>
              ) : null}

              {expenses.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyTitle}>{t('group.noExpenses')}</Text>
                  <Text style={styles.muted}>{t('group.noExpensesHint')}</Text>
                  <PressScale
                    accessibilityLabel={t('route.firstStopCta')}
                    onPress={() => router.push(`/group/${id}/add`)}
                    style={styles.primaryButton}
                  >
                    <Text style={styles.primaryButtonText}>{t('route.firstStopCta')}</Text>
                  </PressScale>
                </View>
              ) : filteredExpenses.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyTitle}>{t('route.noFilteredStops')}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('route.clearFilters')}
                    onPress={() => {
                      setPersonFilter('all');
                      setCategoryFilter('all');
                      setQuery('');
                    }}
                    style={styles.secondaryButton}
                  >
                    <Text style={styles.secondaryButtonText}>{t('route.clearFilters')}</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.routeList}>
                  {filteredExpenses.map((e, idx) => {
                    const payer = group.members.find((m) => m.id === e.payerId);
                    const payerName = payer?.name ?? '?';
                    const pinColor = payer?.color ?? theme.colors.accent;
                    return (
                      <RouteStopCard
                        key={e.id}
                        testID={`expense-${e.id}`}
                        pinColor={pinColor}
                        isFirst={idx === 0}
                        isLast={idx === filteredExpenses.length - 1}
                        accessibilityLabel={t('a11y.expenseItem', {
                          description: e.description,
                          amount: formatMinor(e.amountMinor, e.currency, locale),
                        })}
                        onPress={() => router.push(`/group/${id}/add?expenseId=${e.id}`)}
                      >
                        <View style={styles.stopTop}>
                          <View style={{ flex: 1, paddingRight: 10 }}>
                            <Text style={styles.stopDesc}>{e.description}</Text>
                            <Text style={styles.muted}>
                              {t('route.paidByShort', { name: payerName })} ·{' '}
                              {t(`categories.${e.category}`, { defaultValue: e.category })} ·{' '}
                              {t('route.peopleCount', { count: e.participantIds.length })}
                            </Text>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={styles.amountMono}>
                              {formatMinor(e.amountMinor, e.currency, locale)}
                            </Text>
                            <Text style={styles.dateMono}>{e.date}</Text>
                          </View>
                        </View>
                        <View style={styles.stopFooter}>
                          <View style={styles.stopFooterLeft}>
                            {e.photoUri ? (
                              <RouteBadge
                                label={t('expense.photoAdded')}
                                tone="pending"
                                showPrefix={false}
                              />
                            ) : null}
                          </View>
                          <View style={styles.stopActions}>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`${t('common.edit')} ${e.description}`}
                              onPress={() => router.push(`/group/${id}/add?expenseId=${e.id}`)}
                              style={styles.miniAction}
                            >
                              <Text style={styles.miniActionText}>{t('common.edit')}</Text>
                            </Pressable>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`${t('common.delete')} ${e.description}`}
                              onPress={() => setPendingDelete(e.id)}
                              style={[styles.miniAction, styles.miniActionDanger]}
                            >
                              <Text
                                style={[styles.miniActionText, { color: theme.colors.dangerText }]}
                              >
                                {t('common.delete')}
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      </RouteStopCard>
                    );
                  })}
                </View>
              )}
            </>
          }
        />

        <AppModal
          label={t('route.balanceInfoTitle')}
          visible={showInfo}
          onClose={() => setShowInfo(false)}
          maxWidth={440}
        >
          <Text style={styles.modalTitle}>{t('route.balanceInfoTitle')}</Text>
          <Text style={styles.muted}>{t('route.balanceInfoBody')}</Text>
          <PressScale
            accessibilityLabel={t('common.close')}
            onPress={() => setShowInfo(false)}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>{t('common.close')}</Text>
          </PressScale>
        </AppModal>

        <ConfirmModal
          visible={!!pendingDelete}
          title={t('expense.deleteTitle')}
          message={t('expense.deleteMessage')}
          confirmLabel={t('common.delete')}
          cancelLabel={t('common.cancel')}
          destructive
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            void confirmDeleteExpense();
          }}
        />
        <View testID="screen-content-end" style={{ height: 1 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, font } = theme;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    container: {
      padding: 20,
      paddingTop: 16,
      gap: 14,
      maxWidth: SHELL_MAX_WIDTH,
      width: '100%',
      alignSelf: 'center',
      paddingBottom: 40,
    },
    headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    backButton: {
      width: 44,
      height: 44,
      borderRadius: 4,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backIcon: {
      fontFamily: font.display,
      fontSize: 24,
      letterSpacing: -0.6,
      color: colors.ink,
      marginTop: -2,
    },
    title: { fontFamily: font.display, fontSize: 24, letterSpacing: -0.6, color: colors.ink },
    sub: { fontFamily: font.body, fontSize: 13, color: colors.muted },
    heroCard: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderWidth: 1,
      borderRadius: 4,
      padding: 18,
      gap: 14,
      overflow: 'hidden',
    },
    heroTopRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    segmentedTrack: {
      flex: 1,
      flexDirection: 'row',
      backgroundColor: colors.recess,
      borderRadius: 4,
      padding: 4,
      gap: 4,
    },
    segmentBtn: {
      flex: 1,
      minHeight: 38,
      borderRadius: 3,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 8,
    },
    segmentBtnActive: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
    },
    segmentText: { fontFamily: font.bodyMedium, fontSize: 13, color: colors.muted },
    segmentTextActive: { fontFamily: font.bodyBold, color: colors.ink },
    infoButton: {
      width: 38,
      height: 38,
      borderRadius: 4,
      backgroundColor: colors.recess,
      borderWidth: 1,
      borderColor: colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    infoIcon: {
      fontFamily: font.monoSemiBold,
      fontVariant: ['tabular-nums'],
      fontSize: 14,
      color: colors.ink,
    },
    heroBody: { gap: 6 },
    heroLabelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    heroAmount: { fontFamily: font.display, fontSize: 38, letterSpacing: -0.95 },
    inlineLink: { alignSelf: 'flex-start', paddingVertical: 4 },
    inlineLinkText: {
      fontFamily: font.monoSemiBold,
      fontVariant: ['tabular-nums'],
      fontSize: 12,
      color: colors.accent,
    },
    allBalancesList: { gap: 2 },
    balanceRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 10,
      gap: 10,
    },
    balanceRowBorder: { borderTopWidth: 1, borderTopColor: colors.line },
    balanceLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
    memberName: { fontFamily: font.bodySemiBold, fontSize: 15, color: colors.ink },
    balanceAmount: { fontFamily: font.monoSemiBold, fontSize: 15 },
    routeHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 4,
    },
    sectionLabel: {
      fontFamily: font.monoSemiBold,
      fontSize: 11,
      color: colors.muted,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    metaMono: {
      fontFamily: font.mono,
      fontVariant: ['tabular-nums'],
      fontSize: 12,
      color: colors.muted,
    },
    filterGroup: { gap: 8 },
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    searchInput: {
      flex: 1,
      minHeight: 44,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 4,
      paddingHorizontal: 14,
      fontFamily: font.body,
      fontSize: 15,
      color: colors.ink,
      backgroundColor: colors.surface,
    },
    searchClear: {
      width: 44,
      height: 44,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
    },
    filterRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
    filterPill: {
      minHeight: 40,
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 3,
      borderWidth: 1,
      borderColor: colors.line,
      backgroundColor: colors.surface,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    filterPillActive: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    filterPillText: { fontFamily: font.bodySemiBold, fontSize: 13, color: colors.ink },
    filterPillTextActive: { color: colors.onAccent },
    routeList: { gap: 0 },
    stopTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    stopDesc: {
      fontFamily: font.display,
      fontSize: 18,
      letterSpacing: -0.45,
      color: colors.ink,
      marginBottom: 4,
    },
    amountMono: {
      fontFamily: font.monoSemiBold,
      fontVariant: ['tabular-nums'],
      fontSize: 16,
      color: colors.ink,
    },
    dateMono: {
      fontFamily: font.mono,
      fontVariant: ['tabular-nums'],
      fontSize: 11,
      color: colors.muted,
      marginTop: 4,
    },
    stopFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 10,
      gap: 8,
      flexWrap: 'wrap',
    },
    stopFooterLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    stopActions: { flexDirection: 'row', gap: 8 },
    miniAction: {
      minHeight: 34,
      paddingHorizontal: 12,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    miniActionDanger: { borderColor: colors.danger },
    miniActionText: { fontFamily: font.bodySemiBold, fontSize: 12, color: colors.ink },
    emptyCard: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderWidth: 1,
      borderRadius: 4,
      padding: 22,
      gap: 10,
      alignItems: 'flex-start',
    },
    emptyTitle: { fontFamily: font.display, fontSize: 18, letterSpacing: -0.45, color: colors.ink },
    muted: { fontFamily: font.body, fontSize: 14, color: colors.muted },
    primaryButton: {
      minHeight: 48,
      paddingVertical: 12,
      paddingHorizontal: 18,
      backgroundColor: colors.accent,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 4,
    },
    primaryButtonText: { fontFamily: font.bodyBold, fontSize: 14, color: colors.onAccent },
    secondaryButton: {
      minHeight: 46,
      paddingVertical: 10,
      paddingHorizontal: 16,
      backgroundColor: colors.surface,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryButtonText: { fontFamily: font.bodySemiBold, fontSize: 14, color: colors.ink },
    modalTitle: { fontFamily: font.display, fontSize: 20, letterSpacing: -0.5, color: colors.ink },
  });
}
