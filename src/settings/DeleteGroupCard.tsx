import React from 'react';
import { useState } from 'react';
import { View, Text, Pressable, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../store/appStore';
import type { Group } from '../domain/types';
import type { SettingsStyles } from './styles';

export function DeleteGroupCard({ group, styles }: { group: Group; styles: SettingsStyles }) {
  const { t } = useTranslation();
  const { deleteGroup } = useAppStore();
  const router = useRouter();
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(false);

  return (
    <>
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
    </>
  );
}
