import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, TextInput, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { MEMBER_PIN_COLORS } from '../theme/theme';
import { useAppStore } from '../store/appStore';
import { createId } from '../domain/id';
import { formatPixOrPhone } from '../domain/masks';
import type { Group, Member } from '../domain/types';
import { AppModal } from './AppModal';
import { PressScale } from './PressScale';
import { useToast } from './ToastContext';
import { makeDialogStyles } from './dialogStyles';

interface AddMemberModalProps {
  group: Group;
  visible: boolean;
  onClose: () => void;
  onAdded?: (member: Member) => void;
}

export function AddMemberModal({ group, visible, onClose, onAdded }: AddMemberModalProps) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { updateGroup } = useAppStore();
  const showToast = useToast();
  const styles = useMemo(() => makeDialogStyles(theme), [theme]);
  const [name, setName] = useState('');
  const [pixKey, setPixKey] = useState('');
  const [color, setColor] = useState<string | null>(null);
  const [error, setError] = useState('');
  const selected = color ?? MEMBER_PIN_COLORS[group.members.length % MEMBER_PIN_COLORS.length];

  const close = () => {
    setName('');
    setPixKey('');
    setColor(null);
    setError('');
    onClose();
  };

  const submit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('members.nameRequired'));
      return;
    }
    if (group.members.some((m) => m.name.toLowerCase() === trimmed.toLowerCase())) {
      setError(t('members.duplicateName'));
      return;
    }
    if (group.members.length >= 30) {
      setError(t('members.maxMembers'));
      return;
    }
    const key = formatPixOrPhone(pixKey).trim();
    const member: Member = {
      id: createId(),
      name: trimmed,
      color: selected,
      ...(key ? { pixKey: key } : {}),
    };
    await updateGroup({ ...group, members: [...group.members, member] });
    onAdded?.(member);
    showToast(t('toast.memberAdded'));
    close();
  };

  return (
    <AppModal label={t('members.addTitle')} visible={visible} onClose={close}>
      <Text style={styles.title}>{t('members.addTitle')}</Text>
      <Text style={styles.label}>{t('members.name')}</Text>
      <TextInput
        accessibilityLabel={t('members.name')}
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder={t('members.name')}
        placeholderTextColor={theme.colors.muted}
      />
      <Text style={styles.label}>{t('members.color')}</Text>
      <View style={local.swatches}>
        {MEMBER_PIN_COLORS.map((swatch, i) => (
          <Pressable
            key={swatch}
            accessibilityRole="button"
            accessibilityLabel={`${t('members.color')} ${i + 1}`}
            accessibilityState={{ selected: selected === swatch }}
            onPress={() => setColor(swatch)}
            style={[
              local.ring,
              { borderColor: selected === swatch ? theme.colors.ink : 'transparent' },
            ]}
          >
            <View style={[local.swatch, { backgroundColor: swatch }]} />
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>{t('members.pixKey')}</Text>
      <TextInput
        accessibilityLabel={t('members.pixKey')}
        style={styles.input}
        value={pixKey}
        onChangeText={setPixKey}
        onBlur={() => setPixKey(formatPixOrPhone)}
        placeholder={t('settle.pixKeyPlaceholder')}
        placeholderTextColor={theme.colors.muted}
      />
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.cancel')}
          onPress={close}
          style={styles.secondary}
        >
          <Text style={styles.secondaryText}>{t('common.cancel')}</Text>
        </Pressable>
        <PressScale
          accessibilityLabel={t('members.add')}
          onPress={() => {
            void submit();
          }}
          style={styles.primary}
        >
          <Text style={styles.primaryText}>{t('members.add')}</Text>
        </PressScale>
      </View>
    </AppModal>
  );
}

const local = StyleSheet.create({
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  ring: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: { width: 26, height: 26, borderRadius: 13 },
});
