import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../store/appStore';
import { createId } from '../domain/id';
import { MEMBER_PIN_COLORS } from '../theme/theme';
import type { Expense, Group, SettlementPayment } from '../domain/types';
import type { AppTheme, SettingsStyles } from './styles';

export function MembersCard({
  group,
  expenses,
  settlements,
  styles,
  theme,
  onMessage,
}: {
  group: Group;
  expenses: Expense[];
  settlements: SettlementPayment[];
  styles: SettingsStyles;
  theme: AppTheme;
  onMessage: (message: string) => void;
}) {
  const { t } = useTranslation();
  const { updateGroup } = useAppStore();
  const [newMember, setNewMember] = useState('');
  const [newPixKey, setNewPixKey] = useState('');
  const [pixEdits, setPixEdits] = useState<Record<string, string>>({});

  const addMember = async () => {
    const name = newMember.trim();
    if (!name) return;
    if (group.members.some((m) => m.name.toLowerCase() === name.toLowerCase())) {
      onMessage(t('members.duplicateName'));
      return;
    }
    if (group.members.length >= 30) {
      onMessage(t('members.maxMembers'));
      return;
    }
    const pix = newPixKey.trim() || undefined;
    await updateGroup({
      ...group,
      members: [
        ...group.members,
        {
          id: createId(),
          name,
          color: MEMBER_PIN_COLORS[group.members.length % MEMBER_PIN_COLORS.length],
          ...(pix ? { pixKey: pix } : {}),
        },
      ],
    });
    setNewMember('');
    setNewPixKey('');
  };

  const cycleColor = async (memberId: string) => {
    await updateGroup({
      ...group,
      members: group.members.map((m) => {
        if (m.id !== memberId) return m;
        const idx = MEMBER_PIN_COLORS.indexOf(m.color as (typeof MEMBER_PIN_COLORS)[number]);
        const nextColor = MEMBER_PIN_COLORS[(idx + 1) % MEMBER_PIN_COLORS.length];
        return { ...m, color: nextColor };
      }),
    });
  };

  const savePixKey = async (memberId: string) => {
    const raw = pixEdits[memberId];
    if (raw === undefined) return;
    const trimmed = raw.trim();
    await updateGroup({
      ...group,
      members: group.members.map((m) =>
        m.id === memberId ? { ...m, pixKey: trimmed || undefined } : m,
      ),
    });
  };

  const removeMember = async (memberId: string) => {
    if (group.members.length <= 2) {
      onMessage(t('members.minMembers'));
      return;
    }
    const used =
      expenses.some((e) => e.payerId === memberId || e.participantIds.includes(memberId)) ||
      settlements.some((s) => s.fromMemberId === memberId || s.toMemberId === memberId);
    if (used) {
      onMessage(t('members.deleteMessage'));
      return;
    }
    await updateGroup({ ...group, members: group.members.filter((m) => m.id !== memberId) });
  };

  return (
    <View style={styles.card}>
      <Text style={styles.sectionLabel}>{t('members.title')}</Text>
      {group.members.map((m, idx) => {
        const currentPix = pixEdits[m.id] !== undefined ? pixEdits[m.id] : (m.pixKey ?? '');
        const dirty = pixEdits[m.id] !== undefined && pixEdits[m.id].trim() !== (m.pixKey ?? '');
        return (
          <View key={m.id} style={[styles.memberItem, idx === 0 && { borderTopWidth: 0 }]}>
            <View style={styles.row}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('members.color')} ${m.name}`}
                onPress={() => {
                  void cycleColor(m.id);
                }}
                style={[styles.dot, { backgroundColor: m.color }]}
              />
              <Text style={[styles.body, { flex: 1 }]}>{m.name}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('common.delete')} ${m.name}`}
                onPress={() => {
                  void removeMember(m.id);
                }}
                style={styles.dangerSmall}
              >
                <Text style={styles.dangerSmallText}>{t('common.delete')}</Text>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <TextInput
                accessibilityLabel={`${t('members.pixKey')} ${m.name}`}
                style={[styles.input, { flex: 1, minHeight: 40 }]}
                value={currentPix}
                onChangeText={(v) => setPixEdits((prev) => ({ ...prev, [m.id]: v }))}
                placeholder={t('settle.pixKeyPlaceholder')}
                placeholderTextColor={theme.colors.muted}
              />
              {dirty ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t('settle.savePixKey')} ${m.name}`}
                  onPress={() => {
                    void savePixKey(m.id);
                  }}
                  style={styles.primarySmall}
                >
                  <Text style={styles.primarySmallText}>{t('common.save')}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        );
      })}
      <View style={{ gap: 8, marginTop: 4 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            accessibilityLabel={t('members.name')}
            style={[styles.input, { flex: 1 }]}
            value={newMember}
            onChangeText={setNewMember}
            placeholder={t('members.name')}
            placeholderTextColor={theme.colors.muted}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('members.add')}
            onPress={() => {
              void addMember();
            }}
            style={styles.primarySmall}
          >
            <Text style={styles.primarySmallText}>{t('members.add')}</Text>
          </Pressable>
        </View>
        <TextInput
          accessibilityLabel={t('members.pixKey')}
          style={[styles.input, { minHeight: 40 }]}
          value={newPixKey}
          onChangeText={setNewPixKey}
          placeholder={t('members.pixKey')}
          placeholderTextColor={theme.colors.muted}
        />
      </View>
    </View>
  );
}
