import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGlobalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../src/theme/ThemeContext';
import { useAppStore } from '../../../src/store/appStore';
import { formatMinor } from '../../../src/domain/currencies';
import {
  reportByCategory,
  reportByDay,
  reportPerPerson,
  totalGroupBaseMinor,
} from '../../../src/domain/reports';
import { computeBalances } from '../../../src/domain/balances';
import { computeSettlements } from '../../../src/domain/settle';
import { convertToBaseMinor } from '../../../src/domain/money';
import { exportNotebook, serializeNotebook } from '../../../src/domain/exportImport';
import { nowIso } from '../../../src/domain/id';
import { AvatarTag } from '../../../src/components/AvatarTag';
import { RouteBadge } from '../../../src/components/RouteBadge';
import { Columns } from '../../../src/components/Columns';
import { PressScale } from '../../../src/components/PressScale';
import { useToast } from '../../../src/components/ToastContext';
import { SHELL_MAX_WIDTH } from '../../../src/hooks/useWideLayout';
import { copyTextToClipboard } from '../../../src/platform/clipboard';
import { fileSlug, saveTextFile } from '../../../src/platform/saveFile';

function escapeCsv(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export default function ReportsScreen() {
  const { id } = useGlobalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { theme } = useTheme();
  const { groups, expensesByGroup, settlementsByGroup, ratesByGroup, loadGroup } = useAppStore();
  const group = groups.find((g) => g.id === id);
  const expenses = useMemo(() => expensesByGroup[id ?? ''] ?? [], [expensesByGroup, id]);
  const settlements = useMemo(() => settlementsByGroup[id ?? ''] ?? [], [settlementsByGroup, id]);
  const rates = useMemo(() => ratesByGroup[id ?? ''] ?? {}, [ratesByGroup, id]);
  const [section, setSection] = useState<'person' | 'category' | 'day'>('person');
  const showToast = useToast();

  useEffect(() => {
    if (id) void loadGroup(id);
  }, [id, loadGroup]);

  const styles = useMemo(() => makeStyles(theme), [theme]);
  const locale = i18n.language;

  const total = useMemo(
    () => (group ? totalGroupBaseMinor(group, expenses, rates) : 0),
    [group, expenses, rates],
  );
  const byPerson = useMemo(
    () => (group ? reportPerPerson(group, expenses, settlements, rates) : []),
    [group, expenses, settlements, rates],
  );
  const byCategory = useMemo(
    () => (group ? reportByCategory(group, expenses, rates) : []),
    [group, expenses, rates],
  );
  const byDay = useMemo(
    () => (group ? reportByDay(group, expenses, rates) : []),
    [group, expenses, rates],
  );

  if (!group) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.container}>
          <Text style={styles.muted}>{t('errors.notFound')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const buildSummary = () => {
    const lines: string[] = [];
    lines.push(group.name);
    lines.push(`${t('reports.total')}: ${formatMinor(total, group.baseCurrency, locale)}`);
    lines.push('');
    lines.push(t('reports.byPerson'));
    for (const p of byPerson) {
      lines.push(
        `- ${p.name}: ${t('reports.paid')} ${formatMinor(p.paidBaseMinor, group.baseCurrency, locale)}, ${t('reports.consumed')} ${formatMinor(p.owedBaseMinor, group.baseCurrency, locale)}, ${t('reports.net')} ${formatMinor(p.netBaseMinor, group.baseCurrency, locale)}`,
      );
    }
    const bal = computeBalances(group, expenses, settlements, rates);
    const transfers = computeSettlements(
      bal.balances.map((b) => ({ memberId: b.memberId, netMinor: b.netMinor })),
    );
    if (transfers.length > 0) {
      lines.push('');
      lines.push(t('settle.suggested'));
      for (const tr of transfers) {
        const from = group.members.find((m) => m.id === tr.fromMemberId)?.name ?? tr.fromMemberId;
        const to = group.members.find((m) => m.id === tr.toMemberId)?.name ?? tr.toMemberId;
        lines.push(
          `- ${from} -> ${to}: ${formatMinor(tr.amountMinor, group.baseCurrency, locale)}`,
        );
      }
    }
    return lines.join('\n');
  };

  const buildCsv = () => {
    const header = [
      'date',
      'description',
      'category',
      'payer',
      'amount',
      'currency',
      'amount_base',
      'split_mode',
      'participants',
    ];
    const rows = expenses.map((e) => {
      const payer = group.members.find((m) => m.id === e.payerId)?.name ?? e.payerId;
      const participants = e.participantIds
        .map((pid) => group.members.find((m) => m.id === pid)?.name ?? pid)
        .join('|');
      let baseMinor = '';
      try {
        baseMinor = String(
          convertToBaseMinor(e.amountMinor, e.currency, group.baseCurrency, rates[e.currency]),
        );
      } catch {
        baseMinor = '';
      }
      return [
        e.date,
        e.description,
        e.category,
        payer,
        String(e.amountMinor),
        e.currency,
        baseMinor,
        e.splitMode,
        participants,
      ];
    });
    return [header, ...rows].map((r) => r.map((v) => escapeCsv(String(v))).join(',')).join('\n');
  };

  const onExportCsv = async () => {
    await saveTextFile(buildCsv(), `pario-${fileSlug(group.name)}.csv`, 'text/csv;charset=utf-8');
    showToast(t('importExport.csvExported'));
  };

  const onExportJson = async () => {
    const nb = exportNotebook(group, expenses, settlements, rates, nowIso());
    const filename = `pario-${fileSlug(group.name)}.json`;
    await saveTextFile(serializeNotebook(nb), filename, 'application/json');
    showToast(t('importExport.exported'));
  };

  const onCopySummary = async () => {
    try {
      await copyTextToClipboard(buildSummary());
      showToast(t('importExport.summaryCopied'));
    } catch {
      showToast(t('toast.copyFailed'), 'error');
    }
  };

  const maxDayMinor = Math.max(1, ...byDay.map((d) => d.totalBaseMinor));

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
              {t('reports.eyebrow')} · {group.name}
            </Text>
            <Text style={styles.title} testID="screen-content-start">
              {t('reports.headline')}
            </Text>
          </View>
          <RouteBadge
            label={t('group.expenseCount', { count: expenses.length })}
            tone="neutral"
            showPrefix={false}
          />
        </View>

        <Columns
          left={
            <View style={styles.heroCard}>
              <View style={styles.heroTop}>
                <Text style={styles.sectionLabel}>{t('reports.total')}</Text>
                {group.startDate ? (
                  <Text style={styles.metaMono}>
                    {group.endDate ? `${group.startDate} – ${group.endDate}` : group.startDate}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.heroAmount}>
                {formatMinor(total, group.baseCurrency, locale)}
              </Text>
              <Text style={styles.muted}>
                {t('route.peopleCount', { count: group.members.length })} · {group.baseCurrency}
              </Text>
            </View>
          }
          right={
            <>
              <View style={styles.segmentedTrack}>
                {(
                  [
                    ['person', t('reports.byPerson')],
                    ['category', t('reports.byCategory')],
                    ['day', t('reports.byDay')],
                  ] as const
                ).map(([key, label]) => {
                  const active = section === key;
                  return (
                    <Pressable
                      key={key}
                      accessibilityRole="button"
                      accessibilityLabel={label}
                      accessibilityState={{ selected: active }}
                      onPress={() => setSection(key)}
                      style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                    >
                      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {section === 'person' ? (
                <View style={styles.stack}>
                  {byPerson.map((p) => {
                    const member = group.members.find((m) => m.id === p.memberId);
                    const tone =
                      p.netBaseMinor > 0 ? 'receive' : p.netBaseMinor < 0 ? 'owe' : 'settled';
                    const badgeLabel =
                      p.netBaseMinor > 0
                        ? t('group.receives')
                        : p.netBaseMinor < 0
                          ? t('group.owes')
                          : t('group.settled');
                    const balColor =
                      p.netBaseMinor > 0
                        ? theme.colors.receiveText
                        : p.netBaseMinor < 0
                          ? theme.colors.oweText
                          : theme.colors.muted;
                    return (
                      <View key={p.memberId} style={styles.card}>
                        <View style={styles.personTop}>
                          <AvatarTag
                            name={p.name}
                            color={member?.color ?? theme.colors.accent}
                            size={32}
                            showName
                          />
                          <RouteBadge label={badgeLabel} tone={tone} />
                        </View>
                        <View style={styles.colsRow}>
                          <View style={styles.colCell}>
                            <Text style={styles.colLabel}>{t('reports.paid')}</Text>
                            <Text style={styles.colValue}>
                              {formatMinor(p.paidBaseMinor, group.baseCurrency, locale)}
                            </Text>
                          </View>
                          <View style={styles.colCell}>
                            <Text style={styles.colLabel}>{t('reports.consumed')}</Text>
                            <Text style={styles.colValue}>
                              {formatMinor(p.owedBaseMinor, group.baseCurrency, locale)}
                            </Text>
                          </View>
                          <View style={[styles.colCell, { alignItems: 'flex-end' }]}>
                            <Text style={styles.colLabel}>{t('reports.net')}</Text>
                            <Text style={[styles.colValue, { color: balColor }]}>
                              {formatMinor(p.netBaseMinor, group.baseCurrency, locale)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                  {settlements.length > 0 ? (
                    <Text style={styles.muted}>{t('reports.afterSettlementsNote')}</Text>
                  ) : null}
                </View>
              ) : null}

              {section === 'category' ? (
                <View style={styles.card}>
                  <Text style={styles.sectionLabel}>{t('reports.byCategory')}</Text>
                  {byCategory.length === 0 ? (
                    <Text style={styles.muted}>{t('reports.noData')}</Text>
                  ) : (
                    byCategory.map((c, idx) => {
                      const pct =
                        total > 0 ? Math.round((c.totalBaseMinor / total) * 1000) / 10 : 0;
                      return (
                        <View
                          key={c.category}
                          style={[styles.barItem, idx > 0 && styles.rowBorder]}
                        >
                          <View style={styles.barHeader}>
                            <Text style={styles.bodyBold}>
                              {t(`categories.${c.category}`, { defaultValue: c.category })}
                            </Text>
                            <Text style={styles.mono}>
                              {formatMinor(c.totalBaseMinor, group.baseCurrency, locale)} ({pct}%)
                            </Text>
                          </View>
                          <View style={styles.barTrack}>
                            <View
                              style={[
                                styles.barFill,
                                { width: `${Math.min(100, Math.max(4, pct))}%` },
                              ]}
                            />
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>
              ) : null}

              {section === 'day' ? (
                <View style={styles.card}>
                  <Text style={styles.sectionLabel}>{t('reports.byDay')}</Text>
                  {byDay.length === 0 ? (
                    <Text style={styles.muted}>{t('reports.noData')}</Text>
                  ) : (
                    byDay.map((d, idx) => {
                      const widthPct = Math.round((d.totalBaseMinor / maxDayMinor) * 100);
                      return (
                        <View key={d.date} style={[styles.barItem, idx > 0 && styles.rowBorder]}>
                          <View style={styles.barHeader}>
                            <Text style={styles.mono}>{d.date}</Text>
                            <Text style={styles.mono}>
                              {formatMinor(d.totalBaseMinor, group.baseCurrency, locale)}
                            </Text>
                          </View>
                          <View style={styles.barTrack}>
                            <View
                              style={[
                                styles.barFill,
                                { width: `${Math.min(100, Math.max(4, widthPct))}%` },
                              ]}
                            />
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>
              ) : null}

              <View style={styles.card}>
                <Text style={styles.sectionLabel}>{t('reports.exportNotebook')}</Text>
                <View style={styles.exportRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('reports.exportCsv')}
                    onPress={() => {
                      void onExportCsv();
                    }}
                    style={[styles.secondaryButton, { flex: 1 }]}
                  >
                    <Text style={styles.secondaryButtonText}>{t('reports.exportCsv')}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('reports.exportJson')}
                    onPress={() => {
                      void onExportJson();
                    }}
                    style={[styles.secondaryButton, { flex: 1 }]}
                  >
                    <Text style={styles.secondaryButtonText}>{t('reports.exportJson')}</Text>
                  </Pressable>
                </View>
                <PressScale
                  accessibilityRole="button"
                  accessibilityLabel={t('reports.exportText')}
                  onPress={() => {
                    void onCopySummary();
                  }}
                  style={styles.primaryButton}
                >
                  <Text style={styles.primaryButtonText}>{t('reports.exportText')}</Text>
                </PressScale>
              </View>
            </>
          }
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
    stack: { gap: 12 },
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
    heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    heroAmount: { fontFamily: font.display, fontSize: 36, color: colors.ink, letterSpacing: -0.9 },
    metaMono: {
      fontFamily: font.mono,
      fontVariant: ['tabular-nums'],
      fontSize: 11,
      color: colors.muted,
    },
    segmentedTrack: {
      flexDirection: 'row',
      backgroundColor: colors.recess,
      borderRadius: 4,
      padding: 4,
      gap: 4,
    },
    segmentBtn: {
      flex: 1,
      minHeight: 40,
      borderRadius: 3,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 6,
    },
    segmentBtnActive: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
    },
    segmentText: { fontFamily: font.bodyMedium, fontSize: 13, color: colors.muted },
    segmentTextActive: { fontFamily: font.bodyBold, color: colors.ink },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderWidth: 1,
      borderRadius: 4,
      padding: 16,
      gap: 12,
    },
    sectionLabel: {
      fontFamily: font.monoSemiBold,
      fontSize: 11,
      color: colors.muted,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    personTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    colsRow: {
      flexDirection: 'row',
      gap: 8,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.line,
    },
    colCell: { flex: 1, gap: 4 },
    colLabel: {
      fontFamily: font.monoSemiBold,
      fontSize: 10,
      color: colors.muted,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    colValue: {
      fontFamily: font.monoSemiBold,
      fontVariant: ['tabular-nums'],
      fontSize: 13,
      color: colors.ink,
    },
    barItem: { gap: 8, paddingVertical: 8 },
    rowBorder: { borderTopWidth: 1, borderTopColor: colors.line },
    barHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
    },
    barTrack: {
      height: 8,
      borderRadius: 3,
      backgroundColor: colors.recess,
      overflow: 'hidden',
    },
    barFill: {
      height: '100%',
      borderRadius: 3,
      backgroundColor: colors.accent,
    },
    bodyBold: { fontFamily: font.bodySemiBold, fontSize: 15, color: colors.ink },
    mono: {
      fontFamily: font.monoSemiBold,
      fontVariant: ['tabular-nums'],
      fontSize: 13,
      color: colors.ink,
    },
    muted: { fontFamily: font.body, fontSize: 13, color: colors.muted },
    exportRow: { flexDirection: 'row', gap: 10 },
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
    secondaryButton: {
      minHeight: 46,
      paddingVertical: 10,
      paddingHorizontal: 14,
      backgroundColor: colors.surface,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryButtonText: { fontFamily: font.bodySemiBold, fontSize: 13, color: colors.ink },
  });
}
