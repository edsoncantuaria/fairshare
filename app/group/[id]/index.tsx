import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useGlobalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../src/theme/ThemeContext';
import { useAppStore } from '../../../src/store/appStore';
import { computeBalances } from '../../../src/domain/balances';
import { formatMinor } from '../../../src/domain/currencies';
import { Ticket } from '../../../src/components/Ticket';
import { Stamp } from '../../../src/components/Stamp';
import { AvatarTag } from '../../../src/components/AvatarTag';
import { ConfirmModal } from '../../../src/components/ConfirmModal';

export default function GroupScreen() {
  const { id } = useGlobalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { theme } = useTheme();
  const { groups, expensesByGroup, settlementsByGroup, ratesByGroup, loadGroup, deleteExpense } =
    useAppStore();
  const router = useRouter();
  const group = groups.find((g) => g.id === id);
  const expenses = useMemo(() => expensesByGroup[id ?? ''] ?? [], [expensesByGroup, id]);
  const settlements = useMemo(() => settlementsByGroup[id ?? ''] ?? [], [settlementsByGroup, id]);
  const rates = useMemo(() => ratesByGroup[id ?? ''] ?? {}, [ratesByGroup, id]);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  useEffect(() => {
    if (id) void loadGroup(id);
  }, [id, loadGroup]);

  const balances = useMemo(() => {
    if (!group) return null;
    return computeBalances(group, expenses, settlements, rates);
  }, [group, expenses, settlements, rates]);

  const styles = useMemo(() => makeStyles(theme), [theme]);
  if (!group)
    return (
      <View style={styles.safe}>
        <Text style={styles.muted}>{t('errors.notFound')}</Text>
      </View>
    );

  const total = balances?.totalBaseMinor ?? 0;
  const locale = i18n.language;

  const confirmDeleteExpense = async () => {
    if (!pendingDelete || !id) return;
    await deleteExpense(pendingDelete, id);
    setPendingDelete(null);
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.safe}
      contentContainerStyle={[styles.container, { paddingTop: 32 }]}
    >
      <Text style={styles.title} testID="screen-content-start">
        {group.name}
      </Text>
      <Text style={styles.sub}>
        {group.members.length} {t('common.members').toLowerCase()} · {group.baseCurrency}
      </Text>

      <Ticket>
        <Text style={styles.sectionLabel}>{t('group.total')}</Text>
        <Text style={styles.heroAmount} accessibilityRole="text">
          {formatMinor(total, group.baseCurrency, locale)}
        </Text>
        <View style={styles.totalMeta}>
          <Text style={styles.metaMono}>
            {t('group.expenseCount', { count: expenses.length })} · {group.baseCurrency}
          </Text>
        </View>
      </Ticket>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>{t('group.balances')}</Text>
      </View>

      {balances?.balances.map((b) => {
        const member = group.members.find((m) => m.id === b.memberId);
        const name = member?.name ?? b.memberId;
        const net = b.netMinor;
        const tone = net > 0 ? 'receive' : net < 0 ? 'owe' : 'settled';
        const stampLabel =
          net > 0 ? t('group.receives') : net < 0 ? t('group.owes') : t('group.settled');
        const amountColor =
          net > 0
            ? theme.colors.receiveText
            : net < 0
              ? theme.colors.oweText
              : theme.colors.inkSecondary;
        return (
          <View
            key={b.memberId}
            style={styles.balanceCard}
            accessibilityLabel={`${name} ${stampLabel} ${formatMinor(Math.abs(net), group.baseCurrency, locale)}`}
          >
            <View style={styles.balanceLeft}>
              <AvatarTag name={name} color={member?.color ?? theme.colors.border} size={34} />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={styles.memberName}>{name}</Text>
                <Stamp
                  label={stampLabel}
                  tone={tone as 'receive' | 'owe' | 'settled'}
                  rotate={tone === 'settled'}
                />
              </View>
            </View>
            <Text style={[styles.balanceAmount, { color: amountColor }]}>
              {formatMinor(net, group.baseCurrency, locale)}
            </Text>
          </View>
        );
      })}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>{t('group.recentExpenses')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('group.addExpense')}
          onPress={() => router.push(`/group/${id}/add`)}
        >
          <Text style={styles.linkAction}>{t('group.addExpense').toUpperCase()}</Text>
        </Pressable>
      </View>

      {expenses.length === 0 ? (
        <Ticket>
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{t('group.noExpenses')}</Text>
            <Text style={styles.muted}>{t('group.noExpensesHint')}</Text>
          </View>
        </Ticket>
      ) : (
        [...expenses]
          .reverse()
          .slice(0, 30)
          .map((e) => {
            const payer = group.members.find((m) => m.id === e.payerId);
            return (
              <Ticket
                key={e.id}
                testID={`expense-${e.id}`}
                stub={
                  <View>
                    <View style={styles.stubRow}>
                      <Text style={styles.stubLabel}>{t('expense.splitMode').toUpperCase()}</Text>
                      <Text style={styles.stubValue}>{t(`expense.${e.splitMode}`)}</Text>
                    </View>
                    <View style={styles.stubRow}>
                      <Text style={styles.stubLabel}>
                        {t('expense.participants').toUpperCase()}
                      </Text>
                      <Text style={styles.stubValue}>{e.participantIds.length}</Text>
                    </View>
                    <View style={styles.stubActions}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${t('common.edit')} ${e.description}`}
                        onPress={() => router.push(`/group/${id}/add?expenseId=${e.id}`)}
                        style={styles.smallAction}
                      >
                        <Text style={styles.smallActionText}>{t('common.edit').toUpperCase()}</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${t('common.delete')} ${e.description}`}
                        onPress={() => setPendingDelete(e.id)}
                        style={[styles.smallAction, styles.smallActionDanger]}
                      >
                        <Text style={[styles.smallActionText, { color: theme.colors.dangerText }]}>
                          {t('common.delete').toUpperCase()}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                }
              >
                <View style={styles.expenseTop}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={styles.expenseDesc}>{e.description}</Text>
                    <Text style={styles.muted}>
                      {payer?.name ?? '?'} ·{' '}
                      {t(`categories.${e.category}`, { defaultValue: e.category })}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.amountMono}>
                      {formatMinor(e.amountMinor, e.currency, locale)}
                    </Text>
                    <Text style={styles.dateMono}>{e.date}</Text>
                  </View>
                </View>
                <View style={styles.expenseMetaRow}>
                  <AvatarTag
                    name={payer?.name ?? '?'}
                    color={payer?.color ?? theme.colors.border}
                    size={24}
                    showName
                  />
                  {e.photoUri ? (
                    <Text style={styles.photoBadge}>{t('expense.photoAdded').toUpperCase()}</Text>
                  ) : null}
                </View>
              </Ticket>
            );
          })
      )}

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
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, font } = theme;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.paper },
    container: {
      padding: 20,
      gap: 14,
      maxWidth: 560,
      width: '100%',
      alignSelf: 'center',
      paddingBottom: 40,
    },
    title: { fontFamily: font.display, fontSize: 38, color: colors.ink, marginTop: 4 },
    sub: { fontFamily: font.body, fontSize: 14, color: colors.inkSecondary, marginTop: -6 },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 6,
    },
    sectionLabel: {
      fontFamily: font.mono,
      fontSize: 12,
      color: colors.inkSecondary,
      textTransform: 'uppercase',
      letterSpacing: 1.2,
    },
    heroAmount: { fontFamily: font.display, fontSize: 42, color: colors.ink, marginTop: 6 },
    totalMeta: { marginTop: 8 },
    metaMono: {
      fontFamily: font.mono,
      fontSize: 12,
      color: colors.inkSecondary,
      letterSpacing: 0.5,
    },
    balanceCard: {
      backgroundColor: colors.ticket,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 8,
      padding: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    balanceLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    memberName: { fontFamily: font.body, fontSize: 17, color: colors.ink, marginBottom: 4 },
    balanceAmount: { fontFamily: font.mono, fontSize: 17 },
    linkAction: { fontFamily: font.mono, fontSize: 11, color: colors.ink, letterSpacing: 0.5 },
    empty: { paddingVertical: 8, gap: 4 },
    emptyTitle: { fontFamily: font.body, fontSize: 16, color: colors.ink, fontWeight: '600' },
    muted: { fontFamily: font.body, fontSize: 14, color: colors.inkSecondary, marginTop: 2 },
    expenseTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    expenseDesc: { fontFamily: font.display, fontSize: 24, color: colors.ink, marginBottom: 4 },
    amountMono: { fontFamily: font.mono, fontSize: 18, color: colors.ink },
    dateMono: { fontFamily: font.mono, fontSize: 12, color: colors.inkSecondary, marginTop: 4 },
    expenseMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 12,
      gap: 10,
      flexWrap: 'wrap',
    },
    photoBadge: {
      fontFamily: font.mono,
      fontSize: 10,
      color: colors.amberText,
      letterSpacing: 0.8,
    },
    stubRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 4,
    },
    stubLabel: {
      fontFamily: font.mono,
      fontSize: 11,
      color: colors.inkSecondary,
      letterSpacing: 0.8,
    },
    stubValue: { fontFamily: font.mono, fontSize: 13, color: colors.ink },
    stubActions: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 12,
      justifyContent: 'flex-end',
      flexWrap: 'wrap',
    },
    smallAction: {
      minHeight: 44,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'transparent',
    },
    smallActionDanger: { borderColor: colors.danger },
    smallActionText: { fontFamily: font.mono, fontSize: 11, color: colors.ink, letterSpacing: 0.5 },
  });
}
