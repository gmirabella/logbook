import * as FS from 'expo-file-system/legacy';
import * as Picker from 'expo-document-picker';
import { Platform } from 'react-native';

function paths() {
  if (!FS.documentDirectory) throw Error('Local storage unavailable');
  const current = FS.documentDirectory + 'logbook.json';
  return { current, previous: current + '.bak', pending: current + '.tmp' };
}

// Queue reads as well so no reader observes a partially committed write.
// Let a failed operation reject its caller without blocking later saves.
let queue = Promise.resolve();
function serial<T>(operation: () => Promise<T>): Promise<T> {
  const result = queue.then(operation);
  queue = result.then(
    () => {},
    () => {},
  );
  return result;
}

export async function readState(): Promise<string | null> {
  return serial(async () => {
    const { current, previous } = paths();
    for (const uri of [current, previous]) {
      if ((await FS.getInfoAsync(uri)).exists) return FS.readAsStringAsync(uri);
    }
    return null;
  });
}

export async function writeState(value: string, replaceBackup = false): Promise<void> {
  return serial(async () => {
    const { current, previous, pending } = paths();
    await FS.writeAsStringAsync(pending, value);
    // Keep the last complete state available even if promotion is interrupted.
    if ((await FS.getInfoAsync(current)).exists) {
      await FS.deleteAsync(previous, { idempotent: true });
      await FS.moveAsync({ from: current, to: previous });
    }
    await FS.moveAsync({ from: pending, to: current });
    // Recovery must not bring a permanently removed title back.
    if (replaceBackup) await FS.writeAsStringAsync(previous, value);
  });
}

export async function chooseCSV(): Promise<string | null> {
  const result = await Picker.getDocumentAsync({
    type: [
      'text/csv',
      'text/comma-separated-values',
      'text/plain',
      'application/csv',
      'application/vnd.ms-excel',
      'application/octet-stream',
    ],
    multiple: false,
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const { uri, size } = result.assets[0];
  try {
    const info = await FS.getInfoAsync(uri);
    if (!info.exists) throw Error('CSV unavailable');
    if ((info.size ?? size ?? 0) > 5_000_000) throw Error('Please use a CSV under 5 MB');
    return await FS.readAsStringAsync(uri);
  } finally {
    if (FS.cacheDirectory && uri.startsWith(FS.cacheDirectory)) {
      await FS.deleteAsync(uri, { idempotent: true }).catch(() => {});
    }
  }
}

export async function saveCSV(csv: string): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const saf = FS.StorageAccessFramework;
  const permission = await saf.requestDirectoryPermissionsAsync();
  if (!permission.granted) return false;
  const name = 'Logbook-' + new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const uri = await saf.createFileAsync(permission.directoryUri, name, 'text/csv');
  await FS.writeAsStringAsync(uri, csv);
  return true;
}
