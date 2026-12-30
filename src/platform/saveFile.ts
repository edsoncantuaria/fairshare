import { Platform } from 'react-native';

export function fileSlug(name: string): string {
  return name.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
}

/** Web: baixa o arquivo. Nativo: grava no cache e abre o compartilhamento. */
export async function saveTextFile(
  content: string,
  filename: string,
  mimeType: string,
): Promise<void> {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
    return;
  }
  const { File, Paths } = await import('expo-file-system');
  const { shareAsync } = await import('expo-sharing');
  const file = new File(Paths.cache, filename);
  file.write(content);
  await shareAsync(file.uri, { mimeType });
}
