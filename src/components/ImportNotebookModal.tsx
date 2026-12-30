import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { parseNotebook, type Notebook } from '../domain/exportImport';
import { notebookCode } from '../domain/verification';
import { AppModal } from './AppModal';
import { PressScale } from './PressScale';
import { makeDialogStyles } from './dialogStyles';

interface ImportNotebookModalProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  onConfirm: (notebook: Notebook) => Promise<void>;
  /** Quando informado, só aceita caderno desta viagem. */
  onlyGroupId?: string;
}

/** Cola o JSON, mostra a prévia verificável e só grava após confirmação explícita. */
export function ImportNotebookModal({
  visible,
  title,
  onClose,
  onConfirm,
  onlyGroupId,
}: ImportNotebookModalProps) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const styles = useMemo(() => makeDialogStyles(theme), [theme]);
  const [text, setText] = useState('');
  const parsed = useMemo(() => (text.trim() ? parseNotebook(text) : null), [text]);
  const wrongGroup = parsed?.ok && onlyGroupId && parsed.notebook.group.id !== onlyGroupId;
  const notebook = parsed?.ok && !wrongGroup ? parsed.notebook : null;
  const error = parsed && !parsed.ok ? parsed.error : wrongGroup ? t('importExport.otherTrip') : '';

  const close = () => {
    setText('');
    onClose();
  };

  const confirm = async () => {
    if (!notebook) return;
    await onConfirm(notebook);
    close();
  };

  const rows = notebook
    ? [
        [t('group.name'), notebook.group.name],
        [t('common.currency'), notebook.group.baseCurrency],
        [t('common.members'), String(notebook.group.members.length)],
        [t('importExport.expenses'), String(notebook.expenses.length)],
        [t('importExport.integrityCode'), notebookCode(notebook)],
      ]
    : [];

  return (
    <AppModal label={title} visible={visible} onClose={close} maxWidth={520}>
      <Text style={styles.title}>{title}</Text>
      <TextInput
        accessibilityLabel={title}
        style={[styles.input, { minHeight: 120, textAlignVertical: 'top' }]}
        value={text}
        onChangeText={setText}
        multiline
        placeholder="{}"
        placeholderTextColor={theme.colors.muted}
      />
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      {notebook ? (
        <View style={styles.panel} testID="import-preview">
          <Text style={styles.label}>{t('importExport.preview')}</Text>
          {rows.map(([label, value]) => (
            <View key={label} style={styles.row}>
              <Text style={styles.body}>{label}</Text>
              <Text style={styles.mono}>{value}</Text>
            </View>
          ))}
        </View>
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
          accessibilityLabel={t('importExport.confirmImport')}
          disabled={!notebook}
          onPress={() => {
            void confirm();
          }}
          style={styles.primary}
        >
          <Text style={styles.primaryText}>{t('importExport.confirmImport')}</Text>
        </PressScale>
      </View>
    </AppModal>
  );
}
