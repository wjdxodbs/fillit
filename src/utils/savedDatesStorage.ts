import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SavedDate } from "../types";

const STORAGE_KEY = "saved_dates";
const BACKUP_KEY_PREFIX = "saved_dates.backup.";

function migrateSavedDates(raw: Record<string, unknown>[]): SavedDate[] {
  return raw.map((item) => {
    const id = String(item.id ?? "");
    const title = String(item.title ?? "");
    // 구버전 데이터 호환: 단일 date 필드 → baseDate/targetDate로 마이그레이션
    const date = item.date as string | undefined;
    const baseDate = (item.baseDate as string) ?? date ?? "";
    const targetDate = (item.targetDate as string) ?? date ?? "";
    return { id, title, baseDate, targetDate };
  });
}

async function backupCorrupted(raw: string): Promise<void> {
  try {
    // 위젯을 그릴 때마다 읽으므로 같은 내용을 거듭 남기지 않는다
    const keys = (await AsyncStorage.getAllKeys()).filter((key) =>
      key.startsWith(BACKUP_KEY_PREFIX),
    );
    const backups = await AsyncStorage.multiGet(keys);
    if (backups.some(([, value]) => value === raw)) return;
    await AsyncStorage.setItem(`${BACKUP_KEY_PREFIX}${Date.now()}`, raw);
  } catch {
    // 백업 실패해도 원본 복구는 중요하지 않음 - 조용히 무시
  }
}

export async function readSavedDates(): Promise<SavedDate[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    console.warn("[savedDatesStorage] JSON parse failed, backing up", e);
    await backupCorrupted(raw);
    return [];
  }

  if (!Array.isArray(parsed)) {
    console.warn(
      "[savedDatesStorage] expected array, got",
      typeof parsed,
      "- backing up",
    );
    await backupCorrupted(raw);
    return [];
  }

  return migrateSavedDates(parsed as Record<string, unknown>[]);
}

export async function writeSavedDates(dates: SavedDate[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(dates));
}
