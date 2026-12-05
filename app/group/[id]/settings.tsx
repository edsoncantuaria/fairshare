import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  Modal,
  Platform,
} from 'react-native';
import { useGlobalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../src/theme/ThemeContext';
import { useAppStore } from '../../../src/store/appStore';
import { SUPPORTED_LANGUAGES, normalizeLanguage } from '../../../src/i18n';
import {
  exportNotebook,
  serializeNotebook,
  parseNotebook,
  mergeImported,
} from '../../../src/domain/exportImport';
import { createId, nowIso } from '../../../src/domain/id';

export default function GroupSettingsScreen() {
  const { id } = useGlobalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { theme, preference, setPreference } = useTheme();
  const {
    groups,
    expensesByGroup,
    settlementsByGroup,
    ratesByGroup,
    loadGroup,
    updateGroup,
    deleteGroup,
    saveRate,
    deleteRate,
    importNotebook,
  } = useAppStore();
  const router = useRouter();
  const group = groups.find((g) => g.id === id);
  const expenses = useMemo(() => expensesByGroup[id ?? ''] ?? [], [expensesByGroup, id]);
  const settlements = useMemo(() => settlementsByGroup[id ?? ''] ?? [], [settlementsByGroup, id]);
  const rates = useMemo(() => ratesByGroup[id ?? ''] ?? {}, [ratesByGroup, id]);
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(false);
  const [newMember, setNewMember] = useState('');
  const [rateCurrency, setRateCurrency] = useState('USD');
  const [rateValue, setRateValue] = useState('');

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

  const doExportJson = async () => {
    const nb = exportNotebook(group, expenses, settlements, rates, nowIso());
    const json = serializeNotebook(nb);
    if (Platform.OS === 'web') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fairshare-${group.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage(t('importExport.exported'));
    } else {
      const { File, Paths } = await import('expo-file-system');
      const { shareAsync } = await import('expo-sharing');
      const file = new File(Paths.cache, `fairshare-${group.id}.json`);
      file.write(json);
      await shareAsync(file.uri, { mimeType: 'application/json' });
      setMessage(t('importExport.exported'));
    }
  };

  const doImportJson = async () => {
    const parsed = parseNotebook(importText);
    if (!parsed.ok) {
      setMessage(parsed.error);
      return;
    }
    // Merge into current group: keep current group identity but import expenses/settlements/rates
    const merged = mergeImported(parsed.notebook, expenses, settlements);
    const ratesList = Object.values(rates);
    const existingRateCurrencies = new Set(ratesList.map((r) => r.currency));
    const newRates = parsed.notebook.rates.filter((r) => !existingRateCurrencies.has(r.currency));
    await importNotebook({
      group,
      expenses: merged.expenses,
      settlements: merged.settlements,
      rates: [...ratesList, ...newRates],
    });
    setShowImport(false);
    setImportText('');
    setMessage(t('importExport.imported'));
  };

  const addMember = async () => {
    const name = newMember.trim();
    if (!name) return;
    if (group.members.some((m) => m.name.toLowerCase() === name.toLowerCase())) {
      setMessage(t('members.duplicateName'));
      return;
    }
    if (group.members.length >= 30) {
      setMessage(t('members.maxMembers'));
      return;
    }
    const colors = [
      '#2E6F5E',
      '#C85A32',
      '#D98A3C',
      '#5B7B8A',
      '#7A6A9A',
      '#8A6A5A',
      '#4F7A5A',
      '#A05A6A',
    ];
    await updateGroup({
      ...group,
      members: [
        ...group.members,
        { id: createId(), name, color: colors[group.members.length % colors.length] },
      ],
    });
    setNewMember('');
  };

  const removeMember = async (memberId: string) => {
    if (group.members.length <= 2) {
      setMessage(t('members.minMembers'));
      return;
    }
    const used =
      expenses.some((e) => e.payerId === memberId || e.participantIds.includes(memberId)) ||
      settlements.some((s) => s.fromMemberId === memberId || s.toMemberId === memberId);
    if (used) {
      setMessage(t('members.deleteMessage'));
      return;
    }
    await updateGroup({ ...group, members: group.members.filter((m) => m.id !== memberId) });
  };

  const saveRateAction = async () => {
    const val = Number(rateValue.replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) {
      setMessage(t('errors.invalidAmount'));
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
    setMessage('');
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.safe}
      contentContainerStyle={[styles.container, { paddingTop: 32 }]}
    >
      <Text style={styles.title} testID="screen-content-start">
        {t('settings.title')}
      </Text>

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

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('members.title')}</Text>
        {group.members.map((m) => (
          <View key={m.id} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: m.color }]} />
            <Text style={[styles.body, { flex: 1 }]}>{m.name}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('common.delete')} ${m.name}`}
              onPress={() => {
                void removeMember(m.id);
              }}
              style={styles.dangerSmall}
            >
              <Text style={styles.dangerSmallText}>{t('common.delete').toUpperCase()}</Text>
            </Pressable>
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            accessibilityLabel={t('members.name')}
            style={[styles.input, { flex: 1 }]}
            value={newMember}
            onChangeText={setNewMember}
            placeholder={t('members.name')}
            placeholderTextColor={theme.colors.inkSecondary}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('members.add')}
            onPress={() => {
              void addMember();
            }}
            style={styles.primarySmall}
          >
            <Text style={styles.primarySmallText}>{t('members.add').toUpperCase()}</Text>
          </Pressable>
        </View>
      </View>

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

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('importExport.title')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('importExport.exportJson')}
          onPress={() => {
            void doExportJson();
          }}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>
            {t('importExport.exportJson').toUpperCase()}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('importExport.importJson')}
          onPress={() => setShowImport(true)}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>
            {t('importExport.importJson').toUpperCase()}
          </Text>
        </Pressable>
        {message ? <Text style={styles.muted}>{message}</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('group.deleteTitle')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('group.deleteTitle')}
          onPress={() => setConfirmDeleteGroup(true)}
          style={styles.dangerButton}
        >
          <Text style={styles.dangerButtonText}>{t('group.deleteTitle').toUpperCase()}</Text>
        </Pressable>
      </View>

      <Modal
        visible={showImport}
        transparent
        animationType="none"
        onRequestClose={() => setShowImport(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('importExport.importJson')}</Text>
            <TextInput
              accessibilityLabel={t('importExport.importJson')}
              style={[styles.input, { minHeight: 120 }]}
              value={importText}
              onChangeText={setImportText}
              multiline
              placeholder="{}"
              placeholderTextColor={theme.colors.inkSecondary}
            />
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.cancel')}
                onPress={() => setShowImport(false)}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>{t('common.cancel').toUpperCase()}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.import')}
                onPress={() => {
                  void doImportJson();
                }}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>{t('common.import').toUpperCase()}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={confirmDeleteGroup}
        transparent
        animationType="none"
        onRequestClose={() => setConfirmDeleteGroup(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('group.deleteTitle')}</Text>
            <Text style={styles.body}>{t('group.deleteMessage')}</Text>
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.cancel')}
                onPress={() => setConfirmDeleteGroup(false)}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>{t('common.cancel').toUpperCase()}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.delete')}
                onPress={() => {
                  void deleteGroup(group.id);
                  setConfirmDeleteGroup(false);
                  router.replace('/');
                }}
                style={styles.dangerButton}
              >
                <Text style={styles.dangerButtonText}>{t('common.delete').toUpperCase()}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <View testID="screen-content-end" style={{ height: 1 }} />
    </ScrollView>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, font } = theme;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.paper },
    container: {
      padding: 20,
      gap: 16,
      maxWidth: 560,
      width: '100%',
      alignSelf: 'center',
      paddingBottom: 40,
    },
    title: { fontFamily: font.display, fontSize: 32, color: colors.ink },
    card: {
      backgroundColor: colors.ticket,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 8,
      padding: 16,
      gap: 10,
    },
    sectionLabel: {
      fontFamily: font.mono,
      fontSize: 12,
      color: colors.inkSecondary,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    body: { fontFamily: font.body, fontSize: 15, color: colors.ink },
    muted: { fontFamily: font.body, fontSize: 14, color: colors.inkSecondary },
    label: {
      fontFamily: font.mono,
      fontSize: 12,
      color: colors.inkSecondary,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: 48,
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
      paddingVertical: 8,
    },
    rowSimple: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: 44,
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
      paddingVertical: 8,
    },
    dot: { width: 12, height: 12, borderRadius: 6 },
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
    wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      minHeight: 44,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 4,
      backgroundColor: colors.recess,
      justifyContent: 'center',
    },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontFamily: font.body, fontSize: 14, color: colors.ink },
    chipTextActive: { color: colors.onPrimary },
    primarySmall: {
      minHeight: 44,
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: colors.primary,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primarySmallText: {
      fontFamily: font.mono,
      fontSize: 11,
      color: colors.onPrimary,
      letterSpacing: 0.5,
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
    dangerSmall: {
      minHeight: 44,
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: 'transparent',
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.danger,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dangerSmallText: {
      fontFamily: font.mono,
      fontSize: 11,
      color: colors.dangerText,
      letterSpacing: 0.5,
    },
    dangerButton: {
      minHeight: 48,
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: colors.danger,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dangerButtonText: {
      fontFamily: font.mono,
      fontSize: 13,
      color: colors.onDanger,
      letterSpacing: 1,
    },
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
    modalTitle: { fontFamily: font.display, fontSize: 28, color: colors.ink },
    modalActions: {
      flexDirection: 'row',
      gap: 8,
      justifyContent: 'flex-end',
      marginTop: 8,
      flexWrap: 'wrap',
    },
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
  });
}
