import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, normalizeLanguage } from '../i18n';
import type { SettingsStyles } from './styles';

export function LanguageCard({ styles }: { styles: SettingsStyles }) {
  const { t, i18n } = useTranslation();
  return (
    <View style={styles.card}>
      <Text style={styles.sectionLabel}>{t('settings.language')}</Text>
      <View style={styles.wrapRow}>
        {SUPPORTED_LANGUAGES.map((lang) => {
          const active =
            normalizeLanguage(i18n.language) === lang.code || i18n.language === lang.code;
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
    </View>
  );
}
