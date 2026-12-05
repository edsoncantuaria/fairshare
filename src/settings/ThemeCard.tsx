import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import type { SettingsStyles } from './styles';

export function ThemeCard({ styles }: { styles: SettingsStyles }) {
  const { t } = useTranslation();
  const { preference, setPreference } = useTheme();
  return (
    <View style={styles.card}>
      <Text style={styles.sectionLabel}>{t('settings.theme')}</Text>
      <View style={styles.wrapRow}>
        {(['light', 'dark'] as const).map((mode) => {
          const active = preference === mode;
          return (
            <Pressable
              key={mode}
              accessibilityRole="button"
              accessibilityLabel={t(
                mode === 'light' ? 'settings.themeLight' : 'settings.themeDark',
              )}
              accessibilityState={{ selected: active }}
              onPress={() => setPreference(mode)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {t(mode === 'light' ? 'settings.themeLight' : 'settings.themeDark')}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
