import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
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

export default function GroupSettingsScreen() {
  const { id } = useGlobalSearchParams<{ id: string }>();
  const { t } = useTranslation();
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
  if (!group)
    return (
      <View style={styles.safe}>
        <Text style={styles.muted}>{t('errors.notFound')}</Text>
      </View>
    );

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.safe}
      contentContainerStyle={[styles.container, { paddingTop: 32 }]}
    >
      <Text style={styles.title} testID="screen-content-start">
        {t('settings.title')}
      </Text>
      <LanguageCard styles={styles} />
      <ThemeCard styles={styles} />
      <MembersCard
        group={group}
        expenses={expenses}
        settlements={settlements}
        styles={styles}
        theme={theme}
        onMessage={setMessage}
      />
      <RatesCard group={group} rates={rates} styles={styles} theme={theme} onMessage={setMessage} />
      <ImportExportCard
        group={group}
        expenses={expenses}
        settlements={settlements}
        rates={rates}
        message={message}
        styles={styles}
        theme={theme}
        onMessage={setMessage}
      />
      <DeleteGroupCard group={group} styles={styles} />
      <View testID="screen-content-end" style={{ height: 1 }} />
    </ScrollView>
  );
}
