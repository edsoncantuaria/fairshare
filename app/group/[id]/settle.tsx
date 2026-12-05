import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Modal } from 'react-native';
import { useGlobalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../src/theme/ThemeContext';
import { useAppStore } from '../../../src/store/appStore';
import { computeBalances } from '../../../src/domain/balances';
import { computeSettlements } from '../../../src/domain/settle';
import { formatMinor } from '../../../src/domain/currencies';
import { createId, nowIso, todayDate } from '../../../src/domain/id';
import { Ticket } from '../../../src/components/Ticket';

export default function SettleScreen() {
  const { id } = useGlobalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { theme } = useTheme();
  const {
    groups,
    expensesByGroup,
    settlementsByGroup,
    ratesByGroup,
    loadGroup,
    saveSettlement,
    deleteSettlement,
  } = useAppStore();
  const group = groups.find((g) => g.id === id);
  const expenses = useMemo(() => expensesByGroup[id ?? ''] ?? [], [expensesByGroup, id]);
  const settlements = useMemo(() => settlementsByGroup[id ?? ''] ?? [], [settlementsByGroup, id]);
  const rates = useMemo(() => ratesByGroup[id ?? ''] ?? {}, [ratesByGroup, id]);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    if (id) void loadGroup(id);
  }, [id, loadGroup]);
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const locale = i18n.language;

  const balances = useMemo(
    () => (group ? computeBalances(group, expenses, settlements, rates) : null),
    [group, expenses, settlements, rates],
  );
  const suggestions = useMemo(() => {
    if (!balances) return [];
    return computeSettlements(
      balances.balances.map((b) => ({ memberId: b.memberId, netMinor: b.netMinor })),
    );
  }, [balances]);

  if (!group)
    return (
      <View style={styles.safe}>
        <Text style={styles.muted}>{t('errors.notFound')}</Text>
      </View>
    );
  const nameOf = (mid: string) => group.members.find((m) => m.id === mid)?.name ?? mid;

  const markPaid = async (from: string, to: string, amountMinor: number) => {
    await saveSettlement({
      id: createId(),
      groupId: group.id,
      fromMemberId: from,
      toMemberId: to,
      amountMinor,
      currency: group.baseCurrency,
      date: todayDate(),
      createdAt: nowIso(),
    });
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.safe}
      contentContainerStyle={[styles.container, { paddingTop: 32 }]}
    >
      <Text style={styles.title} testID="screen-content-start">
        {t('settle.title')}
      </Text>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>{t('settle.suggested')}</Text>
      </View>
      {suggestions.length === 0 ? (
        <Ticket>
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{t('settle.noTransfers')}</Text>
            <Text style={styles.muted}>{t('settle.noTransfersHint')}</Text>
          </View>
        </Ticket>
      ) : (
        suggestions.map((tr, i) => (
          <Ticket
            key={`${tr.fromMemberId}-${tr.toMemberId}-${i}`}
            testID={`suggested-transfer-${i}`}
          >
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.body}>
                  {nameOf(tr.fromMemberId)} <Text style={styles.muted}>{t('settle.to')}</Text>{' '}
                  {nameOf(tr.toMemberId)}
                </Text>
                <Text style={styles.amount}>
                  {formatMinor(tr.amountMinor, group.baseCurrency, locale)}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('settle.markPaid')} ${nameOf(tr.fromMemberId)} ${nameOf(tr.toMemberId)}`}
                onPress={() => {
                  void markPaid(tr.fromMemberId, tr.toMemberId, tr.amountMinor);
                }}
                style={styles.primarySmall}
              >
                <Text style={styles.primarySmallText}>{t('settle.markPaid').toUpperCase()}</Text>
              </Pressable>
            </View>
          </Ticket>
        ))
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>{t('settle.recorded')}</Text>
      </View>
      {settlements.length === 0 ? (
        <Text style={styles.muted}>{t('settle.noRecorded')}</Text>
      ) : (
        settlements.map((s) => (
          <Ticket key={s.id} testID={`recorded-payment-${s.id}`}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.body}>
                  {nameOf(s.fromMemberId)} <Text style={styles.muted}>{t('settle.to')}</Text>{' '}
                  {nameOf(s.toMemberId)}
                </Text>
                <Text style={styles.muted}>
                  {formatMinor(s.amountMinor, s.currency, locale)} · {s.date}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('common.delete')} ${nameOf(s.fromMemberId)} ${nameOf(s.toMemberId)}`}
                onPress={() => setConfirmDelete(s.id)}
                style={styles.dangerSmall}
              >
                <Text style={styles.dangerSmallText}>{t('common.delete').toUpperCase()}</Text>
              </Pressable>
            </View>
          </Ticket>
        ))
      )}

      <Modal
        visible={!!confirmDelete}
        transparent
        animationType="none"
        onRequestClose={() => setConfirmDelete(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('settle.deleteTitle')}</Text>
            <Text style={styles.body}>{t('settle.deleteMessage')}</Text>
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.cancel')}
                onPress={() => setConfirmDelete(null)}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>{t('common.cancel').toUpperCase()}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.delete')}
                onPress={() => {
                  if (confirmDelete && id) {
                    void deleteSettlement(confirmDelete, id);
                  }
                  setConfirmDelete(null);
                }}
                style={styles.dangerButton}
              >
                <Text style={styles.dangerButtonText}>{t('common.delete').toUpperCase()}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
      gap: 16,
      maxWidth: 560,
      width: '100%',
      alignSelf: 'center',
      paddingBottom: 40,
    },
    title: { fontFamily: font.display, fontSize: 32, color: colors.ink },
    card: {
      backgroundColor: colors.ticket,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 8,
      padding: 16,
      gap: 10,
    },
    sectionLabel: {
      fontFamily: font.mono,
      fontSize: 12,
      color: colors.inkSecondary,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    sectionHeader: { marginTop: 6 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 4 },
    body: { fontFamily: font.body, fontSize: 16, color: colors.ink },
    muted: { fontFamily: font.body, fontSize: 14, color: colors.inkSecondary },
    amount: { fontFamily: font.mono, fontSize: 16, color: colors.ink, marginTop: 2 },
    empty: { paddingVertical: 12, gap: 4 },
    emptyTitle: { fontFamily: font.body, fontSize: 16, color: colors.ink, fontWeight: '600' },
    primarySmall: {
      minHeight: 44,
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: colors.primary,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primarySmallText: {
      fontFamily: font.mono,
      fontSize: 11,
      color: colors.onPrimary,
      letterSpacing: 0.5,
    },
    dangerSmall: {
      minHeight: 44,
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: 'transparent',
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.danger,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dangerSmallText: {
      fontFamily: font.mono,
      fontSize: 11,
      color: colors.dangerText,
      letterSpacing: 0.5,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.35)',
      justifyContent: 'center',
      padding: 20,
    },
    modalCard: {
      backgroundColor: colors.ticket,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      gap: 10,
      maxWidth: 560,
      width: '100%',
      alignSelf: 'center',
    },
    modalTitle: { fontFamily: font.display, fontSize: 28, color: colors.ink },
    modalActions: {
      flexDirection: 'row',
      gap: 8,
      justifyContent: 'flex-end',
      marginTop: 8,
      flexWrap: 'wrap',
    },
    secondaryButton: {
      minHeight: 48,
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: 'transparent',
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryButtonText: {
      fontFamily: font.mono,
      fontSize: 13,
      color: colors.ink,
      letterSpacing: 1,
    },
    dangerButton: {
      minHeight: 48,
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: colors.danger,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dangerButtonText: {
      fontFamily: font.mono,
      fontSize: 13,
      color: colors.onDanger,
      letterSpacing: 1,
    },
  });
}
