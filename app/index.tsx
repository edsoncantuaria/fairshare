import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, TextInput, ScrollView, Modal, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../src/theme/ThemeContext';
import { LanguageSelector } from '../src/components/LanguageSelector';
import { useAppStore } from '../src/store/appStore';
import type { AppLanguage } from '../src/i18n';

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const { theme, preference, setPreference } = useTheme();
  const { groups, ready, createGroup } = useAppStore();
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [memberNames, setMemberNames] = useState(['', '']);
  const [error, setError] = useState('');

  const styles = useMemo(() => makeStyles(theme), [theme]);

  const onCreate = async () => {
    const trimmed = name.trim();
    const members = memberNames.map((m) => m.trim()).filter(Boolean);
    if (!trimmed) {
      setError(t('expense.descriptionRequired'));
      return;
    }
    if (members.length < 2) {
      setError(t('members.minMembers'));
      return;
    }
    const group = await createGroup(trimmed, baseCurrency, members);
    setShowCreate(false);
    setName('');
    setMemberNames(['', '']);
    setError('');
    router.push(`/group/${group.id}`);
  };

  const changeLang = (code: AppLanguage) => {
    void i18n.changeLanguage(code);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.container, { paddingTop: 32 }]}
      >
        <Text style={styles.brand}>{t('app.name')}</Text>
        <Text style={styles.tagline}>{t('app.tagline')}</Text>

        <View style={styles.card}>
          <LanguageSelector
            value={i18n.language}
            onChange={changeLang}
            label={t('language.choose')}
          />
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('onboarding.createGroup')}
            onPress={() => setShowCreate(true)}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>
              {t('onboarding.createGroup').toUpperCase()}
            </Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>{t('group.title')}</Text>
          {!ready ? (
            <Text style={styles.muted}>{t('common.loading')}</Text>
          ) : groups.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>{t('group.emptyGroups')}</Text>
              <Text style={styles.muted}>{t('group.emptyGroupsHint')}</Text>
            </View>
          ) : (
            groups.map((g) => (
              <Pressable
                key={g.id}
                accessibilityRole="button"
                accessibilityLabel={g.name}
                onPress={() => router.push(`/group/${g.id}`)}
                style={styles.groupRow}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.groupName}>{g.name}</Text>
                  <Text style={styles.muted}>
                    {g.members.length} {t('common.members').toLowerCase()} · {g.baseCurrency}
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            ))
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>{t('settings.theme')}</Text>
          <View style={styles.langRow}>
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
                  style={[styles.langChip, active && styles.langChipActive]}
                >
                  <Text style={[styles.langChipText, active && styles.langChipTextActive]}>
                    {t(
                      mode === 'light' ? 'settings.themeLight' : 'settings.themeDark',
                    ).toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={showCreate}
        transparent
        animationType="none"
        onRequestClose={() => setShowCreate(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('group.new')}</Text>
            <Text style={styles.label}>{t('group.name')}</Text>
            <TextInput
              accessibilityLabel={t('group.name')}
              value={name}
              onChangeText={setName}
              style={styles.input}
              placeholder={t('group.name')}
              placeholderTextColor={theme.colors.inkSecondary}
            />
            <Text style={styles.label}>{t('group.baseCurrency')}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 12 }}
            >
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {['USD', 'EUR', 'BRL', 'GBP', 'JPY', 'ARS', 'MXN'].map((c) => (
                  <Pressable
                    key={c}
                    accessibilityRole="button"
                    accessibilityLabel={c}
                    accessibilityState={{ selected: baseCurrency === c }}
                    onPress={() => setBaseCurrency(c)}
                    style={[styles.smallChip, baseCurrency === c && styles.smallChipActive]}
                  >
                    <Text
                      style={[
                        styles.smallChipText,
                        baseCurrency === c && styles.langChipTextActive,
                      ]}
                    >
                      {c}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            <Text style={styles.label}>{t('group.members')}</Text>
            {memberNames.map((m, idx) => (
              <TextInput
                key={idx}
                accessibilityLabel={`${t('group.memberName')} ${idx + 1}`}
                value={m}
                onChangeText={(v) => {
                  const next = [...memberNames];
                  next[idx] = v;
                  setMemberNames(next);
                }}
                style={styles.input}
                placeholder={`${t('group.memberName')} ${idx + 1}`}
                placeholderTextColor={theme.colors.inkSecondary}
              />
            ))}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('group.addMember')}
              onPress={() => setMemberNames([...memberNames, ''])}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>{t('group.addMember').toUpperCase()}</Text>
            </Pressable>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.cancel')}
                onPress={() => setShowCreate(false)}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>{t('common.cancel').toUpperCase()}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.save')}
                onPress={() => {
                  void onCreate();
                }}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>{t('common.save').toUpperCase()}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, font } = theme;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.paper },
    container: { padding: 20, gap: 16, maxWidth: 560, width: '100%', alignSelf: 'center' },
    brand: { fontFamily: font.display, fontSize: 42, color: colors.ink, marginTop: 12 },
    tagline: { fontFamily: font.body, fontSize: 16, color: colors.inkSecondary, marginTop: -8 },
    card: {
      backgroundColor: colors.ticket,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 8,
      padding: 16,
      gap: 12,
    },
    sectionLabel: {
      fontFamily: font.mono,
      fontSize: 12,
      color: colors.inkSecondary,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    langRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    langChip: {
      minHeight: 44,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 4,
      backgroundColor: colors.recess,
      justifyContent: 'center',
    },
    langChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    langChipText: { fontFamily: font.mono, fontSize: 12, color: colors.ink },
    langChipSub: { fontFamily: font.body, fontSize: 12, color: colors.inkSecondary },
    langChipTextActive: { color: colors.onPrimary },
    actions: { gap: 8 },
    primaryButton: {
      minHeight: 48,
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: colors.primary,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryButtonText: {
      fontFamily: font.mono,
      fontSize: 13,
      color: colors.onPrimary,
      letterSpacing: 1,
    },
    secondaryButton: {
      minHeight: 48,
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: 'transparent',
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryButtonText: {
      fontFamily: font.mono,
      fontSize: 13,
      color: colors.ink,
      letterSpacing: 1,
    },
    muted: { fontFamily: font.body, fontSize: 14, color: colors.inkSecondary },
    empty: { paddingVertical: 16, gap: 4 },
    emptyTitle: { fontFamily: font.body, fontSize: 16, color: colors.ink, fontWeight: '600' },
    groupRow: {
      minHeight: 56,
      paddingVertical: 12,
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
      flexDirection: 'row',
      alignItems: 'center',
    },
    groupName: { fontFamily: font.display, fontSize: 22, color: colors.ink },
    chevron: { fontFamily: font.mono, fontSize: 24, color: colors.inkSecondary, paddingLeft: 12 },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.35)',
      justifyContent: 'center',
      padding: 20,
    },
    modalCard: {
      backgroundColor: colors.ticket,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      gap: 10,
      maxWidth: 560,
      width: '100%',
      alignSelf: 'center',
    },
    modalTitle: { fontFamily: font.display, fontSize: 28, color: colors.ink, marginBottom: 4 },
    label: {
      fontFamily: font.mono,
      fontSize: 12,
      color: colors.inkSecondary,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    input: {
      minHeight: 48,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 4,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontFamily: font.body,
      fontSize: 16,
      color: colors.ink,
      backgroundColor: colors.paper,
    },
    modalActions: {
      flexDirection: 'row',
      gap: 8,
      justifyContent: 'flex-end',
      marginTop: 8,
      flexWrap: 'wrap',
    },
    error: { fontFamily: font.body, fontSize: 14, color: colors.oweText },
    smallChip: {
      minHeight: 44,
      paddingVertical: 8,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 4,
      backgroundColor: colors.recess,
    },
    smallChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    smallChipText: { fontFamily: font.mono, fontSize: 12, color: colors.ink },
  });
}
