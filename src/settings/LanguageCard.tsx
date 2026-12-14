import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../i18n';
import { useAppStore } from '../store/appStore';
import type { Group } from '../domain/types';
import type { SettingsStyles } from './styles';

const CURRENCIES = ['BRL', 'USD', 'EUR', 'GBP', 'JPY', 'ARS', 'MXN'] as const;

export function LanguageCard({ group, styles }: { group: Group; styles: SettingsStyles }) {
  const { t, i18n } = useTranslation();
  const { updateGroup } = useAppStore();

  return (
    <View style={styles.card}>
      <Text style={styles.sectionLabel}>{t('settings.language')}</Text>
      <View style={styles.wrapRow}>
        {SUPPORTED_LANGUAGES.map((lang) => {
          const active = i18n.language === lang.code;
          return (
            <Pressable
              key={lang.code}
              accessibilityRole="button"
              accessibilityLabel={lang.label}
              accessibilityState={{ selected: active }}
              onPress={() => {
                void i18n.changeLanguage(lang.code);
              }}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{lang.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.sectionLabel, { marginTop: 6 }]}>{t('currencies.base')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {CURRENCIES.map((c) => {
            const active = group.baseCurrency === c;
            return (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityLabel={c}
                accessibilityState={{ selected: active }}
                onPress={() => {
                  void updateGroup({ ...group, baseCurrency: c });
                }}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
