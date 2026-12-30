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
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGlobalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../src/theme/ThemeContext';
import { useAppStore } from '../../../src/store/appStore';
import { parseAmountToMinor, formatMinor, getCurrency } from '../../../src/domain/currencies';
import { computeSplit } from '../../../src/domain/split';
import { createId, nowIso, todayDate } from '../../../src/domain/id';
import { AvatarTag } from '../../../src/components/AvatarTag';
import { NumericKeypad } from '../../../src/components/NumericKeypad';
import { RouteBadge } from '../../../src/components/RouteBadge';
import { ConfirmModal } from '../../../src/components/ConfirmModal';
import { AddMemberModal } from '../../../src/components/AddMemberModal';
import { Columns } from '../../../src/components/Columns';
import { PressScale } from '../../../src/components/PressScale';
import { useToast } from '../../../src/components/ToastContext';
import { SHELL_MAX_WIDTH } from '../../../src/hooks/useWideLayout';
import type { SplitMode, Expense, SplitShare, Member } from '../../../src/domain/types';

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
  const {
    groups,
    expensesByGroup,
    saveExpense,
    deleteExpense,
    loadGroup,
    rememberSplit,
    lastSplitMode,
    setRememberSplit,
    setLastSplitMode,
  } = useAppStore();
  const router = useRouter();
  const showToast = useToast();
  const [step, setStep] = useState<1 | 2>(1);
  const [addingFor, setAddingFor] = useState<'payer' | 'participants' | null>(null);
  const group = groups.find((g) => g.id === id);
  const existing = (expensesByGroup[id ?? ''] ?? []).find((e) => e.id === expenseId);

  const [description, setDescription] = useState('');
  const [amountText, setAmountText] = useState('');
  const [currency, setCurrency] = useState(group?.baseCurrency ?? 'BRL');
  const [date, setDate] = useState(todayDate());
  const [payerId, setPayerId] = useState('');
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [splitMode, setSplitMode] = useState<SplitMode>(rememberSplit ? lastSplitMode : 'equal');
  const [category, setCategory] = useState<string>('food');
  const [note, setNote] = useState('');
  const [parts, setParts] = useState<Record<string, string>>({});
  const [photoUri, setPhotoUri] = useState<string | undefined>(undefined);
  const [error, setError] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [initializedFor, setInitializedFor] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (id) void loadGroup(id);
  }, [id, loadGroup]);

  useEffect(() => {
    const key = `${id ?? ''}:${expenseId ?? 'new'}`;
    if (!group || initializedFor === key) return;
    setStep(1);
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
      setNote(existing.note ?? '');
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
      setError('');
      setInitializedFor(key);
      return;
    }
    setDescription('');
    setAmountText('');
    setCurrency(group.baseCurrency);
    setDate(todayDate());
    setPayerId(group.members[0]?.id ?? '');
    setParticipantIds(group.members.map((m) => m.id));
    setSplitMode(rememberSplit ? lastSplitMode : 'equal');
    setCategory('food');
    setNote('');
    setParts({});
    setPhotoUri(undefined);
    setError('');
    setInitializedFor(key);
  }, [group, existing, expenseId, id, initializedFor, rememberSplit, lastSplitMode]);

  const styles = useMemo(() => makeStyles(theme), [theme]);
  const locale = i18n.language;

  if (!group) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.container}>
          <Text style={styles.muted}>{t('errors.notFound')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const curInfo = getCurrency(currency);
  const decimalSep: ',' | '.' =
    locale.startsWith('pt') || locale.startsWith('es') || currency === 'BRL' ? ',' : '.';

  const onKeypadDigit = (digit: string) => {
    setAmountText((prev) => {
      const normalized = prev.replace(',', '.');
      if (normalized.includes('.')) {
        const [, frac] = normalized.split('.');
        if (frac.length >= curInfo.decimals) return prev;
      }
      if (prev === '0' && digit === '0') return prev;
      if (prev === '0') return digit;
      if (prev.length >= 10) return prev;
      return `${prev}${digit}`;
    });
  };

  const onKeypadDecimal = () => {
    if (curInfo.decimals === 0) return;
    setAmountText((prev) => {
      if (prev.includes('.') || prev.includes(',')) return prev;
      return prev === '' ? `0${decimalSep}` : `${prev}${decimalSep}`;
    });
  };

  const onKeypadBackspace = () => {
    setAmountText((prev) => prev.slice(0, -1));
  };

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
      setStep(1);
      return;
    }
    if (!amountMinor || amountMinor <= 0) {
      setError(t('expense.amountRequired'));
      setStep(1);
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
    if (rememberSplit) {
      setLastSplitMode(splitMode);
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
      note: note.trim() || undefined,
      photoUri,
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
    };
    await saveExpense(expense);
    showToast(t(existing ? 'toast.expenseUpdated' : 'toast.expenseAdded'));
    setInitializedFor(null);
    router.push(`/group/${group.id}`);
  };

  const onConfirmDelete = async () => {
    if (!existing) return;
    await deleteExpense(existing.id, group.id);
    setShowDeleteModal(false);
    showToast(t('toast.expenseDeleted'));
    setInitializedFor(null);
    router.push(`/group/${group.id}`);
  };

  const onMemberAdded = (member: Member) => {
    setParticipantIds((prev) => [...prev, member.id]);
    if (addingFor === 'payer') setPayerId(member.id);
  };

  const addMemberButton = (target: 'payer' | 'participants', section: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('members.addNew')} · ${section}`}
      onPress={() => setAddingFor(target)}
      style={styles.secondarySmall}
    >
      <Text style={styles.secondarySmallText}>{t('members.addNew')}</Text>
    </Pressable>
  );

  const displayAmount =
    amountMinor && amountMinor > 0
      ? formatMinor(amountMinor, currency, locale)
      : formatMinor(0, currency, locale);

  return (
    <SafeAreaView style={styles.safe} edges={['top']} testID="add-expense-screen">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={styles.safe}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('a11y.goBack')}
            onPress={() => router.push(`/group/${group.id}`)}
            style={styles.backButton}
          >
            <Text style={styles.backIcon}>‹</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>{group.name}</Text>
            <Text style={styles.title} testID="screen-content-start">
              {existing ? t('expense.editTitle') : t('expense.new')}
            </Text>
          </View>
          <RouteBadge label={currency} tone="neutral" showPrefix={false} />
        </View>

        <View style={styles.segmentedTrack}>
          {(
            [
              [1, t('expense.stepDetails')],
              [2, t('expense.stepSplit')],
            ] as const
          ).map(([value, label]) => {
            const active = step === value;
            return (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: active }}
                onPress={() => setStep(value)}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {step === 1 ? (
          <Columns
            left={
              <View style={styles.card}>
                <View style={styles.amountHeaderRow}>
                  <Text style={styles.sectionLabel}>{t('expense.amountSection')}</Text>
                  <View style={styles.currencyRow}>
                    {[group.baseCurrency, 'BRL', 'USD', 'EUR', 'GBP', 'JPY']
                      .filter((v, i, a) => a.indexOf(v) === i)
                      .map((c) => (
                        <Pressable
                          key={c}
                          accessibilityRole="button"
                          accessibilityLabel={c}
                          accessibilityState={{ selected: currency === c }}
                          onPress={() => setCurrency(c)}
                          style={[styles.currencyPill, currency === c && styles.currencyPillActive]}
                        >
                          <Text
                            style={[
                              styles.currencyPillText,
                              currency === c && styles.currencyPillTextActive,
                            ]}
                          >
                            {c}
                          </Text>
                        </Pressable>
                      ))}
                  </View>
                </View>

                <View style={styles.amountDisplayBox}>
                  <Text style={styles.amountHero} testID="live-amount-display">
                    {displayAmount}
                  </Text>
                  <TextInput
                    accessibilityLabel={t('expense.amount')}
                    style={styles.amountInlineInput}
                    value={amountText}
                    onChangeText={setAmountText}
                    placeholder={curInfo.decimals === 0 ? '0' : `0${decimalSep}00`}
                    placeholderTextColor={theme.colors.muted}
                    keyboardType="decimal-pad"
                  />
                </View>

                <NumericKeypad
                  decimalSeparator={decimalSep}
                  allowDecimal={curInfo.decimals > 0}
                  onDigit={onKeypadDigit}
                  onDecimal={onKeypadDecimal}
                  onBackspace={onKeypadBackspace}
                  backspaceLabel={t('expense.backspace')}
                />
              </View>
            }
            right={
              <>
                <View style={styles.card}>
                  <Text style={styles.sectionLabel}>{t('expense.description')}</Text>
                  <TextInput
                    accessibilityLabel={t('expense.description')}
                    style={styles.input}
                    value={description}
                    onChangeText={setDescription}
                    placeholder={t('expense.description')}
                    placeholderTextColor={theme.colors.muted}
                  />

                  <Text style={styles.sectionLabel}>{t('common.date')}</Text>
                  <TextInput
                    accessibilityLabel={t('common.date')}
                    style={styles.input}
                    value={date}
                    onChangeText={setDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={theme.colors.muted}
                  />

                  <Text style={styles.sectionLabel}>{t('common.category')}</Text>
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
                </View>

                <View style={styles.card}>
                  <View style={styles.photoHeaderRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.sectionLabel}>{t('expense.receiptPhoto')}</Text>
                      <Text style={styles.muted}>
                        {photoUri ? t('expense.photoAdded') : t('expense.noPhotoYet')}
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        photoUri ? t('expense.changePhoto') : t('expense.attachPhoto')
                      }
                      onPress={() => {
                        if (Platform.OS === 'web') fileInputRef.current?.click();
                        else void pickPhotoNative();
                      }}
                      style={styles.secondarySmall}
                    >
                      <Text style={styles.secondarySmallText}>
                        {photoUri ? t('expense.changePhoto') : t('expense.attachPhoto')}
                      </Text>
                    </Pressable>
                  </View>

                  {photoUri ? (
                    <View style={{ gap: 8 }}>
                      <Image
                        source={{ uri: photoUri }}
                        style={styles.photoPreview}
                        accessibilityLabel={t('a11y.receiptPhoto')}
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('expense.removePhoto')}
                        onPress={() => setPhotoUri(undefined)}
                        style={styles.secondarySmall}
                      >
                        <Text style={styles.secondarySmallText}>{t('expense.removePhoto')}</Text>
                      </Pressable>
                    </View>
                  ) : null}

                  {Platform.OS === 'web'
                    ? React.createElement('input', {
                        ref: (el: HTMLInputElement | null) => {
                          fileInputRef.current = el;
                        },
                        type: 'file',
                        accept: 'image/*',
                        'aria-hidden': true,
                        tabIndex: -1,
                        onChange: onWebFileChange,
                        style: { display: 'none' },
                      })
                    : null}

                  <Text style={[styles.sectionLabel, { marginTop: 6 }]}>{t('common.note')}</Text>
                  <TextInput
                    accessibilityLabel={t('common.note')}
                    style={styles.input}
                    value={note}
                    onChangeText={setNote}
                    placeholder={t('expense.notePlaceholder')}
                    placeholderTextColor={theme.colors.muted}
                  />
                </View>
              </>
            }
          />
        ) : (
          <Columns
            left={
              <View style={styles.card}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionLabel}>{t('expense.paidBy')}</Text>
                  {addMemberButton('payer', t('expense.paidBy'))}
                </View>
                <View style={styles.wrapRow}>
                  {group.members.map((m) => {
                    const active = payerId === m.id;
                    return (
                      <Pressable
                        key={m.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => setPayerId(m.id)}
                        style={[styles.personChip, active && styles.chipActive]}
                      >
                        <AvatarTag name={m.name} color={m.color} size={22} decorative />
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {m.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionLabel}>{t('expense.participants')}</Text>
                  {addMemberButton('participants', t('expense.participants'))}
                </View>
                <View style={styles.wrapRow}>
                  {group.members.map((m) => {
                    const active = participantIds.includes(m.id);
                    return (
                      <Pressable
                        key={m.id}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: active }}
                        aria-checked={active}
                        onPress={() => toggleParticipant(m.id)}
                        style={[styles.personChip, active && styles.chipActive]}
                      >
                        <AvatarTag name={m.name} color={m.color} size={22} decorative />
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {m.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            }
            right={
              <View style={styles.card}>
                <View style={styles.splitHeader}>
                  <Text style={styles.sectionLabel}>{t('expense.splitMode')}</Text>
                  <RouteBadge label={t(`expense.${splitMode}`)} tone="pending" showPrefix={false} />
                </View>

                <View style={styles.segmentedTrack}>
                  {(['equal', 'parts', 'amounts', 'percentages'] as SplitMode[]).map((mode) => {
                    const active = splitMode === mode;
                    return (
                      <Pressable
                        key={mode}
                        accessibilityRole="button"
                        accessibilityLabel={t(`expense.${mode}`)}
                        accessibilityState={{ selected: active }}
                        onPress={() => setSplitMode(mode)}
                        style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                      >
                        <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                          {t(`expense.${mode}`)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {splitMode !== 'equal' && (
                  <View style={styles.splitInputsBox}>
                    {participantIds.map((pid) => {
                      const member = group.members.find((m) => m.id === pid);
                      return (
                        <View key={pid} style={styles.splitRow}>
                          <AvatarTag
                            name={member?.name ?? pid}
                            color={member?.color ?? theme.colors.accent}
                            size={26}
                            showName
                          />
                          <TextInput
                            accessibilityLabel={`${member?.name ?? pid} ${splitMode}`}
                            style={styles.smallInput}
                            value={parts[pid] ?? ''}
                            onChangeText={(v) => setParts((p) => ({ ...p, [pid]: v }))}
                            keyboardType="decimal-pad"
                            placeholder={
                              splitMode === 'percentages'
                                ? '0'
                                : splitMode === 'parts'
                                  ? '1'
                                  : '0.00'
                            }
                            placeholderTextColor={theme.colors.muted}
                          />
                        </View>
                      );
                    })}
                  </View>
                )}

                {previewError ? (
                  <Text style={styles.inlineError} accessibilityRole="alert">
                    {previewError}
                  </Text>
                ) : null}

                <Text style={[styles.sectionLabel, { marginTop: 4 }]}>{t('expense.preview')}</Text>
                {preview.map((p, idx) => {
                  const member = group.members.find((m) => m.id === p.memberId);
                  return (
                    <View
                      key={p.memberId}
                      style={[styles.splitRow, idx > 0 && styles.splitRowBorder]}
                    >
                      <AvatarTag
                        name={member?.name ?? p.memberId}
                        color={member?.color ?? theme.colors.accent}
                        size={26}
                        showName
                      />
                      <Text style={styles.mono}>{formatMinor(p.amount, currency, locale)}</Text>
                    </View>
                  );
                })}
                {preview.length === 0 ? <Text style={styles.muted}>{t('common.none')}</Text> : null}

                <View style={styles.rememberRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rememberTitle}>{t('expense.rememberSplit')}</Text>
                    <Text style={styles.muted}>{t('expense.rememberSplitHint')}</Text>
                  </View>
                  <Switch
                    accessibilityLabel={t('expense.rememberSplit')}
                    value={rememberSplit}
                    onValueChange={setRememberSplit}
                    trackColor={{ false: theme.colors.line, true: theme.colors.accent }}
                    thumbColor={theme.colors.white}
                    // prop exclusiva do react-native-web para o thumb ligado
                    {...{ activeThumbColor: theme.colors.white }}
                  />
                </View>
              </View>
            }
          />
        )}

        {error ? (
          <Text style={styles.inlineError} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}

        {step === 1 ? (
          <PressScale
            accessibilityLabel={t('expense.continue')}
            onPress={() => setStep(2)}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>{t('expense.continue')}</Text>
          </PressScale>
        ) : (
          <PressScale
            accessibilityLabel={t('expense.saveToRoute')}
            onPress={() => {
              void onSave();
            }}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>{t('expense.saveToRoute')}</Text>
          </PressScale>
        )}

        {existing ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('expense.deleteTitle')}
            onPress={() => setShowDeleteModal(true)}
            style={styles.dangerButton}
          >
            <Text style={styles.dangerButtonText}>{t('expense.deleteTitle')}</Text>
          </Pressable>
        ) : null}

        <ConfirmModal
          visible={showDeleteModal}
          title={t('expense.deleteTitle')}
          message={t('expense.deleteMessage')}
          confirmLabel={t('common.delete')}
          cancelLabel={t('common.cancel')}
          destructive
          onCancel={() => setShowDeleteModal(false)}
          onConfirm={() => {
            void onConfirmDelete();
          }}
        />
        <AddMemberModal
          group={group}
          visible={addingFor !== null}
          onClose={() => setAddingFor(null)}
          onAdded={onMemberAdded}
        />
        <View testID="screen-content-end" style={{ height: 1 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, font } = theme;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    container: {
      padding: 20,
      paddingTop: 16,
      gap: 14,
      maxWidth: SHELL_MAX_WIDTH,
      width: '100%',
      alignSelf: 'center',
      paddingBottom: 40,
    },
    headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    backButton: {
      width: 44,
      height: 44,
      borderRadius: 4,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backIcon: {
      fontFamily: font.display,
      fontSize: 24,
      letterSpacing: -0.6,
      color: colors.ink,
      marginTop: -2,
    },
    eyebrow: {
      fontFamily: font.monoSemiBold,
      fontSize: 11,
      color: colors.muted,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    title: { fontFamily: font.display, fontSize: 24, letterSpacing: -0.6, color: colors.ink },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderWidth: 1,
      borderRadius: 4,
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
    amountHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    currencyRow: {
      flex: 1,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'flex-end',
      gap: 6,
    },
    currencyPill: {
      minHeight: 34,
      paddingHorizontal: 12,
      borderRadius: 3,
      borderWidth: 1,
      borderColor: colors.line,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    currencyPillActive: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    currencyPillText: {
      fontFamily: font.monoSemiBold,
      fontVariant: ['tabular-nums'],
      fontSize: 11,
      color: colors.ink,
    },
    currencyPillTextActive: { color: colors.onAccent },
    amountDisplayBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      paddingVertical: 4,
    },
    amountHero: {
      fontFamily: font.display,
      fontSize: 36,
      color: colors.ink,
      letterSpacing: -0.9,
    },
    amountInlineInput: {
      minHeight: 42,
      minWidth: 96,
      maxWidth: 130,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 4,
      paddingHorizontal: 10,
      fontFamily: font.mono,
      fontSize: 14,
      color: colors.ink,
      backgroundColor: colors.bg,
      textAlign: 'right',
    },
    input: {
      minHeight: 46,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 4,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontFamily: font.body,
      fontSize: 15,
      color: colors.ink,
      backgroundColor: colors.bg,
    },
    smallInput: {
      minHeight: 42,
      minWidth: 92,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 4,
      paddingHorizontal: 10,
      fontFamily: font.mono,
      fontSize: 14,
      color: colors.ink,
      backgroundColor: colors.bg,
      textAlign: 'right',
    },
    wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      minHeight: 40,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 3,
      backgroundColor: colors.surface,
      justifyContent: 'center',
    },
    personChip: {
      minHeight: 40,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 3,
      backgroundColor: colors.surface,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
    chipText: { fontFamily: font.bodySemiBold, fontSize: 13, color: colors.ink },
    chipTextActive: { color: colors.onAccent },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    splitHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    segmentedTrack: {
      flexDirection: 'row',
      backgroundColor: colors.recess,
      borderRadius: 4,
      padding: 4,
      gap: 4,
    },
    segmentBtn: {
      flex: 1,
      minHeight: 38,
      borderRadius: 3,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 4,
    },
    segmentBtnActive: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
    },
    segmentText: { fontFamily: font.bodyMedium, fontSize: 12, color: colors.muted },
    segmentTextActive: { fontFamily: font.bodyBold, color: colors.ink },
    splitInputsBox: { gap: 8 },
    splitRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      minHeight: 42,
      paddingVertical: 6,
      gap: 10,
    },
    splitRowBorder: { borderTopWidth: 1, borderTopColor: colors.line },
    mono: {
      fontFamily: font.monoSemiBold,
      fontVariant: ['tabular-nums'],
      fontSize: 14,
      color: colors.ink,
    },
    muted: { fontFamily: font.body, fontSize: 13, color: colors.muted },
    inlineError: {
      fontFamily: font.bodySemiBold,
      fontSize: 13,
      color: colors.oweText,
      backgroundColor: colors.oweSoft,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 4,
    },
    rememberRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.line,
    },
    rememberTitle: { fontFamily: font.bodySemiBold, fontSize: 14, color: colors.ink },
    photoHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    photoPreview: {
      width: '100%',
      maxWidth: 320,
      height: 180,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.line,
      backgroundColor: colors.recess,
    },
    primaryButton: {
      minHeight: 52,
      paddingVertical: 14,
      paddingHorizontal: 20,
      backgroundColor: colors.accent,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryButtonText: { fontFamily: font.bodyBold, fontSize: 15, color: colors.onAccent },
    secondarySmall: {
      minHeight: 40,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.line,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'flex-start',
    },
    secondarySmallText: { fontFamily: font.bodySemiBold, fontSize: 13, color: colors.ink },
    dangerButton: {
      minHeight: 48,
      paddingVertical: 12,
      paddingHorizontal: 18,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.danger,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dangerButtonText: { fontFamily: font.bodyBold, fontSize: 14, color: colors.dangerText },
  });
}
