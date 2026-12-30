import React from 'react';
import { View, Text, Pressable, Switch } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import type { AppTheme, SettingsStyles } from './styles';

export function ThemeCard({ styles, theme }: { styles: SettingsStyles; theme: AppTheme }) {
  const { t } = useTranslation();
  const { preference, setPreference } = useTheme();
  const isDark = theme.mode === 'dark';

  return (
    <View style={styles.card}>
      <Text style={styles.sectionLabel}>{t('settings.theme')}</Text>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.body}>{t('settings.nightMode')}</Text>
          <Text style={styles.muted}>{t('settings.nightModeHint')}</Text>
        </View>
        <Switch
          accessibilityLabel={t('settings.nightMode')}
          value={isDark}
          onValueChange={(next) => setPreference(next ? 'dark' : 'light')}
          trackColor={{ false: theme.colors.line, true: theme.colors.accent }}
          thumbColor={theme.colors.white}
          // prop exclusiva do react-native-web para o thumb ligado
          {...{ activeThumbColor: theme.colors.white }}
        />
      </View>
      <View style={styles.wrapRow}>
        {(['light', 'dark', 'system'] as const).map((m) => {
          const active = preference === m;
          const label = t(
            m === 'light'
              ? 'settings.themeLight'
              : m === 'dark'
                ? 'settings.themeDark'
                : 'settings.themeSystem',
          );
          return (
            <Pressable
              key={m}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              onPress={() => setPreference(m)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
