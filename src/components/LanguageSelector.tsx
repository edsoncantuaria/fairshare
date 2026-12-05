import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { SUPPORTED_LANGUAGES, normalizeLanguage, type AppLanguage } from '../i18n';

interface Props {
  value: string;
  onChange: (code: AppLanguage) => void;
  label: string;
}

export function LanguageSelector({ value, onChange, label }: Props) {
  const { theme } = useTheme();
  const { colors, font } = theme;
  return (
    <View style={styles.card}>
      <Text style={[styles.sectionLabel, { color: colors.inkSecondary, fontFamily: font.mono }]}>
        {label}
      </Text>
      <View style={styles.row}>
        {SUPPORTED_LANGUAGES.map((lang) => {
          const active = normalizeLanguage(value) === lang.code || value === lang.code;
          return (
            <Pressable
              key={lang.code}
              accessibilityRole="button"
              accessibilityLabel={`${lang.code.toUpperCase()} ${lang.label}`}
              accessibilityState={{ selected: active }}
              onPress={() => onChange(lang.code)}
              style={[
                styles.chip,
                {
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? colors.primary : colors.recess,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { fontFamily: font.mono, color: active ? colors.onPrimary : colors.ink },
                ]}
              >
                {lang.code.toUpperCase()} {lang.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  sectionLabel: { fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 4,
    justifyContent: 'center',
  },
  chipText: { fontSize: 12 },
});
