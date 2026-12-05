import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Platform } from 'react-native';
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
import { Stamp } from '../../../src/components/Stamp';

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
  const [message, setMessage] = useState('');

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

  if (!group)
    return (
      <View style={styles.safe}>
        <Text style={styles.muted}>{t('errors.notFound')}</Text>
      </View>
    );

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

  const downloadWeb = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onExportCsv = async () => {
    const csv = buildCsv();
    const filename = `fairshare-${group.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.csv`;
    if (Platform.OS === 'web') {
      downloadWeb(csv, filename, 'text/csv;charset=utf-8');
      setMessage(t('importExport.csvExported'));
      return;
    }
    const { File, Paths } = await import('expo-file-system');
    const { shareAsync } = await import('expo-sharing');
    const file = new File(Paths.cache, filename);
    file.write(csv);
    await shareAsync(file.uri, { mimeType: 'text/csv' });
    setMessage(t('importExport.csvExported'));
  };

  const onCopySummary = async () => {
    const text = buildSummary();
    if (Platform.OS === 'web') {
      await navigator.clipboard.writeText(text);
      setMessage(t('importExport.summaryCopied'));
      return;
    }
    const { shareAsync } = await import('expo-sharing');
    const { File, Paths } = await import('expo-file-system');
    const file = new File(Paths.cache, `fairshare-${group.id}-summary.txt`);
    file.write(text);
    await shareAsync(file.uri, { mimeType: 'text/plain' });
    setMessage(t('importExport.summaryCopied'));
  };

  const onExportPdf = async () => {
    const summary = buildSummary();
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${group.name}</title>
      <style>body{font-family:Georgia,serif;padding:32px;color:#1F1A17;background:#FAF6F0;max-width:720px;margin:0 auto}
      h1{font-size:32px;margin-bottom:8px} pre{white-space:pre-wrap;font-family:ui-monospace,monospace;font-size:13px;line-height:1.6}
      .meta{color:#5E554C;font-family:ui-monospace,monospace;font-size:12px;text-transform:uppercase;letter-spacing:1px}</style></head>
      <body><p class="meta">FAIRSHARE</p><h1>${group.name}</h1><pre>${summary.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre></body></html>`;
    if (Platform.OS === 'web') {
      const w = window.open('', '_blank');
      if (w) {
        w.document.write(html);
        w.document.close();
        w.focus();
        w.print();
      }
      setMessage(t('importExport.pdfExported'));
      return;
    }
    const Print = await import('expo-print');
    const { uri } = await Print.printToFileAsync({ html });
    const { shareAsync } = await import('expo-sharing');
    await shareAsync(uri, { mimeType: 'application/pdf' });
    setMessage(t('importExport.pdfExported'));
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.safe}
      contentContainerStyle={[styles.container, { paddingTop: 32 }]}
    >
      <Text style={styles.title} testID="screen-content-start">
        {t('reports.title')}
      </Text>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('reports.total')}</Text>
        <Text style={styles.total}>{formatMinor(total, group.baseCurrency, locale)}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('reports.byPerson')}</Text>
        <View style={styles.tableHeader}>
          <Text style={[styles.colHeader, styles.colRight]}>{t('reports.paid').toUpperCase()}</Text>
          <Text style={[styles.colHeader, styles.colRight]}>
            {t('reports.consumed').toUpperCase()}
          </Text>
          <Text style={[styles.colHeader, styles.colRight]}>{t('reports.net').toUpperCase()}</Text>
        </View>
        {byPerson.map((p) => {
          const tone = p.netBaseMinor > 0 ? 'receive' : p.netBaseMinor < 0 ? 'owe' : 'settled';
          const stampLabel =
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
                : theme.colors.inkSecondary;
          return (
            <View key={p.memberId} style={styles.personRow}>
              <View style={styles.personTop}>
                <Text style={[styles.body, { flex: 1 }]} numberOfLines={1}>
                  {p.name}
                </Text>
                <Stamp
                  label={stampLabel}
                  tone={tone as 'receive' | 'owe' | 'settled'}
                  rotate={tone === 'settled'}
                />
              </View>
              <View style={styles.colsRow}>
                <Text
                  style={[styles.colValue, styles.colRight]}
                  accessibilityLabel={`${p.name} ${t('reports.paid')} ${formatMinor(p.paidBaseMinor, group.baseCurrency, locale)}`}
                >
                  {formatMinor(p.paidBaseMinor, group.baseCurrency, locale)}
                </Text>
                <Text
                  style={[styles.colValue, styles.colRight]}
                  accessibilityLabel={`${p.name} ${t('reports.consumed')} ${formatMinor(p.owedBaseMinor, group.baseCurrency, locale)}`}
                >
                  {formatMinor(p.owedBaseMinor, group.baseCurrency, locale)}
                </Text>
                <Text
                  style={[styles.colValue, styles.colRight, { color: balColor }]}
                  accessibilityLabel={`${p.name} ${t('reports.net')} ${formatMinor(p.netBaseMinor, group.baseCurrency, locale)}`}
                >
                  {formatMinor(p.netBaseMinor, group.baseCurrency, locale)}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('reports.byCategory')}</Text>
        <View style={styles.tableHeader}>
          <Text style={[styles.colHeader, { flex: 1 }]}>{t('common.category').toUpperCase()}</Text>
          <Text style={[styles.colHeader, styles.colRight]}>
            {t('reports.total').toUpperCase()}
          </Text>
        </View>
        {byCategory.length === 0 ? (
          <Text style={styles.muted}>{t('reports.noData')}</Text>
        ) : (
          byCategory.map((c) => (
            <View key={c.category} style={styles.rowSimple}>
              <Text style={[styles.body, { flex: 1 }]} numberOfLines={1}>
                {t(`categories.${c.category}`, { defaultValue: c.category })}
              </Text>
              <Text style={[styles.mono, styles.colRight, { flex: 1 }]}>
                {formatMinor(c.totalBaseMinor, group.baseCurrency, locale)}
              </Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('reports.byDay')}</Text>
        <View style={styles.tableHeader}>
          <Text style={[styles.colHeader, { flex: 1 }]}>{t('common.date').toUpperCase()}</Text>
          <Text style={[styles.colHeader, styles.colRight]}>
            {t('reports.total').toUpperCase()}
          </Text>
        </View>
        {byDay.length === 0 ? (
          <Text style={styles.muted}>{t('reports.noData')}</Text>
        ) : (
          byDay.map((d) => (
            <View key={d.date} style={styles.rowSimple}>
              <Text style={[styles.mono, { flex: 1 }]}>{d.date}</Text>
              <Text style={[styles.mono, styles.colRight, { flex: 1 }]}>
                {formatMinor(d.totalBaseMinor, group.baseCurrency, locale)}
              </Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('importExport.title')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('reports.exportCsv')}
          onPress={() => {
            void onExportCsv();
          }}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>{t('reports.exportCsv').toUpperCase()}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('reports.exportText')}
          onPress={() => {
            void onCopySummary();
          }}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>{t('reports.exportText').toUpperCase()}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('reports.exportPdf')}
          onPress={() => {
            void onExportPdf();
          }}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>{t('reports.exportPdf').toUpperCase()}</Text>
        </Pressable>
        {message ? <Text style={styles.muted}>{message}</Text> : null}
      </View>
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
    total: { fontFamily: font.mono, fontSize: 28, color: colors.ink },
    tableHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingTop: 4,
      paddingBottom: 2,
    },
    colHeader: {
      fontFamily: font.mono,
      fontSize: 10,
      color: colors.inkSecondary,
      letterSpacing: 0.8,
      flex: 1,
    },
    colRight: { textAlign: 'right' },
    colValue: { fontFamily: font.mono, fontSize: 12, color: colors.ink, flex: 1 },
    personRow: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.hairline, gap: 8 },
    personTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    colsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    row: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.hairline, gap: 4 },
    rowSimple: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 44,
      paddingVertical: 8,
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
      gap: 8,
    },
    body: { fontFamily: font.body, fontSize: 15, color: colors.ink },
    mono: { fontFamily: font.mono, fontSize: 13, color: colors.ink },
    muted: { fontFamily: font.body, fontSize: 14, color: colors.inkSecondary },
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
  });
}
