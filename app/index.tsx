import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, TextInput, ScrollView, Modal, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../src/theme/ThemeContext';
import { MEMBER_PIN_COLORS } from '../src/theme/theme';
import { LanguageSelector } from '../src/components/LanguageSelector';
import { AvatarTag } from '../src/components/AvatarTag';
import { RouteBadge, type BadgeTone } from '../src/components/RouteBadge';
import { SkeletonCard } from '../src/components/SkeletonCard';
import { useAppStore } from '../src/store/appStore';
import { computeBalances } from '../src/domain/balances';
import { formatMinor } from '../src/domain/currencies';
import { parseNotebook } from '../src/domain/exportImport';
import type { AppLanguage } from '../src/i18n';
import type { Expense, Group, GroupRates, SettlementPayment } from '../src/domain/types';

interface DraftMember {
  name: string;
  color: string;
  pixKey: string;
}

function makeInitialMembers(): DraftMember[] {
  return [
    { name: '', color: MEMBER_PIN_COLORS[0], pixKey: '' },
    { name: '', color: MEMBER_PIN_COLORS[1], pixKey: '' },
  ];
}

function formatDateRange(start?: string, end?: string): string {
  if (start && end) return `${start} – ${end}`;
  if (start) return start;
  if (end) return end;
  return '';
}

