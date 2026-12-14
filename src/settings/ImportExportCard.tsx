import React, { useState } from 'react';
import { View, Text, Pressable, TextInput, Modal, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../store/appStore';
import {
  exportNotebook,
  serializeNotebook,
  parseNotebook,
  mergeImported,
} from '../domain/exportImport';
import { nowIso } from '../domain/id';
import type { ExchangeRate, Expense, Group, SettlementPayment } from '../domain/types';
import type { AppTheme, SettingsStyles } from './styles';

export function ImportExportCard({
  group,
  expenses,
  settlements,
  rates,
  message,
  styles,
  theme,
  onMessage,
}: {
  group: Group;
  expenses: Expense[];
  settlements: SettlementPayment[];
  rates: Record<string, ExchangeRate>;
  message: string;
  styles: SettingsStyles;
  theme: AppTheme;
  onMessage: (message: string) => void;
}) {
  const { t } = useTranslation();
  const { importNotebook } = useAppStore();
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [importError, setImportError] = useState('');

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
      onMessage(t('importExport.exported'));
    } else {
      const { File, Paths } = await import('expo-file-system');
      const { shareAsync } = await import('expo-sharing');
      const file = new File(Paths.cache, `fairshare-${group.id}.json`);
      file.write(json);
      await shareAsync(file.uri, { mimeType: 'application/json' });
      onMessage(t('importExport.exported'));
    }
  };

  const doImportJson = async () => {
    setImportError('');
    const parsed = parseNotebook(importText);
    if (!parsed.ok) {
      setImportError(parsed.error);
      onMessage(parsed.error);
      return;
    }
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
    setImportError('');
    onMessage(t('importExport.imported'));
  };

  return (
    <>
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
          <Text style={styles.secondaryButtonText}>{t('importExport.exportJson')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('importExport.importJson')}
          onPress={() => {
            setImportError('');
            setShowImport(true);
          }}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>{t('importExport.importJson')}</Text>
        </Pressable>
        {message ? <Text style={styles.muted}>{message}</Text> : null}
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
              style={[styles.input, { minHeight: 120, textAlignVertical: 'top' }]}
              value={importText}
              onChangeText={setImportText}
              multiline
              placeholder="{}"
              placeholderTextColor={theme.colors.muted}
            />
            {importError ? (
              <Text style={{ color: theme.colors.oweText, fontFamily: theme.font.bodySemiBold }}>
                {importError}
              </Text>
            ) : null}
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
                  void doImportJson();
                }}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>{t('common.import')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
