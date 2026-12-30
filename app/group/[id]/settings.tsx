import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGlobalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../src/theme/ThemeContext';
import { useAppStore } from '../../../src/store/appStore';
import { makeStyles } from '../../../src/settings/styles';
import { LanguageCard } from '../../../src/settings/LanguageCard';
import { ThemeCard } from '../../../src/settings/ThemeCard';
import { MembersCard } from '../../../src/settings/MembersCard';
import { RatesCard } from '../../../src/settings/RatesCard';
import { ImportExportCard } from '../../../src/settings/ImportExportCard';
import { DeleteGroupCard } from '../../../src/settings/DeleteGroupCard';
import { Columns } from '../../../src/components/Columns';

const TABS = ['General', 'Members', 'Backup'] as const;
type SettingsTab = (typeof TABS)[number];

export default function GroupSettingsScreen() {
  const { id } = useGlobalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { groups, expensesByGroup, settlementsByGroup, ratesByGroup, loadGroup } = useAppStore();
  const group = groups.find((g) => g.id === id);
  const expenses = useMemo(() => expensesByGroup[id ?? ''] ?? [], [expensesByGroup, id]);
  const settlements = useMemo(() => settlementsByGroup[id ?? ''] ?? [], [settlementsByGroup, id]);
  const rates = useMemo(() => ratesByGroup[id ?? ''] ?? {}, [ratesByGroup, id]);
  const [tab, setTab] = useState<SettingsTab>('General');

  useEffect(() => {
    if (id) void loadGroup(id);
  }, [id, loadGroup]);

  const styles = useMemo(() => makeStyles(theme), [theme]);

  if (!group) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.container}>
          <Text style={styles.muted}>{t('errors.notFound')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={styles.safe}
        contentContainerStyle={styles.container}
      >
        <View>
          <Text style={styles.eyebrow}>
            {t('settings.eyebrow')} · {group.name}
          </Text>
          <Text style={styles.title} testID="screen-content-start">
            {t('settings.title')}
          </Text>
        </View>

        <View style={styles.subTabs} accessibilityRole="tablist">
          {TABS.map((key) => {
            const active = tab === key;
            return (
              <Pressable
                key={key}
                accessibilityRole="tab"
                aria-selected={active}
                accessibilityState={{ selected: active }}
                onPress={() => setTab(key)}
                style={[styles.subTab, active && styles.subTabActive]}
              >
                <Text style={[styles.subTabText, active && styles.subTabTextActive]}>
                  {t(`settings.tab${key}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {tab === 'General' ? (
          <Columns
            left={<LanguageCard group={group} styles={styles} />}
            right={
              <>
                <ThemeCard styles={styles} theme={theme} />
                <DeleteGroupCard group={group} expenseCount={expenses.length} styles={styles} />
              </>
            }
          />
        ) : null}
        {tab === 'Members' ? (
          <Columns
            left={
              <MembersCard
                group={group}
                expenses={expenses}
                settlements={settlements}
                styles={styles}
                theme={theme}
              />
            }
            right={<RatesCard group={group} rates={rates} styles={styles} theme={theme} />}
          />
        ) : null}
        {tab === 'Backup' ? (
          <Columns
            left={
              <ImportExportCard
                group={group}
                expenses={expenses}
                settlements={settlements}
                rates={rates}
                styles={styles}
              />
            }
            right={
              <View style={styles.offlineCard}>
                <Text style={styles.offlineTitle}>{t('settings.offlineTitle')}</Text>
                <Text style={styles.offlineBody}>{t('settings.offlineBody')}</Text>
              </View>
            }
          />
        ) : null}
        <View testID="screen-content-end" style={{ height: 1 }} />
      </ScrollView>
    </SafeAreaView>
  );
}
