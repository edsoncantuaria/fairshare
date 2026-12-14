import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../store/appStore';
import { ConfirmModal } from '../components/ConfirmModal';
import type { Group } from '../domain/types';
import type { SettingsStyles } from './styles';

export function DeleteGroupCard({
  group,
  expenseCount,
  styles,
}: {
  group: Group;
  expenseCount: number;
  styles: SettingsStyles;
}) {
  const { t } = useTranslation();
  const { deleteGroup } = useAppStore();
  const router = useRouter();
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(false);

  return (
    <>
      <View style={styles.dangerCard}>
        <Text style={styles.sectionLabel}>{t('group.deleteTitle')}</Text>
        <Text style={styles.muted}>
          {t('settings.deleteTripHint', { name: group.name, count: expenseCount })}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('group.deleteTitle')}
          onPress={() => setConfirmDeleteGroup(true)}
          style={styles.dangerButton}
        >
          <Text style={styles.dangerButtonText}>{t('group.deleteTitle')}</Text>
        </Pressable>
      </View>

      <ConfirmModal
        visible={confirmDeleteGroup}
        title={t('group.deleteTitle')}
        message={t('group.deleteMessage')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => setConfirmDeleteGroup(false)}
        onConfirm={() => {
          void (async () => {
            await deleteGroup(group.id);
            setConfirmDeleteGroup(false);
            router.replace('/');
          })();
        }}
      />
    </>
  );
}
