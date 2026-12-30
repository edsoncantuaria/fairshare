import { Platform } from 'react-native';

export async function copyTextToClipboard(text: string): Promise<void> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const Clipboard = await import('expo-clipboard');
  await Clipboard.setStringAsync(text);
}
