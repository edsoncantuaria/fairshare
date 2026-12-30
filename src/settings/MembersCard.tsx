import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../store/appStore';
import { formatPixOrPhone } from '../domain/masks';
import { AddMemberModal } from '../components/AddMemberModal';
import { PressScale } from '../components/PressScale';
import { useToast } from '../components/ToastContext';
import { MEMBER_PIN_COLORS } from '../theme/theme';
import type { Expense, Group, SettlementPayment } from '../domain/types';
import type { AppTheme, SettingsStyles } from './styles';

export function MembersCard({
  group,
  expenses,
  settlements,
  styles,
  theme,
}: {
  group: Group;
  expenses: Expense[];
  settlements: SettlementPayment[];
  styles: SettingsStyles;
  theme: AppTheme;
}) {
  const { t } = useTranslation();
  const { updateGroup } = useAppStore();
  const showToast = useToast();
  const [adding, setAdding] = useState(false);
  const [pixEdits, setPixEdits] = useState<Record<string, string>>({});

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
    const trimmed = formatPixOrPhone(raw).trim();
    await updateGroup({
      ...group,
      members: group.members.map((m) =>
        m.id === memberId ? { ...m, pixKey: trimmed || undefined } : m,
      ),
    });
    setPixEdits((prev) => {
      const next = { ...prev };
      delete next[memberId];
      return next;
    });
    showToast(t('toast.pixSaved'));
  };

  const removeMember = async (memberId: string) => {
    if (group.members.length <= 2) {
      showToast(t('members.minMembers'), 'error');
      return;
    }
    const used =
      expenses.some((e) => e.payerId === memberId || e.participantIds.includes(memberId)) ||
      settlements.some((s) => s.fromMemberId === memberId || s.toMemberId === memberId);
    if (used) {
      showToast(t('members.deleteMessage'), 'error');
      return;
    }
    await updateGroup({ ...group, members: group.members.filter((m) => m.id !== memberId) });
  };

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={[styles.sectionLabel, { flex: 1 }]}>{t('members.title')}</Text>
        <PressScale
          accessibilityLabel={t('members.addNew')}
          onPress={() => setAdding(true)}
          style={styles.primarySmall}
        >
          <Text style={styles.primarySmallText}>{t('members.addNew')}</Text>
        </PressScale>
      </View>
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
                onBlur={() =>
                  setPixEdits((prev) =>
                    prev[m.id] === undefined
                      ? prev
                      : { ...prev, [m.id]: formatPixOrPhone(prev[m.id]) },
                  )
                }
                placeholder={t('settle.pixKeyPlaceholder')}
                placeholderTextColor={theme.colors.muted}
              />
              {dirty ? (
                <PressScale
                  accessibilityRole="button"
                  accessibilityLabel={`${t('settle.savePixKey')} ${m.name}`}
                  onPress={() => {
                    void savePixKey(m.id);
                  }}
                  style={styles.primarySmall}
                >
                  <Text style={styles.primarySmallText}>{t('common.save')}</Text>
                </PressScale>
              ) : null}
            </View>
          </View>
        );
      })}
      <AddMemberModal group={group} visible={adding} onClose={() => setAdding(false)} />
    </View>
  );
}
