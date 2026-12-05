import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  Platform,
  Image,
} from 'react-native';
import { useGlobalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../src/theme/ThemeContext';
import { useAppStore } from '../../../src/store/appStore';
import { parseAmountToMinor, formatMinor, getCurrency } from '../../../src/domain/currencies';
import { computeSplit } from '../../../src/domain/split';
import { createId, nowIso, todayDate } from '../../../src/domain/id';
import type { SplitMode, Expense, SplitShare } from '../../../src/domain/types';

const CATEGORIES = [
  'food',
  'transport',
  'lodging',
  'groceries',
  'entertainment',
  'shopping',
  'health',
  'other',
] as const;

export default function AddExpenseScreen() {
  const { id, expenseId } = useGlobalSearchParams<{ id: string; expenseId?: string }>();
  const { t, i18n } = useTranslation();
  const { theme } = useTheme();
  const { groups, expensesByGroup, saveExpense, loadGroup } = useAppStore();
  const router = useRouter();
  const group = groups.find((g) => g.id === id);
  const existing = (expensesByGroup[id ?? ''] ?? []).find((e) => e.id === expenseId);

  const [description, setDescription] = useState('');
  const [amountText, setAmountText] = useState('');
  const [currency, setCurrency] = useState(group?.baseCurrency ?? 'USD');
  const [date, setDate] = useState(todayDate());
  const [payerId, setPayerId] = useState('');
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [splitMode, setSplitMode] = useState<SplitMode>('equal');
  const [category, setCategory] = useState<string>('food');
  const [parts, setParts] = useState<Record<string, string>>({});
  const [photoUri, setPhotoUri] = useState<string | undefined>(undefined);
  const [error, setError] = useState('');
  const [initialized, setInitialized] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (id) void loadGroup(id);
  }, [id, loadGroup]);

  useEffect(() => {
    if (!group || initialized) return;
    if (existing) {
      setDescription(existing.description);
      const cur = getCurrency(existing.currency);
      const divisor = Math.pow(10, cur.decimals);
      const abs = Math.abs(existing.amountMinor);
      const whole = Math.floor(abs / divisor);
      const frac = String(abs % divisor).padStart(cur.decimals, '0');
      setAmountText(cur.decimals === 0 ? String(whole) : `${whole}.${frac}`);
      setCurrency(existing.currency);
      setDate(existing.date);
      setPayerId(existing.payerId);
      setParticipantIds(existing.participantIds);
      setSplitMode(existing.splitMode);
      setCategory(existing.category);
      setPhotoUri(existing.photoUri);
      const p: Record<string, string> = {};
      for (const s of existing.shares) {
        if (s.value === undefined) continue;
        if (existing.splitMode === 'amounts') {
          const d = Math.pow(10, cur.decimals);
          const a = Math.abs(s.value);
          p[s.memberId] =
            cur.decimals === 0
              ? String(a)
              : `${Math.floor(a / d)}.${String(a % d).padStart(cur.decimals, '0')}`;
        } else if (existing.splitMode === 'percentages') {
          p[s.memberId] = String(s.value / 100);
        } else {
          p[s.memberId] = String(s.value);
        }
      }
      setParts(p);
      setInitialized(true);
      return;
    }
    setCurrency((c) => c || group.baseCurrency);
    if (!payerId && group.members[0]) setPayerId(group.members[0].id);
    if (participantIds.length === 0) setParticipantIds(group.members.map((m) => m.id));
    setInitialized(true);
  }, [group, existing, initialized, payerId, participantIds.length]);

  const styles = useMemo(() => makeStyles(theme), [theme]);
  const locale = i18n.language;
  if (!group)
    return (
      <View style={styles.safe}>
        <Text style={styles.muted}>{t('errors.notFound')}</Text>
      </View>
    );

  const amountMinor = parseAmountToMinor(amountText, currency);
  const shares: SplitShare[] = participantIds.map((pid) => {
    const raw = parts[pid] ?? '';
    if (splitMode === 'amounts') {
      const v = parseAmountToMinor(raw, currency);
      return { memberId: pid, value: v ?? 0 };
    }
    if (splitMode === 'percentages') {
      const n = Number(raw.replace(',', '.'));
      return { memberId: pid, value: Number.isFinite(n) ? Math.round(n * 100) : 0 };
    }
    if (splitMode === 'parts') {
      const n = parseInt(raw || '1', 10);
      return { memberId: pid, value: Number.isFinite(n) && n >= 0 ? n : 0 };
    }
    return { memberId: pid };
  });

  let preview: { memberId: string; amount: number }[] = [];
  let previewError = '';
  if (amountMinor && amountMinor > 0 && participantIds.length > 0) {
    try {
      const r = computeSplit(
        amountMinor,
        participantIds,
        splitMode,
        shares,
        group.members.map((m) => m.id),
      );
      preview = participantIds.map((pid) => ({ memberId: pid, amount: r.perMember[pid] ?? 0 }));
    } catch (e) {
      previewError = e instanceof Error ? e.message : String(e);
    }
  }

  const toggleParticipant = (pid: string) => {
    setParticipantIds((prev) =>
      prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid],
    );
  };

  const pickPhotoNative = async () => {
    const ImagePicker = await import('expo-image-picker');
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const onWebFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoUri(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const onSave = async () => {
    setError('');
    if (!description.trim()) {
      setError(t('expense.descriptionRequired'));
      return;
    }
    if (!amountMinor || amountMinor <= 0) {
      setError(t('expense.amountRequired'));
      return;
    }
    if (participantIds.length === 0) {
      setError(t('expense.participantRequired'));
      return;
    }
    try {
      computeSplit(
        amountMinor,
        participantIds,
        splitMode,
        shares,
        group.members.map((m) => m.id),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return;
    }
    const ts = nowIso();
    const expense: Expense = {
      id: existing?.id ?? createId(),
      groupId: group.id,
      description: description.trim(),
      amountMinor,
      currency,
      date,
      payerId,
      participantIds,
      splitMode,
      shares,
      category,
      photoUri,
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
    };
    await saveExpense(expense);
    router.push(`/group/${group.id}`);
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.safe}
      contentContainerStyle={[styles.container, { paddingTop: 32 }]}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title} testID="screen-content-start">
        {existing ? t('expense.editTitle') : t('expense.new')}
      </Text>

      <Text style={styles.label}>{t('expense.description')}</Text>
      <TextInput
        accessibilityLabel={t('expense.description')}
        style={styles.input}
        value={description}
        onChangeText={setDescription}
        placeholder={t('expense.description')}
        placeholderTextColor={theme.colors.inkSecondary}
      />

      <Text style={styles.label}>
        {t('expense.amount')} ({currency})
      </Text>
      <TextInput
        accessibilityLabel={t('expense.amount')}
        style={styles.input}
        value={amountText}
        onChangeText={setAmountText}
        placeholder={getCurrency(currency).decimals === 0 ? '0' : '0.00'}
        placeholderTextColor={theme.colors.inkSecondary}
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>{t('common.currency')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[group.baseCurrency, 'USD', 'EUR', 'BRL', 'GBP', 'JPY']
            .filter((v, i, a) => a.indexOf(v) === i)
            .map((c) => (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityLabel={c}
                accessibilityState={{ selected: currency === c }}
                onPress={() => setCurrency(c)}
                style={[styles.chip, currency === c && styles.chipActive]}
              >
                <Text style={[styles.chipText, currency === c && styles.chipTextActive]}>{c}</Text>
              </Pressable>
            ))}
        </View>
      </ScrollView>

      <Text style={styles.label}>{t('common.date')}</Text>
      <TextInput
        accessibilityLabel={t('common.date')}
        style={styles.input}
        value={date}
        onChangeText={setDate}
        placeholder="YYYY-MM-DD"
        placeholderTextColor={theme.colors.inkSecondary}
      />

      <Text style={styles.label}>{t('common.category')}</Text>
      <View style={styles.wrapRow}>
        {CATEGORIES.map((cat) => (
          <Pressable
            key={cat}
            accessibilityRole="button"
            accessibilityLabel={t(`categories.${cat}`)}
            accessibilityState={{ selected: category === cat }}
            onPress={() => setCategory(cat)}
            style={[styles.chip, category === cat && styles.chipActive]}
          >
            <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>
              {t(`categories.${cat}`)}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>{t('expense.paidBy')}</Text>
      <View style={styles.wrapRow}>
        {group.members.map((m) => (
          <Pressable
            key={m.id}
            accessibilityRole="button"
            accessibilityLabel={m.name}
            accessibilityState={{ selected: payerId === m.id }}
            onPress={() => setPayerId(m.id)}
            style={[styles.chip, payerId === m.id && styles.chipActive]}
          >
            <Text style={[styles.chipText, payerId === m.id && styles.chipTextActive]}>
              {m.name}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>{t('expense.participants')}</Text>
      <View style={styles.wrapRow}>
        {group.members.map((m) => {
          const active = participantIds.includes(m.id);
          return (
            <Pressable
              key={m.id}
              accessibilityRole="checkbox"
              accessibilityLabel={m.name}
              accessibilityState={{ checked: active }}
              onPress={() => toggleParticipant(m.id)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{m.name}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>{t('expense.splitMode')}</Text>
      <View style={styles.wrapRow}>
        {(['equal', 'parts', 'amounts', 'percentages'] as SplitMode[]).map((mode) => (
          <Pressable
            key={mode}
            accessibilityRole="button"
            accessibilityLabel={t(`expense.${mode}`)}
            accessibilityState={{ selected: splitMode === mode }}
            onPress={() => setSplitMode(mode)}
            style={[styles.chip, splitMode === mode && styles.chipActive]}
          >
            <Text style={[styles.chipText, splitMode === mode && styles.chipTextActive]}>
              {t(`expense.${mode}`)}
            </Text>
          </Pressable>
        ))}
      </View>

      {splitMode !== 'equal' && (
        <View style={styles.card}>
          {participantIds.map((pid) => {
            const member = group.members.find((m) => m.id === pid);
            return (
              <View key={pid} style={styles.splitRow}>
                <Text style={styles.memberName}>{member?.name ?? pid}</Text>
                <TextInput
                  accessibilityLabel={`${member?.name ?? pid} ${splitMode}`}
                  style={styles.smallInput}
                  value={parts[pid] ?? ''}
                  onChangeText={(v) => setParts((p) => ({ ...p, [pid]: v }))}
                  keyboardType="decimal-pad"
                  placeholder={
                    splitMode === 'percentages' ? '0' : splitMode === 'parts' ? '1' : '0.00'
                  }
                  placeholderTextColor={theme.colors.inkSecondary}
                />
              </View>
            );
          })}
        </View>
      )}

      <Text style={styles.label}>{t('expense.receiptPhoto')}</Text>
      {Platform.OS === 'web' ? (
        <View style={styles.photoBox}>
          {photoUri ? (
            <Image
              source={{ uri: photoUri }}
              style={styles.photoPreview}
              accessibilityLabel={t('a11y.receiptPhoto')}
            />
          ) : null}
          {React.createElement('input', {
            ref: (el: HTMLInputElement | null) => {
              fileInputRef.current = el;
            },
            type: 'file',
            accept: 'image/*',
            'aria-label': t('expense.receiptPhoto'),
            onChange: onWebFileChange,
            style: {
              fontFamily: theme.font.body,
              fontSize: 14,
              color: theme.colors.ink,
              marginTop: 8,
            },
          })}
          {photoUri ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('expense.removePhoto')}
              onPress={() => setPhotoUri(undefined)}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>
                {t('expense.removePhoto').toUpperCase()}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View style={styles.photoBox}>
          {photoUri ? (
            <Image
              source={{ uri: photoUri }}
              style={styles.photoPreview}
              accessibilityLabel={t('a11y.receiptPhoto')}
            />
          ) : null}
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('expense.addPhoto')}
              onPress={() => {
                void pickPhotoNative();
              }}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>
                {(photoUri ? t('expense.changePhoto') : t('expense.addPhoto')).toUpperCase()}
              </Text>
            </Pressable>
            {photoUri ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('expense.removePhoto')}
                onPress={() => setPhotoUri(undefined)}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>
                  {t('expense.removePhoto').toUpperCase()}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t('expense.preview')}</Text>
        {previewError ? <Text style={styles.error}>{previewError}</Text> : null}
        {preview.map((p) => {
          const member = group.members.find((m) => m.id === p.memberId);
          return (
            <View key={p.memberId} style={styles.splitRow}>
              <Text style={styles.memberName}>{member?.name ?? p.memberId}</Text>
              <Text style={styles.mono}>{formatMinor(p.amount, currency, locale)}</Text>
            </View>
          );
        })}
        {preview.length === 0 && <Text style={styles.muted}>{t('common.none')}</Text>}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.save')}
        onPress={() => {
          void onSave();
        }}
        style={styles.primaryButton}
      >
        <Text style={styles.primaryButtonText}>{t('common.save').toUpperCase()}</Text>
      </Pressable>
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
      gap: 10,
      maxWidth: 560,
      width: '100%',
      alignSelf: 'center',
      paddingBottom: 40,
    },
    title: { fontFamily: font.display, fontSize: 32, color: colors.ink, marginBottom: 8 },
    label: {
      fontFamily: font.mono,
      fontSize: 12,
      color: colors.inkSecondary,
      textTransform: 'uppercase',
      letterSpacing: 1,
      marginTop: 4,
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
      backgroundColor: colors.ticket,
    },
    smallInput: {
      minHeight: 44,
      minWidth: 90,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 4,
      paddingHorizontal: 10,
      fontFamily: font.mono,
      fontSize: 15,
      color: colors.ink,
      backgroundColor: colors.paper,
      textAlign: 'right',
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
    card: {
      backgroundColor: colors.ticket,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 8,
      padding: 14,
      gap: 8,
    },
    sectionLabel: {
      fontFamily: font.mono,
      fontSize: 12,
      color: colors.inkSecondary,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    splitRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      minHeight: 44,
      gap: 8,
    },
    memberName: { fontFamily: font.body, fontSize: 15, color: colors.ink, flex: 1 },
    mono: { fontFamily: font.mono, fontSize: 15, color: colors.ink },
    muted: { fontFamily: font.body, fontSize: 14, color: colors.inkSecondary },
    error: { fontFamily: font.body, fontSize: 14, color: colors.oweText },
    primaryButton: {
      minHeight: 48,
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: colors.primary,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
    },
    primaryButtonText: {
      fontFamily: font.mono,
      fontSize: 13,
      color: colors.onPrimary,
      letterSpacing: 1,
    },
    secondaryButton: {
      minHeight: 44,
      paddingVertical: 10,
      paddingHorizontal: 14,
      backgroundColor: 'transparent',
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'flex-start',
    },
    secondaryButtonText: {
      fontFamily: font.mono,
      fontSize: 12,
      color: colors.ink,
      letterSpacing: 0.5,
    },
    photoBox: { gap: 8 },
    photoPreview: {
      width: '100%',
      maxWidth: 320,
      height: 200,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.recess,
    },
  });
}
