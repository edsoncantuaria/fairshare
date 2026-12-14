import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { SUPPORTED_LANGUAGES, type AppLanguage } from '../i18n';

interface LanguageSelectorProps {
  value: string;
  onChange: (lang: AppLanguage) => void;
  label?: string;
}

const LANG_SHORT: Record<AppLanguage, string> = {
  'pt-BR': 'PT-BR',
  en: 'EN',
  es: 'ES',
};

const LANG_FULL: Record<AppLanguage, string> = {
  'pt-BR': 'Português (Brasil)',
  en: 'English',
  es: 'Español',
};

const ORDERED_LANGS: AppLanguage[] = ['pt-BR', 'en', 'es'];

export function LanguageSelector({ value, onChange, label }: LanguageSelectorProps) {
  const { theme } = useTheme();
  const { colors, font } = theme;
  const langs = ORDERED_LANGS.filter((l) => SUPPORTED_LANGUAGES.some((s) => s.code === l));

  return (
    <View style={styles.wrap}>
      {label ? (
        <Text style={[styles.label, { color: colors.muted, fontFamily: font.monoSemiBold }]}>
          {label}
        </Text>
      ) : null}
      <View style={[styles.track, { backgroundColor: colors.recess }]}>
        {langs.map((code) => {
          const active = value === code;
          return (
            <Pressable
              key={code}
              accessibilityRole="button"
              accessibilityLabel={`${LANG_SHORT[code]} ${LANG_FULL[code]}`}
              accessibilityState={{ selected: active }}
              onPress={() => onChange(code)}
              style={[
                styles.segment,
                active && {
                  backgroundColor: colors.surface,
                  borderColor: colors.line,
                  borderWidth: 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  {
                    fontFamily: active ? font.bodyBold : font.bodyMedium,
                    color: active ? colors.ink : colors.muted,
                  },
                ]}
              >
                {LANG_SHORT[code]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  label: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 },
  track: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 42,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  segmentText: {
    fontSize: 13,
  },
});
