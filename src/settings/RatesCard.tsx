import React from 'react';
import { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../store/appStore';
import { nowIso } from '../domain/id';
import type { ExchangeRate, Group } from '../domain/types';
import type { AppTheme, SettingsStyles } from './styles';

export function RatesCard({
  group,
  rates,
  styles,
  theme,
  onMessage,
}: {
  group: Group;
  rates: Record<string, ExchangeRate>;
  styles: SettingsStyles;
  theme: AppTheme;
  onMessage: (message: string) => void;
}) {
  const { t } = useTranslation();
  const { saveRate, deleteRate } = useAppStore();
  const [rateCurrency, setRateCurrency] = useState('USD');
  const [rateValue, setRateValue] = useState('');

  const saveRateAction = async () => {
    const val = Number(rateValue.replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) {
      onMessage(t('errors.invalidAmount'));
      return;
    }
    // Store as rational: val = numerator/denominator. Convert decimal to rational.
    const str = rateValue.replace(',', '.').trim();
    const parts = str.split('.');
    const decimals = parts[1]?.length ?? 0;
    const denom = Math.pow(10, decimals);
    const numer = Math.round(val * denom);
    await saveRate(group.id, {
      currency: rateCurrency,
      numerator: numer,
      denominator: denom,
      updatedAt: nowIso(),
    });
    setRateValue('');
    onMessage('');
  };

  return (
    <View style={styles.card}>
      <Text style={styles.sectionLabel}>{t('currencies.title')}</Text>
      <Text style={styles.muted}>
        {t('currencies.base')}: {group.baseCurrency}
      </Text>
      {Object.values(rates).map((r) => (
        <View key={r.currency} style={styles.rowSimple}>
          <Text style={[styles.body, { flex: 1 }]}>
            1 {r.currency} = {r.numerator / r.denominator} {group.baseCurrency}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('common.delete')} ${r.currency}`}
            onPress={() => {
              void deleteRate(group.id, r.currency);
            }}
            style={styles.dangerSmall}
          >
            <Text style={styles.dangerSmallText}>{t('common.delete').toUpperCase()}</Text>
          </Pressable>
        </View>
      ))}
      <Text style={styles.label}>{t('currencies.addRate')}</Text>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <TextInput
          accessibilityLabel={t('common.currency')}
          style={[styles.input, { width: 90 }]}
          value={rateCurrency}
          onChangeText={setRateCurrency}
          placeholder="USD"
          placeholderTextColor={theme.colors.inkSecondary}
          autoCapitalize="characters"
        />
        <TextInput
          accessibilityLabel={t('currencies.rateToBase', {
            currency: rateCurrency,
            base: group.baseCurrency,
          })}
          style={[styles.input, { flex: 1, minWidth: 120 }]}
          value={rateValue}
          onChangeText={setRateValue}
          placeholder={`1 ${rateCurrency} = ? ${group.baseCurrency}`}
          placeholderTextColor={theme.colors.inkSecondary}
          keyboardType="decimal-pad"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.save')}
          onPress={() => {
            void saveRateAction();
          }}
          style={styles.primarySmall}
        >
          <Text style={styles.primarySmallText}>{t('common.save').toUpperCase()}</Text>
        </Pressable>
      </View>
    </View>
  );
}
