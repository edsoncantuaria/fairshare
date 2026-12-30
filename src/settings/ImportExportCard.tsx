import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../store/appStore';
import {
  exportNotebook,
  serializeNotebook,
  mergeImported,
  type Notebook,
} from '../domain/exportImport';
import { nowIso } from '../domain/id';
import { fileSlug, saveTextFile } from '../platform/saveFile';
import { ImportNotebookModal } from '../components/ImportNotebookModal';
import { useToast } from '../components/ToastContext';
import type { ExchangeRate, Expense, Group, SettlementPayment } from '../domain/types';
import type { SettingsStyles } from './styles';

export function ImportExportCard({
  group,
  expenses,
  settlements,
  rates,
  styles,
}: {
  group: Group;
  expenses: Expense[];
  settlements: SettlementPayment[];
  rates: Record<string, ExchangeRate>;
  styles: SettingsStyles;
}) {
  const { t } = useTranslation();
  const { importNotebook } = useAppStore();
  const showToast = useToast();
  const [showImport, setShowImport] = useState(false);

  const doExportJson = async () => {
    const nb = exportNotebook(group, expenses, settlements, rates, nowIso());
    const filename = `pario-${fileSlug(group.name)}.json`;
    await saveTextFile(serializeNotebook(nb), filename, 'application/json');
    showToast(t('importExport.exported'));
  };

  const doImportJson = async (notebook: Notebook) => {
    const merged = mergeImported(notebook, expenses, settlements);
    const ratesList = Object.values(rates);
    const existing = new Set(ratesList.map((r) => r.currency));
    await importNotebook({
      group,
      expenses: merged.expenses,
      settlements: merged.settlements,
      rates: [...ratesList, ...notebook.rates.filter((r) => !existing.has(r.currency))],
    });
    showToast(t('importExport.imported'));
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
          onPress={() => setShowImport(true)}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>{t('importExport.importJson')}</Text>
        </Pressable>
      </View>

      <ImportNotebookModal
        visible={showImport}
        title={t('importExport.importJson')}
        onClose={() => setShowImport(false)}
        onConfirm={doImportJson}
        onlyGroupId={group.id}
      />
    </>
  );
}
