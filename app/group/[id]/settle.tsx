import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGlobalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../src/theme/ThemeContext';
import { useAppStore } from '../../../src/store/appStore';
import { computeBalances } from '../../../src/domain/balances';
import { computeSettlements } from '../../../src/domain/settle';
import { formatMinor, parseAmountToMinor, getCurrency } from '../../../src/domain/currencies';
import { createId, nowIso, todayDate } from '../../../src/domain/id';
import { formatPixOrPhone } from '../../../src/domain/masks';
import { AvatarTag } from '../../../src/components/AvatarTag';
import { RouteBadge } from '../../../src/components/RouteBadge';
import { AppModal } from '../../../src/components/AppModal';
import { Columns } from '../../../src/components/Columns';
import { ConfirmModal } from '../../../src/components/ConfirmModal';
import { PressScale } from '../../../src/components/PressScale';
import { ReceiptModal } from '../../../src/components/ReceiptModal';
import { SettledStamp } from '../../../src/components/SettledStamp';
import { useToast } from '../../../src/components/ToastContext';
import { SHELL_MAX_WIDTH } from '../../../src/hooks/useWideLayout';
import type { Transfer } from '../../../src/domain/types';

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
    updateGroup,
  } = useAppStore();
  const group = groups.find((g) => g.id === id);
  const expenses = useMemo(() => expensesByGroup[id ?? ''] ?? [], [expensesByGroup, id]);
  const settlements = useMemo(() => settlementsByGroup[id ?? ''] ?? [], [settlementsByGroup, id]);
  const rates = useMemo(() => ratesByGroup[id ?? ''] ?? {}, [ratesByGroup, id]);

  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [receiptFor, setReceiptFor] = useState<Transfer | null>(null);
  const showToast = useToast();
  const [pixDrafts, setPixDrafts] = useState<Record<string, string>>({});
  const [payingTransfer, setPayingTransfer] = useState<Transfer | null>(null);
  const [payAmountText, setPayAmountText] = useState('');
  const [payError, setPayError] = useState('');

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

  if (!group) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.container}>
          <Text style={styles.muted}>{t('errors.notFound')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const memberOf = (mid: string) => group.members.find((m) => m.id === mid);
  const nameOf = (mid: string) => memberOf(mid)?.name ?? mid;

  const myEntry = balances?.balances[0];
  const myNet = myEntry?.netMinor ?? 0;
  const myTone = myNet > 0 ? 'receive' : myNet < 0 ? 'owe' : 'settled';
  const myBadgeLabel =
    myNet > 0 ? t('group.receives') : myNet < 0 ? t('group.owes') : t('group.settled');
  const myAmountColor =
    myNet > 0 ? theme.colors.receiveText : myNet < 0 ? theme.colors.oweText : theme.colors.ink;

  const openPaymentSheet = (tr: Transfer) => {
    const cur = getCurrency(group.baseCurrency);
    const divisor = Math.pow(10, cur.decimals);
    const whole = Math.floor(tr.amountMinor / divisor);
    const frac = String(tr.amountMinor % divisor).padStart(cur.decimals, '0');
    setPayAmountText(cur.decimals === 0 ? String(whole) : `${whole}.${frac}`);
    setPayError('');
    setPayingTransfer(tr);
  };

  const confirmPayment = async () => {
    if (!payingTransfer) return;
    const minor = parseAmountToMinor(payAmountText, group.baseCurrency);
    if (!minor || minor <= 0) {
      setPayError(t('expense.amountRequired'));
      return;
    }
    const isPartial = minor < payingTransfer.amountMinor;
    await saveSettlement({
      id: createId(),
      groupId: group.id,
      fromMemberId: payingTransfer.fromMemberId,
      toMemberId: payingTransfer.toMemberId,
      amountMinor: minor,
      currency: group.baseCurrency,
      date: todayDate(),
      note: isPartial ? t('settle.partialTag') : undefined,
      createdAt: nowIso(),
    });
    setPayingTransfer(null);
    setPayError('');
    showToast(t('toast.paymentRecorded'));
  };

  const saveMemberPixKey = async (memberId: string) => {
    const key = formatPixOrPhone(pixDrafts[memberId] ?? '').trim();
    if (!key) return;
    await updateGroup({
      ...group,
      members: group.members.map((m) => (m.id === memberId ? { ...m, pixKey: key } : m)),
    });
    setPixDrafts((prev) => ({ ...prev, [memberId]: '' }));
    showToast(t('toast.pixSaved'));
  };

  const parsedPayMinor = payingTransfer
    ? parseAmountToMinor(payAmountText, group.baseCurrency)
    : null;
  const isPartialDraft =
    payingTransfer &&
    parsedPayMinor !== null &&
    parsedPayMinor > 0 &&
    parsedPayMinor < payingTransfer.amountMinor;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={styles.safe}
        contentContainerStyle={styles.container}
      >
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>
              {t('settle.eyebrow')} · {group.name}
            </Text>
            <Text style={styles.title} testID="screen-content-start">
              {t('settle.headline')}
            </Text>
          </View>
          <RouteBadge
            label={
              suggestions.length === 0
                ? t('settle.allSettled')
                : t('settle.countBadge', { count: suggestions.length })
            }
            tone={suggestions.length === 0 ? 'settled' : 'pending'}
            showPrefix={suggestions.length === 0}
          />
        </View>

        <Columns
          left={
            <View style={styles.heroCard}>
              <View style={styles.heroTop}>
                <Text style={styles.sectionLabel}>{t('settle.myCurrentBalance')}</Text>
                <RouteBadge label={myBadgeLabel} tone={myTone} />
              </View>
              <Text style={[styles.heroAmount, { color: myAmountColor }]}>
                {formatMinor(Math.abs(myNet), group.baseCurrency, locale)}
              </Text>
              <Text style={styles.muted}>
                {suggestions.length === 0
                  ? t('settle.noTransfersHint')
                  : t('settle.minTransfersHint', { count: suggestions.length })}
              </Text>
            </View>
          }
          right={
            <>
              <Text style={styles.sectionLabel}>{t('settle.suggested')}</Text>
              {suggestions.length === 0 ? (
                <View style={styles.settledCard}>
                  <SettledStamp label={t('settle.stamp')} />
                  <Text style={styles.emptyTitle}>{t('settle.noTransfers')}</Text>
                  <Text style={styles.muted}>{t('settle.noTransfersHint')}</Text>
                </View>
              ) : (
                suggestions.map((tr, i) => {
                  const fromMember = memberOf(tr.fromMemberId);
                  const toMember = memberOf(tr.toMemberId);
                  const formattedAmt = formatMinor(tr.amountMinor, group.baseCurrency, locale);
                  const rowKey = `${tr.fromMemberId}-${tr.toMemberId}-${i}`;
                  const showPix = group.baseCurrency === 'BRL';

                  return (
                    <View
                      key={rowKey}
                      testID={`suggested-transfer-${i}`}
                      style={styles.transferCard}
                    >
                      <View style={styles.transferTop}>
                        <AvatarTag
                          name={fromMember?.name ?? '?'}
                          color={fromMember?.color ?? theme.colors.accent}
                          size={34}
                        />
                        <View style={{ flex: 1, gap: 4 }}>
                          <Text style={styles.transferNames}>
                            {nameOf(tr.fromMemberId)} → {nameOf(tr.toMemberId)}
                          </Text>
                          <RouteBadge
                            label={t('settle.remainingBadge', { amount: formattedAmt })}
                            tone="pending"
                            showPrefix={false}
                          />
                        </View>
                        <Text style={styles.amountMono}>{formattedAmt}</Text>
                      </View>

                      {showPix ? (
                        toMember?.pixKey ? (
                          <View style={styles.pixBox}>
                            <Text style={styles.pixText} numberOfLines={1}>
                              Pix: {toMember.pixKey}
                            </Text>
                          </View>
                        ) : (
                          <View style={styles.pixAddRow}>
                            <TextInput
                              accessibilityLabel={`${t('members.pixKey')} ${nameOf(tr.toMemberId)}`}
                              style={styles.pixInput}
                              value={pixDrafts[tr.toMemberId] ?? ''}
                              onChangeText={(v) =>
                                setPixDrafts((prev) => ({ ...prev, [tr.toMemberId]: v }))
                              }
                              onBlur={() =>
                                setPixDrafts((prev) => ({
                                  ...prev,
                                  [tr.toMemberId]: formatPixOrPhone(prev[tr.toMemberId] ?? ''),
                                }))
                              }
                              placeholder={t('settle.pixKeyPlaceholder')}
                              placeholderTextColor={theme.colors.muted}
                            />
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`${t('settle.savePixKey')} ${nameOf(tr.toMemberId)}`}
                              onPress={() => {
                                void saveMemberPixKey(tr.toMemberId);
                              }}
                              style={styles.pixSaveBtn}
                            >
                              <Text style={styles.pixSaveBtnText}>{t('settle.savePixKey')}</Text>
                            </Pressable>
                          </View>
                        )
                      ) : null}

                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${t('settle.verifyShare')} ${nameOf(tr.fromMemberId)} ${nameOf(tr.toMemberId)}`}
                        onPress={() => setReceiptFor(tr)}
                        style={styles.secondaryButton}
                      >
                        <Text style={styles.secondaryButtonText}>{t('settle.verifyShare')}</Text>
                      </Pressable>
                      <PressScale
                        accessibilityRole="button"
                        accessibilityLabel={`${t('settle.markPaid')} ${nameOf(tr.fromMemberId)} ${nameOf(tr.toMemberId)}`}
                        onPress={() => openPaymentSheet(tr)}
                        style={styles.primaryButton}
                      >
                        <Text style={styles.primaryButtonText}>{t('settle.markPaid')}</Text>
                      </PressScale>
                    </View>
                  );
                })
              )}

              <Text style={[styles.sectionLabel, { marginTop: 6 }]}>{t('settle.recorded')}</Text>
              {settlements.length === 0 ? (
                <Text style={styles.muted}>{t('settle.noRecorded')}</Text>
              ) : (
                settlements.map((s) => {
                  const fromMember = memberOf(s.fromMemberId);
                  return (
                    <View
                      key={s.id}
                      testID={`recorded-payment-${s.id}`}
                      style={styles.recordedCard}
                    >
                      <View style={styles.recordedRow}>
                        <AvatarTag
                          name={fromMember?.name ?? '?'}
                          color={fromMember?.color ?? theme.colors.accent}
                          size={32}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.transferNames}>
                            {nameOf(s.fromMemberId)} → {nameOf(s.toMemberId)}
                          </Text>
                          <Text style={styles.muted}>
                            {s.date}
                            {s.note ? ` · ${s.note}` : ''}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end', gap: 4 }}>
                          <Text style={styles.amountMono}>
                            {formatMinor(s.amountMinor, s.currency, locale)}
                          </Text>
                          <SettledStamp label={t('settle.stamp')} />
                        </View>
                      </View>
                      <View style={styles.recordedFooter}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${t('common.delete')} ${nameOf(s.fromMemberId)} ${nameOf(s.toMemberId)}`}
                          onPress={() => setConfirmDelete(s.id)}
                          style={styles.dangerSmall}
                        >
                          <Text style={styles.dangerSmallText}>{t('common.delete')}</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })
              )}
            </>
          }
        />

        <AppModal
          label={t('settle.registerPaymentTitle')}
          visible={!!payingTransfer}
          onClose={() => setPayingTransfer(null)}
          maxWidth={460}
        >
          <Text style={styles.modalTitle}>{t('settle.registerPaymentTitle')}</Text>
          {payingTransfer ? (
            <Text style={styles.transferNames}>
              {nameOf(payingTransfer.fromMemberId)} → {nameOf(payingTransfer.toMemberId)}
            </Text>
          ) : null}
          <Text style={styles.sectionLabel}>{t('settle.paymentAmountLabel')}</Text>
          <TextInput
            accessibilityLabel={t('settle.paymentAmountLabel')}
            style={styles.input}
            value={payAmountText}
            onChangeText={setPayAmountText}
            keyboardType="decimal-pad"
            placeholderTextColor={theme.colors.muted}
          />
          {isPartialDraft ? (
            <Text style={styles.partialNotice}>{t('settle.partialHint')}</Text>
          ) : null}
          {payError ? <Text style={styles.errorText}>{payError}</Text> : null}
          <View style={styles.modalActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.cancel')}
              onPress={() => setPayingTransfer(null)}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>{t('common.cancel')}</Text>
            </Pressable>
            <PressScale
              accessibilityRole="button"
              accessibilityLabel={t('settle.confirmPayment')}
              onPress={() => {
                void confirmPayment();
              }}
              style={styles.primarySmall}
            >
              <Text style={styles.primarySmallText}>{t('settle.confirmPayment')}</Text>
            </PressScale>
          </View>
        </AppModal>

        {receiptFor ? (
          <ReceiptModal group={group} transfer={receiptFor} onClose={() => setReceiptFor(null)} />
        ) : null}

        <ConfirmModal
          visible={!!confirmDelete}
          title={t('settle.deleteTitle')}
          message={t('settle.deleteMessage')}
          confirmLabel={t('common.delete')}
          cancelLabel={t('common.cancel')}
          destructive
          onCancel={() => setConfirmDelete(null)}
          onConfirm={() => {
            if (confirmDelete && id) {
              void deleteSettlement(confirmDelete, id);
            }
            setConfirmDelete(null);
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
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    eyebrow: {
      fontFamily: font.monoSemiBold,
      fontSize: 11,
      color: colors.muted,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    title: { fontFamily: font.display, fontSize: 26, letterSpacing: -0.65, color: colors.ink },
    heroCard: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderWidth: 1,
      borderRadius: 4,
      padding: 18,
      gap: 8,
      overflow: 'hidden',
    },
    heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    heroAmount: { fontFamily: font.display, fontSize: 36, letterSpacing: -0.9 },
    sectionLabel: {
      fontFamily: font.monoSemiBold,
      fontSize: 11,
      color: colors.muted,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    settledCard: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderWidth: 1,
      borderRadius: 4,
      padding: 20,
      gap: 8,
    },
    emptyTitle: { fontFamily: font.display, fontSize: 18, letterSpacing: -0.45, color: colors.ink },
    transferCard: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderWidth: 1,
      borderRadius: 4,
      padding: 16,
      gap: 12,
    },
    transferTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    transferNames: { fontFamily: font.bodyBold, fontSize: 15, color: colors.ink },
    amountMono: {
      fontFamily: font.monoSemiBold,
      fontVariant: ['tabular-nums'],
      fontSize: 16,
      color: colors.ink,
    },
    pixBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      backgroundColor: colors.recess,
      borderRadius: 4,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    pixText: {
      fontFamily: font.mono,
      fontVariant: ['tabular-nums'],
      fontSize: 12,
      color: colors.ink,
      flex: 1,
    },
    pixAddRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.recess,
      borderRadius: 4,
      padding: 8,
    },
    pixInput: {
      flex: 1,
      minHeight: 38,
      paddingHorizontal: 10,
      fontFamily: font.body,
      fontSize: 13,
      color: colors.ink,
      backgroundColor: colors.surface,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.line,
    },
    pixSaveBtn: {
      minHeight: 38,
      paddingHorizontal: 14,
      borderRadius: 4,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pixSaveBtnText: { fontFamily: font.bodyBold, fontSize: 12, color: colors.ink },
    primaryButton: {
      minHeight: 48,
      paddingVertical: 12,
      paddingHorizontal: 18,
      backgroundColor: colors.accent,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryButtonText: { fontFamily: font.bodyBold, fontSize: 14, color: colors.onAccent },
    recordedCard: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderWidth: 1,
      borderRadius: 4,
      padding: 16,
      gap: 10,
    },
    recordedRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    recordedFooter: { flexDirection: 'row', justifyContent: 'flex-end' },
    dangerSmall: {
      minHeight: 36,
      paddingHorizontal: 12,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.danger,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dangerSmallText: { fontFamily: font.bodySemiBold, fontSize: 12, color: colors.dangerText },
    muted: { fontFamily: font.body, fontSize: 13, color: colors.muted },
    modalTitle: { fontFamily: font.display, fontSize: 22, letterSpacing: -0.55, color: colors.ink },
    input: {
      minHeight: 46,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 4,
      paddingHorizontal: 14,
      fontFamily: font.mono,
      fontSize: 16,
      color: colors.ink,
      backgroundColor: colors.bg,
    },
    partialNotice: {
      fontFamily: font.bodySemiBold,
      fontSize: 13,
      color: colors.accentDeep,
      backgroundColor: colors.accentSoft,
      padding: 10,
      borderRadius: 4,
    },
    errorText: { fontFamily: font.bodySemiBold, fontSize: 13, color: colors.oweText },
    modalActions: {
      flexDirection: 'row',
      gap: 10,
      justifyContent: 'flex-end',
      marginTop: 4,
      flexWrap: 'wrap',
    },
    secondaryButton: {
      minHeight: 46,
      paddingHorizontal: 16,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.line,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryButtonText: { fontFamily: font.bodySemiBold, fontSize: 14, color: colors.ink },
    primarySmall: {
      minHeight: 46,
      paddingHorizontal: 18,
      borderRadius: 4,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primarySmallText: { fontFamily: font.bodyBold, fontSize: 14, color: colors.onAccent },
  });
}
