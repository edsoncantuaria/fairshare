import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../store/appStore';
import { nowIso } from '../domain/id';
import { formatMinor, getCurrency } from '../domain/currencies';
import { PressScale } from '../components/PressScale';
import { useToast } from '../components/ToastContext';
import type { ExchangeRate, Group } from '../domain/types';
import type { AppTheme, SettingsStyles } from './styles';

export function RatesCard({
  group,
  rates,
  styles,
  theme,
}: {
  group: Group;
  rates: Record<string, ExchangeRate>;
  styles: SettingsStyles;
  theme: AppTheme;
}) {
  const { t, i18n } = useTranslation();
  const { saveRate, deleteRate } = useAppStore();
  const showToast = useToast();
  const defaultOther = group.baseCurrency === 'USD' ? 'EUR' : 'USD';
  const [rateCurrency, setRateCurrency] = useState(defaultOther);
  const [rateValue, setRateValue] = useState('');

  const saveRateAction = async () => {
    const val = Number(rateValue.replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) {
      showToast(t('errors.invalidAmount'), 'error');
      return;
    }
    const str = rateValue.replace(',', '.').trim();
    const parts = str.split('.');
    const decimals = parts[1]?.length ?? 0;
    const denom = Math.pow(10, decimals);
    const numer = Math.round(val * denom);
    await saveRate(group.id, {
      currency: rateCurrency.trim().toUpperCase(),
      numerator: numer,
      denominator: denom,
      updatedAt: nowIso(),
    });
    setRateValue('');
  };

  // Live example: 40 units of rateCurrency converted to baseCurrency
  const draftNum = Number(rateValue.replace(',', '.'));
  const savedRate = rates[rateCurrency.trim().toUpperCase()];
  const activeRate =
    Number.isFinite(draftNum) && draftNum > 0
      ? draftNum
      : savedRate
        ? savedRate.numerator / savedRate.denominator
        : null;
  const baseCur = getCurrency(group.baseCurrency);
  const srcCur = getCurrency(rateCurrency.trim().toUpperCase() || 'USD');
  const sampleSrcMinor = 40 * Math.pow(10, srcCur.decimals);
  const sampleBaseMinor =
    activeRate !== null ? Math.round(40 * activeRate * Math.pow(10, baseCur.decimals)) : null;

  return (
    <View style={styles.card}>
      <Text style={styles.sectionLabel}>{t('currencies.title')}</Text>
      <Text style={styles.muted}>{t('currencies.rateHint')}</Text>

      {Object.values(rates).map((r) => (
        <View key={r.currency} style={styles.rowSimple}>
          <Text style={[styles.mono, { flex: 1 }]}>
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
            <Text style={styles.dangerSmallText}>{t('common.delete')}</Text>
          </Pressable>
        </View>
      ))}

      <Text style={styles.label}>{t('currencies.addRate')}</Text>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <TextInput
          accessibilityLabel={t('common.currency')}
          style={[styles.input, { width: 84 }]}
          value={rateCurrency}
          onChangeText={setRateCurrency}
          placeholder="USD"
          placeholderTextColor={theme.colors.muted}
          autoCapitalize="characters"
        />
        <TextInput
          accessibilityLabel={t('currencies.rateToBase', {
            currency: rateCurrency,
            base: group.baseCurrency,
          })}
          style={[styles.input, { flex: 1, minWidth: 110 }]}
          value={rateValue}
          onChangeText={setRateValue}
          placeholder={`1 ${rateCurrency} = ? ${group.baseCurrency}`}
          placeholderTextColor={theme.colors.muted}
          keyboardType="decimal-pad"
        />
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={t('common.save')}
          onPress={() => {
            void saveRateAction();
          }}
          style={styles.primarySmall}
        >
          <Text style={styles.primarySmallText}>{t('common.save')}</Text>
        </PressScale>
      </View>

      {sampleBaseMinor !== null ? (
        <View style={styles.exampleBox}>
          <Text style={styles.exampleText}>
            {t('currencies.rateExample', {
              sample: formatMinor(sampleSrcMinor, srcCur.code, i18n.language),
              converted: formatMinor(sampleBaseMinor, baseCur.code, i18n.language),
            })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
