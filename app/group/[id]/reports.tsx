import React, { useEffect, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../src/theme/ThemeContext';
import { useAppStore } from '../../../src/store/appStore';
import { formatMinor } from '../../../src/domain/currencies';
import { reportByCategory, reportByDay, reportPerPerson, totalGroupBaseMinor } from '../../../src/domain/reports';

export default function ReportsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { theme } = useTheme();
  const { groups, expensesByGroup, settlementsByGroup, ratesByGroup, loadGroup } = useAppStore();
  const group = groups.find((g) => g.id === id);
  const expenses = useMemo(() => expensesByGroup[id ?? ''] ?? [], [expensesByGroup, id]);
  const settlements = useMemo(() => settlementsByGroup[id ?? ''] ?? [], [settlementsByGroup, id]);
  const rates = useMemo(() => ratesByGroup[id ?? ''] ?? {}, [ratesByGroup, id]);

  useEffect(() => { if (id) void loadGroup(id); }, [id, loadGroup]);
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const locale = i18n.language;

  const total = useMemo(() => (group ? totalGroupBaseMinor(group, expenses, rates) : 0), [group, expenses, rates]);
  const byPerson = useMemo(() => (group ? reportPerPerson(group, expenses, settlements, rates) : []), [group, expenses, settlements, rates]);
  const byCategory = useMemo(() => (group ? reportByCategory(group, expenses, rates) : []), [group, expenses, rates]);
  const byDay = useMemo(() => (group ? reportByDay(group, expenses, rates) : []), [group, expenses, rates]);

  if (!group) return <View style={styles.safe}><Text style={styles.muted}>{t('errors.notFound')}</Text></View>;

  return (
    <ScrollView style={styles.safe} contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t('reports.title')}</Text>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('reports.total')}</Text>
        <Text style={styles.total}>{formatMinor(total, group.baseCurrency, locale)}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('reports.byPerson')}</Text>
        {byPerson.map((p) => (
          <View key={p.memberId} style={styles.row}>
            <Text style={[styles.body, { flex: 1 }]}>{p.name}</Text>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.mono}>{t('reports.paid')}: {formatMinor(p.paidBaseMinor, group.baseCurrency, locale)}</Text>
              <Text style={styles.mono}>{t('reports.consumed')}: {formatMinor(p.owedBaseMinor, group.baseCurrency, locale)}</Text>
              <Text style={[styles.mono, { color: p.netBaseMinor > 0 ? theme.colors.receiveText : p.netBaseMinor < 0 ? theme.colors.oweText : theme.colors.inkSecondary }]}>
                {t('reports.net')}: {formatMinor(p.netBaseMinor, group.baseCurrency, locale)}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('reports.byCategory')}</Text>
        {byCategory.length === 0 ? <Text style={styles.muted}>{t('reports.noData')}</Text> : byCategory.map((c) => (
          <View key={c.category} style={styles.rowSimple}>
            <Text style={[styles.body, { flex: 1 }]}>{t(`categories.${c.category}`, { defaultValue: c.category })}</Text>
            <Text style={styles.mono}>{formatMinor(c.totalBaseMinor, group.baseCurrency, locale)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('reports.byDay')}</Text>
        {byDay.length === 0 ? <Text style={styles.muted}>{t('reports.noData')}</Text> : byDay.map((d) => (
          <View key={d.date} style={styles.rowSimple}>
            <Text style={[styles.body, { flex: 1 }]}>{d.date}</Text>
            <Text style={styles.mono}>{formatMinor(d.totalBaseMinor, group.baseCurrency, locale)}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, font } = theme;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.paper },
    container: { padding: 20, gap: 16, maxWidth: 640, width: '100%', alignSelf: 'center', paddingBottom: 40 },
    title: { fontFamily: font.display, fontSize: 32, color: colors.ink },
    card: { backgroundColor: colors.ticket, borderColor: colors.border, borderWidth: 1, borderRadius: 8, padding: 16, gap: 10 },
    sectionLabel: { fontFamily: font.mono, fontSize: 12, color: colors.inkSecondary, textTransform: 'uppercase', letterSpacing: 1 },
    total: { fontFamily: font.mono, fontSize: 28, color: colors.ink },
    row: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.hairline, gap: 4 },
    rowSimple: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.hairline, gap: 8 },
    body: { fontFamily: font.body, fontSize: 15, color: colors.ink },
    mono: { fontFamily: font.mono, fontSize: 13, color: colors.ink },
    muted: { fontFamily: font.body, fontSize: 14, color: colors.inkSecondary },
  });
}
