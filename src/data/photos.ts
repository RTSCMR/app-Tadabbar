import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Page photos live in the app's own Documents folder, never uploaded.
 * The picker hands back a file in Caches, which iOS may purge, so we copy it.
 * We store only `local:<name>`: the Documents path itself changes when the
 * app is updated, so the full path is rebuilt each time it is shown.
 */
const PREFIX = 'local:';
const folder = () => new Directory(Paths.document, 'pages');

export async function keepPhoto(uri: string): Promise<string> {
  if (Platform.OS === 'web') return uri;
  try {
    const dir = folder();
    if (!dir.exists) dir.create({ intermediates: true });
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    await new File(uri).copy(new File(dir, name));
    return PREFIX + name;
  } catch {
    return uri;
  }
}

/** The URI an <Image> can show for a stored photo reference. */
export function photoSrc(stored: string): string {
  if (!stored.startsWith(PREFIX) || Platform.OS === 'web') return stored;
  return new File(folder(), stored.slice(PREFIX.length)).uri;
}

export function deletePhoto(stored?: string) {
  if (!stored?.startsWith(PREFIX) || Platform.OS === 'web') return;
  try {
    const f = new File(folder(), stored.slice(PREFIX.length));
    if (f.exists) f.delete();
  } catch { /* already gone */ }
}

/** "Erase my data" removes every saved page photo too. */
export function deleteAllPhotos() {
  if (Platform.OS === 'web') return;
  try {
    const dir = folder();
    if (dir.exists) dir.delete();
  } catch { /* nothing to remove */ }
}
