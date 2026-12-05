import React, { useEffect, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../src/theme/ThemeContext';
import { useAppStore } from '../../../src/store/appStore';
import { computeBalances } from '../../../src/domain/balances';
import { formatMinor } from '../../../src/domain/currencies';

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { theme } = useTheme();
  const { groups, expensesByGroup, settlementsByGroup, ratesByGroup, loadGroup } = useAppStore();
  const router = useRouter();
  const group = groups.find((g) => g.id === id);
  const expenses = useMemo(() => expensesByGroup[id ?? ''] ?? [], [expensesByGroup, id]);
  const settlements = useMemo(() => settlementsByGroup[id ?? ''] ?? [], [settlementsByGroup, id]);
  const rates = useMemo(() => ratesByGroup[id ?? ''] ?? {}, [ratesByGroup, id]);

  useEffect(() => { if (id) void loadGroup(id); }, [id, loadGroup]);

  const balances = useMemo(() => {
    if (!group) return null;
    return computeBalances(group, expenses, settlements, rates);
  }, [group, expenses, settlements, rates]);

  const styles = useMemo(() => makeStyles(theme), [theme]);
  if (!group) return <View style={styles.safe}><Text style={styles.muted}>{t('errors.notFound')}</Text></View>;

  const total = balances?.totalBaseMinor ?? 0;
  const locale = i18n.language;

  return (
    <ScrollView style={styles.safe} contentContainerStyle={styles.container}>
      <Text style={styles.title}>{group.name}</Text>
      <Text style={styles.sub}>{group.members.length} {t('common.members').toLowerCase()} · {group.baseCurrency}</Text>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('group.total')}</Text>
        <Text style={styles.total}>{formatMinor(total, group.baseCurrency, locale)}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('group.balances')}</Text>
        {balances?.balances.map((b) => {
          const member = group.members.find((m) => m.id === b.memberId);
          const name = member?.name ?? b.memberId;
          const net = b.netMinor;
          const tone = net > 0 ? theme.colors.receiveText : net < 0 ? theme.colors.oweText : theme.colors.inkSecondary;
          const label = net > 0 ? t('group.receives') : net < 0 ? t('group.owes') : t('group.settled');
          return (
            <View key={b.memberId} style={styles.balanceRow} accessibilityLabel={`${name} ${label} ${formatMinor(Math.abs(net), group.baseCurrency, locale)}`}>
              <View style={{ flex: 1 }}>
                <Text style={styles.memberName}>{name}</Text>
                <Text style={[styles.status, { color: tone }]}>{label}</Text>
              </View>
              <Text style={[styles.amount, { color: tone }]}>{formatMinor(net, group.baseCurrency, locale)}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionLabel}>{t('group.recentExpenses')}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t('group.addExpense')} onPress={() => router.push(`/group/${id}/add`)}>
            <Text style={styles.link}>{t('group.addExpense').toUpperCase()}</Text>
          </Pressable>
        </View>
        {expenses.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{t('group.noExpenses')}</Text>
            <Text style={styles.muted}>{t('group.noExpensesHint')}</Text>
          </View>
        ) : (
          [...expenses].reverse().slice(0, 20).map((e) => {
            const payer = group.members.find((m) => m.id === e.payerId)?.name ?? '?';
            return (
              <View key={e.id} style={styles.expenseRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.expenseDesc}>{e.description}</Text>
                  <Text style={styles.muted}>{payer} · {e.date} · {t(`categories.${e.category}`, { defaultValue: e.category })}</Text>
                </View>
                <Text style={styles.amount}>{formatMinor(e.amountMinor, e.currency, locale)}</Text>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, font } = theme;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.paper },
    container: { padding: 20, gap: 16, maxWidth: 640, width: '100%', alignSelf: 'center', paddingBottom: 40 },
    title: { fontFamily: font.display, fontSize: 36, color: colors.ink },
    sub: { fontFamily: font.body, fontSize: 14, color: colors.inkSecondary, marginTop: -8 },
    card: { backgroundColor: colors.ticket, borderColor: colors.border, borderWidth: 1, borderRadius: 8, padding: 16, gap: 10 },
    sectionLabel: { fontFamily: font.mono, fontSize: 12, color: colors.inkSecondary, textTransform: 'uppercase', letterSpacing: 1 },
    total: { fontFamily: font.mono, fontSize: 28, color: colors.ink },
    balanceRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.hairline },
    memberName: { fontFamily: font.body, fontSize: 16, color: colors.ink },
    status: { fontFamily: font.mono, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 2 },
    amount: { fontFamily: font.mono, fontSize: 16, color: colors.ink },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    link: { fontFamily: font.mono, fontSize: 11, color: colors.ink, letterSpacing: 0.5 },
    empty: { paddingVertical: 12, gap: 4 },
    emptyTitle: { fontFamily: font.body, fontSize: 16, color: colors.ink, fontWeight: '600' },
    muted: { fontFamily: font.body, fontSize: 14, color: colors.inkSecondary },
    expenseRow: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.hairline, gap: 12 },
    expenseDesc: { fontFamily: font.body, fontSize: 16, color: colors.ink },
  });
}
