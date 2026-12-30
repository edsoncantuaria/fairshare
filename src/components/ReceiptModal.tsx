import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { formatMinor } from '../domain/currencies';
import { todayDate } from '../domain/id';
import { toPixKey } from '../domain/masks';
import { buildPixPayload } from '../domain/pix';
import { identityChallenge, matchesIdentity, transferReceipt } from '../domain/verification';
import { copyTextToClipboard } from '../platform/clipboard';
import type { Group, Transfer } from '../domain/types';
import { AppModal } from './AppModal';
import { PressScale } from './PressScale';
import { useToast } from './ToastContext';
import { makeDialogStyles } from './dialogStyles';

interface ReceiptModalProps {
  group: Group;
  transfer: Transfer;
  onClose: () => void;
}

/** Comprovante verificável: a cópia só é liberada após confirmar o recebedor. */
export function ReceiptModal({ group, transfer, onClose }: ReceiptModalProps) {
  const { t, i18n } = useTranslation();
  const { theme } = useTheme();
  const showToast = useToast();
  const styles = useMemo(() => makeDialogStyles(theme), [theme]);
  const [answer, setAnswer] = useState('');

  const payer = group.members.find((m) => m.id === transfer.fromMemberId);
  const receiver = group.members.find((m) => m.id === transfer.toMemberId);
  const receiverName = receiver?.name ?? transfer.toMemberId;
  const amount = formatMinor(transfer.amountMinor, group.baseCurrency, i18n.language);
  const { code, validUntil } = transferReceipt(group, transfer, todayDate());
  const challenge = identityChallenge(receiver?.pixKey, receiverName);
  const verified = matchesIdentity(challenge, answer);
  const pixKey = group.baseCurrency === 'BRL' ? receiver?.pixKey : undefined;
  const prompt = t(challenge.kind === 'digits' ? 'receipt.confirmDigits' : 'receipt.confirmName', {
    name: receiverName,
  });

  const rows = [
    [t('receipt.issuer'), group.name],
    [t('receipt.payer'), payer?.name ?? transfer.fromMemberId],
    [t('receipt.receiver'), receiverName],
    [t('common.amount'), amount],
    [t('receipt.validUntil'), validUntil],
    [t('receipt.code'), code],
  ];

  const copy = async (text: string, success: string) => {
    try {
      await copyTextToClipboard(text);
      showToast(success);
    } catch {
      showToast(t('toast.copyFailed'), 'error');
    }
  };

  return (
    <AppModal label={t('receipt.title')} visible onClose={onClose}>
      <Text style={styles.title}>{t('receipt.title')}</Text>
      <View style={styles.panel} testID="receipt">
        {rows.map(([label, value]) => (
          <View key={label} style={styles.row}>
            <Text style={styles.body}>{label}</Text>
            <Text style={styles.mono}>{value}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.body}>{prompt}</Text>
      <TextInput
        accessibilityLabel={prompt}
        style={styles.input}
        value={answer}
        onChangeText={setAnswer}
        keyboardType={challenge.kind === 'digits' ? 'number-pad' : 'default'}
        autoCorrect={false}
      />
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          style={styles.secondary}
        >
          <Text style={styles.secondaryText}>{t('common.close')}</Text>
        </Pressable>
        {pixKey ? (
          <PressScale
            accessibilityLabel={t('settle.copyPix')}
            disabled={!verified}
            onPress={() => {
              const payload = buildPixPayload({
                pixKey: toPixKey(pixKey),
                merchantName: receiverName,
                amountMinor: transfer.amountMinor,
                txid: code.replace(/-/g, ''),
              });
              void copy(payload, t('toast.pixCopied'));
            }}
            style={styles.secondary}
          >
            <Text style={styles.secondaryText}>{t('settle.copyPix')}</Text>
          </PressScale>
        ) : null}
        <PressScale
          accessibilityLabel={t('receipt.copyText')}
          disabled={!verified}
          onPress={() => {
            const text = rows.map(([label, value]) => `${label}: ${value}`).join('\n');
            void copy(`${t('receipt.title')}\n${text}`, t('toast.receiptCopied'));
          }}
          style={styles.primary}
        >
          <Text style={styles.primaryText}>{t('receipt.copyText')}</Text>
        </PressScale>
      </View>
    </AppModal>
  );
}