function computeTripBadge(
  group: Group,
  expenses: Expense[],
  settlements: SettlementPayment[],
  rates: GroupRates,
  locale: string,
  t: (k: string) => string,
): { label: string; tone: BadgeTone; totalMinor: number } {
  if (expenses.length === 0) {
    return { label: t('trips.planned'), tone: 'neutral', totalMinor: 0 };
  }
  const result = computeBalances(group, expenses, settlements, rates);
  const myBalance = result.balances[0]?.netMinor ?? 0;
  const allZero = result.balances.every((b) => b.netMinor === 0);
  if (allZero) {
    return { label: t('trips.allGood'), tone: 'settled', totalMinor: result.totalBaseMinor };
  }
  if (myBalance > 0) {
    return {
      label: `${t('group.receives')} ${formatMinor(myBalance, group.baseCurrency, locale)}`,
      tone: 'receive',
      totalMinor: result.totalBaseMinor,
    };
  }
  if (myBalance < 0) {
    return {
      label: `${t('group.owes')} ${formatMinor(Math.abs(myBalance), group.baseCurrency, locale)}`,
      tone: 'owe',
      totalMinor: result.totalBaseMinor,
    };
  }
  return { label: t('group.settled'), tone: 'settled', totalMinor: result.totalBaseMinor };
}

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const { theme, preference, setPreference } = useTheme();
  const {
    groups,
    ready,
    expensesByGroup,
    settlementsByGroup,
    ratesByGroup,
    createGroup,
    importNotebook,
  } = useAppStore();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [baseCurrency, setBaseCurrency] = useState('BRL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [members, setMembers] = useState<DraftMember[]>(makeInitialMembers);
  const [error, setError] = useState('');

  const [showImport, setShowImport] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [importError, setImportError] = useState('');

  const styles = useMemo(() => makeStyles(theme), [theme]);
  const locale = i18n.language;

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.baseCurrency.toLowerCase().includes(q) ||
        (g.startDate ?? '').toLowerCase().includes(q) ||
        (g.endDate ?? '').toLowerCase().includes(q),
    );
  }, [groups, search]);

  const onCreate = async () => {
    const trimmed = name.trim();
    const cleaned = members
      .map((m) => ({ name: m.name.trim(), color: m.color, pixKey: m.pixKey.trim() || undefined }))
      .filter((m) => m.name.length > 0);
    if (!trimmed) {
      setError(t('expense.descriptionRequired'));
      return;
    }
    if (cleaned.length < 2) {
      setError(t('members.minMembers'));
      return;
    }
    if (cleaned.length > 30) {
      setError(t('members.maxMembers'));
      return;
    }
    const group = await createGroup(trimmed, baseCurrency, cleaned, {
      startDate: startDate.trim() || undefined,
      endDate: endDate.trim() || undefined,
    });
    setShowCreate(false);
    setName('');
    setStartDate('');
    setEndDate('');
    setMembers(makeInitialMembers());
    setError('');
    router.push(`/group/${group.id}`);
  };

  const onImport = async () => {
    setImportError('');
    const parsed = parseNotebook(importJson);
    if (!parsed.ok) {
      setImportError(parsed.error);
      return;
    }
    await importNotebook({
      group: parsed.notebook.group,
      expenses: parsed.notebook.expenses,
      settlements: parsed.notebook.settlements,
      rates: parsed.notebook.rates,
    });
    setShowImport(false);
    setImportJson('');
    router.push(`/group/${parsed.notebook.group.id}`);
  };

  const changeLang = (code: AppLanguage) => {
    void i18n.changeLanguage(code);
  };

  const cycleMemberColor = (idx: number) => {
    setMembers((prev) =>
      prev.map((m, i) => {
        if (i !== idx) return m;
        const curIdx = MEMBER_PIN_COLORS.indexOf(m.color as (typeof MEMBER_PIN_COLORS)[number]);
        const nextColor = MEMBER_PIN_COLORS[(curIdx + 1) % MEMBER_PIN_COLORS.length];
        return { ...m, color: nextColor };
      }),
    );
  };

  const addDraftMember = () => {
    if (members.length >= 30) return;
    setMembers((prev) => [
      ...prev,
      { name: '', color: MEMBER_PIN_COLORS[prev.length % MEMBER_PIN_COLORS.length], pixKey: '' },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.container}
      >
        {!ready ? (
          <View style={styles.stack}>
            <SkeletonCard lines={3} />
            <SkeletonCard lines={2} />
          </View>
        ) : groups.length === 0 ? (
          <View style={styles.stack}>
            <View style={styles.brandBar}>
              <View style={styles.brandLeft}>
                <View style={styles.brandMark}>
                  <Text style={styles.brandMarkText}>F</Text>
                </View>
                <Text style={styles.brandName}>{t('app.name')}</Text>
              </View>
              <RouteBadge label={t('onboarding.badge')} tone="neutral" showPrefix={false} />
            </View>

            <View style={styles.heroCard}>
              <View style={styles.heroAccentBar} />
              <Text style={styles.sectionLabel}>{t('onboarding.eyebrow')}</Text>
              <Text style={styles.heroHeadline}>{t('onboarding.headline')}</Text>
              <Text style={styles.muted}>{t('onboarding.subtitle')}</Text>
              <View style={styles.miniRoute} accessibilityElementsHidden>
                <AvatarTag name="Eu" color={MEMBER_PIN_COLORS[0]} size={30} />
                <View style={styles.miniDashed} />
                <AvatarTag name="Ana" color={MEMBER_PIN_COLORS[1]} size={30} />
                <View style={styles.miniDashed} />
                <AvatarTag name="Bruno" color={MEMBER_PIN_COLORS[2]} size={30} />
                <View style={styles.miniDashed} />
                <RouteBadge label={t('group.settled')} tone="settled" />
              </View>
            </View>

            <View style={styles.card}>
              <LanguageSelector
                value={i18n.language}
                onChange={changeLang}
                label={t('language.choose')}
              />
              <View style={styles.themeRow}>
                {(['light', 'dark'] as const).map((mode) => {
                  const active =
                    preference === mode || (preference === 'system' && theme.mode === mode);
                  return (
                    <Pressable
                      key={mode}
                      accessibilityRole="button"
                      accessibilityLabel={t(
                        mode === 'light' ? 'settings.themeLight' : 'settings.themeDark',
                      )}
                      accessibilityState={{ selected: active }}
                      onPress={() => setPreference(mode)}
                      style={[styles.themeChip, active && styles.themeChipActive]}
                    >
                      <Text style={[styles.themeChipText, active && styles.themeChipTextActive]}>
                        {t(mode === 'light' ? 'settings.themeLight' : 'settings.themeDark')}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('onboarding.createGroup')}
                onPress={() => setShowCreate(true)}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>{t('onboarding.createGroup')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('onboarding.importGroup')}
                onPress={() => {
                  setImportError('');
                  setShowImport(true);
                }}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>{t('onboarding.importGroup')}</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.stack}>
            <View style={styles.listHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.pageTitle}>{t('trips.title')}</Text>
                <Text style={styles.muted}>{t('trips.subtitle', { count: groups.length })}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('group.new')}
                onPress={() => setShowCreate(true)}
                style={styles.newPillButton}
              >
                <Text style={styles.newPillText}>{t('trips.newButton')}</Text>
              </Pressable>
            </View>

            <TextInput
              accessibilityLabel={t('common.search')}
              value={search}
              onChangeText={setSearch}
              placeholder={t('trips.searchPlaceholder')}
              placeholderTextColor={theme.colors.muted}
              style={styles.searchInput}
            />

            {filteredGroups.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.emptyTitle}>{t('trips.noMatches')}</Text>
                <Text style={styles.muted}>{t('trips.noMatchesHint')}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('trips.clearSearch')}
                  onPress={() => setSearch('')}
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>{t('trips.clearSearch')}</Text>
                </Pressable>
              </View>
            ) : (
              filteredGroups.map((g) => {
                const exps = expensesByGroup[g.id] ?? [];
                const sets = settlementsByGroup[g.id] ?? [];
                const rts = ratesByGroup[g.id] ?? {};
                const info = computeTripBadge(g, exps, sets, rts, locale, (k) => t(k));
                const dateRange = formatDateRange(g.startDate, g.endDate);
                return (
                  <Pressable
                    key={g.id}
                    accessibilityRole="button"
                    accessibilityLabel={g.name}
                    onPress={() => router.push(`/group/${g.id}`)}
                    style={({ pressed }) => [styles.tripCard, pressed && { opacity: 0.94 }]}
                  >
                    <View style={styles.tripMetaRow}>
                      <Text style={styles.metaMono} numberOfLines={1}>
                        {dateRange ? `${dateRange} · ${g.baseCurrency}` : g.baseCurrency}
                      </Text>
                      <RouteBadge label={info.label} tone={info.tone} />
                    </View>
                    <Text style={styles.tripName}>{g.name}</Text>
                    <Text style={styles.muted}>
                      {exps.length === 0
                        ? t('group.noExpenses')
                        : `${t('group.expenseCount', { count: exps.length })} · ${t('group.total').toLowerCase()} ${formatMinor(info.totalMinor, g.baseCurrency, locale)}`}
                    </Text>
                    <View style={styles.tripFooter}>
                      <View style={styles.pinCluster}>
                        {g.members.slice(0, 5).map((m, i) => (
                          <View key={m.id} style={i > 0 ? { marginLeft: -8 } : undefined}>
                            <AvatarTag name={m.name} color={m.color} size={28} />
                          </View>
                        ))}
                      </View>
                      <Text style={styles.openRoute}>{t('trips.openRoute')}</Text>
                    </View>
                  </Pressable>
                );
              })
            )}

            <View style={styles.card}>
              <LanguageSelector
                value={i18n.language}
                onChange={changeLang}
                label={t('language.choose')}
              />
              <View style={styles.themeRow}>
                {(['light', 'dark'] as const).map((mode) => {
                  const active =
                    preference === mode || (preference === 'system' && theme.mode === mode);
                  return (
                    <Pressable
                      key={mode}
                      accessibilityRole="button"
                      accessibilityLabel={t(
                        mode === 'light' ? 'settings.themeLight' : 'settings.themeDark',
                      )}
                      accessibilityState={{ selected: active }}
                      onPress={() => setPreference(mode)}
                      style={[styles.themeChip, active && styles.themeChipActive]}
                    >
                      <Text style={[styles.themeChipText, active && styles.themeChipTextActive]}>
                        {t(mode === 'light' ? 'settings.themeLight' : 'settings.themeDark')}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={showCreate}
        transparent
        animationType="none"
        onRequestClose={() => setShowCreate(false)}
      >
        <View style={styles.modalOverlay}>
          <ScrollView
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>{t('group.new')}</Text>
              <Text style={styles.label}>{t('group.name')}</Text>
              <TextInput
                accessibilityLabel={t('group.name')}
                value={name}
                onChangeText={setName}
                style={styles.input}
                placeholder={t('group.name')}
                placeholderTextColor={theme.colors.muted}
              />

              <Text style={styles.label}>{t('group.baseCurrency')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {['BRL', 'USD', 'EUR', 'GBP', 'JPY', 'ARS', 'MXN'].map((c) => (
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
                          baseCurrency === c && styles.smallChipTextActive,
                        ]}
                      >
                        {c}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>

              <View style={styles.dateRow}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.label}>{t('group.startDate')}</Text>
                  <TextInput
                    accessibilityLabel={t('group.startDate')}
                    value={startDate}
                    onChangeText={setStartDate}
                    style={styles.input}
                    placeholder="2026-12-12"
                    placeholderTextColor={theme.colors.muted}
                  />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.label}>{t('group.endDate')}</Text>
                  <TextInput
                    accessibilityLabel={t('group.endDate')}
                    value={endDate}
                    onChangeText={setEndDate}
                    style={styles.input}
                    placeholder="2026-12-18"
                    placeholderTextColor={theme.colors.muted}
                  />
                </View>
              </View>

              <Text style={styles.label}>{t('group.members')}</Text>
              {members.map((m, idx) => (
                <View key={idx} style={styles.memberDraftRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${t('members.color')} ${idx + 1}`}
                    onPress={() => cycleMemberColor(idx)}
                    style={[styles.colorDot, { backgroundColor: m.color }]}
                  />
                  <TextInput
                    accessibilityLabel={`${t('group.memberName')} ${idx + 1}`}
                    value={m.name}
                    onChangeText={(v) => {
                      setMembers((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, name: v } : item)),
                      );
                    }}
                    style={[styles.input, { flex: 1 }]}
                    placeholder={`${t('group.memberName')} ${idx + 1}`}
                    placeholderTextColor={theme.colors.muted}
                  />
                </View>
              ))}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('group.addMember')}
                onPress={addDraftMember}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>{t('group.addMember')}</Text>
              </Pressable>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <View style={styles.modalActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.cancel')}
                  onPress={() => setShowCreate(false)}
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>{t('common.cancel')}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.save')}
                  onPress={() => {
                    void onCreate();
                  }}
                  style={styles.primaryButton}
                >
                  <Text style={styles.primaryButtonText}>{t('common.save')}</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={showImport}
        transparent
        animationType="none"
        onRequestClose={() => setShowImport(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('onboarding.importGroup')}</Text>
            <TextInput
              accessibilityLabel={t('onboarding.importGroup')}
              style={[styles.input, { minHeight: 120, textAlignVertical: 'top' }]}
              value={importJson}
              onChangeText={setImportJson}
              multiline
              placeholder="{}"
              placeholderTextColor={theme.colors.muted}
            />
            {importError ? <Text style={styles.error}>{importError}</Text> : null}
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.cancel')}
                onPress={() => setShowImport(false)}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>{t('common.cancel')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.import')}
                onPress={() => {
                  void onImport();
                }}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>{t('common.import')}</Text>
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
    safe: { flex: 1, backgroundColor: colors.bg },
    container: {
      padding: 20,
      paddingTop: 24,
      paddingBottom: 40,
      maxWidth: 540,
      width: '100%',
      alignSelf: 'center',
    },
    stack: { gap: 16 },
    brandBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    brandLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    brandMark: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandMarkText: { fontFamily: font.display, fontSize: 18, color: colors.onAccent },
    brandName: { fontFamily: font.display, fontSize: 20, color: colors.ink },
    heroCard: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderWidth: 1,
      borderRadius: 20,
      padding: 20,
      gap: 12,
      overflow: 'hidden',
    },
    heroAccentBar: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 4,
      backgroundColor: colors.accent,
    },
    heroHeadline: {
      fontFamily: font.display,
      fontSize: 30,
      lineHeight: 35,
      color: colors.ink,
    },
    miniRoute: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 6,
      flexWrap: 'wrap',
    },
    miniDashed: {
      flex: 1,
      minWidth: 16,
      height: 0,
      borderTopWidth: 2,
      borderStyle: 'dashed',
      borderTopColor: colors.route,
    },
    listHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    pageTitle: { fontFamily: font.display, fontSize: 30, color: colors.ink },
    newPillButton: {
      minHeight: 44,
      paddingHorizontal: 18,
      borderRadius: 14,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    newPillText: { fontFamily: font.bodyBold, fontSize: 14, color: colors.onAccent },
    searchInput: {
      minHeight: 48,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.line,
      backgroundColor: colors.surface,
      paddingHorizontal: 16,
      fontFamily: font.body,
      fontSize: 15,
      color: colors.ink,
    },
    tripCard: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderWidth: 1,
      borderRadius: 20,
      padding: 18,
      gap: 10,
    },
    tripMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    metaMono: {
      fontFamily: font.mono,
      fontSize: 12,
      color: colors.muted,
      flexShrink: 1,
    },
    tripName: { fontFamily: font.display, fontSize: 22, color: colors.ink },
    tripFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 4,
    },
    pinCluster: { flexDirection: 'row', alignItems: 'center' },
    openRoute: { fontFamily: font.monoSemiBold, fontSize: 12, color: colors.accent },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderWidth: 1,
      borderRadius: 20,
      padding: 18,
      gap: 12,
    },
    sectionLabel: {
      fontFamily: font.monoSemiBold,
      fontSize: 11,
      color: colors.muted,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    themeRow: { flexDirection: 'row', gap: 8 },
    themeChip: {
      flex: 1,
      minHeight: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.line,
      backgroundColor: colors.recess,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 12,
    },
    themeChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
    themeChipText: { fontFamily: font.bodySemiBold, fontSize: 13, color: colors.ink },
    themeChipTextActive: { color: colors.onAccent },
    actions: { gap: 10 },
    primaryButton: {
      minHeight: 50,
      paddingVertical: 12,
      paddingHorizontal: 20,
      backgroundColor: colors.accent,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryButtonText: {
      fontFamily: font.bodyBold,
      fontSize: 15,
      color: colors.onAccent,
    },
    secondaryButton: {
      minHeight: 48,
      paddingVertical: 12,
      paddingHorizontal: 18,
      backgroundColor: colors.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryButtonText: {
      fontFamily: font.bodySemiBold,
      fontSize: 14,
      color: colors.ink,
    },
    muted: { fontFamily: font.body, fontSize: 14, color: colors.muted },
    emptyTitle: { fontFamily: font.display, fontSize: 18, color: colors.ink },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(20, 16, 31, 0.55)',
      justifyContent: 'center',
      padding: 20,
    },
    modalScroll: {
      flexGrow: 1,
      justifyContent: 'center',
    },
    modalCard: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.line,
      padding: 20,
      gap: 10,
      maxWidth: 520,
      width: '100%',
      alignSelf: 'center',
    },
    modalTitle: { fontFamily: font.display, fontSize: 24, color: colors.ink, marginBottom: 4 },
    label: {
      fontFamily: font.monoSemiBold,
      fontSize: 11,
      color: colors.muted,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    input: {
      minHeight: 46,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontFamily: font.body,
      fontSize: 15,
      color: colors.ink,
      backgroundColor: colors.bg,
    },
    dateRow: { flexDirection: 'row', gap: 10 },
    memberDraftRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    colorDot: {
      width: 28,
      height: 28,
      borderRadius: 14,
      borderWidth: 2,
      borderColor: colors.surface,
    },
    modalActions: {
      flexDirection: 'row',
      gap: 10,
      justifyContent: 'flex-end',
      marginTop: 8,
      flexWrap: 'wrap',
    },
    error: { fontFamily: font.bodySemiBold, fontSize: 14, color: colors.oweText },
    smallChip: {
      minHeight: 40,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 999,
      backgroundColor: colors.recess,
      justifyContent: 'center',
    },
    smallChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
    smallChipText: { fontFamily: font.monoSemiBold, fontSize: 12, color: colors.ink },
    smallChipTextActive: { color: colors.onAccent },
  });
}
