import React from 'react';
import { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../store/appStore';
import { createId } from '../domain/id';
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
  );
}
