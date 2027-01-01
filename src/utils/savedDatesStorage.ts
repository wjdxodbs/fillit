import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { File, Paths } from "expo-file-system";
import type { GoalInput, SavedDate } from "../types";
import { fromDateStr, parseDateStr, toDateStr } from "./dateUtils";

const STORAGE_KEY = "saved_dates";
const BACKUP_KEY_PREFIX = "saved_dates.backup.";
const DRAFT_KEY = "goal_draft";
const COPY_FILE = "saved_dates.json";

/** 저장된 글자가 목표 목록이 아니다. 다시 읽어도 같고, 원본은 그대로 남아 있다 */
export class CorruptedDatesError extends Error {
  constructor(options?: { cause: unknown }) {
    super("saved_dates is not a goal list", options);
  }
}

/** 없는 날짜면 빈 문자열. 화면은 빈 날짜를 날짜가 깨진 목표로 다룬다 */
function toValidDateStr(value: unknown): string {
  if (typeof value !== "string") return "";
  const { month, day } = parseDateStr(value);
  // 13월이나 2월 30일은 Date가 다른 날로 바꾼다
  const date = fromDateStr(value);
  const isReal = date.getMonth() === month && date.getDate() === day;
  return isReal ? toDateStr(date) : "";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** 목표가 아닌 항목은 뺀다 */
function migrateSavedDates(raw: unknown[]): SavedDate[] {
  const usedIds = new Set<string>();
  return raw.flatMap((item, index) => {
    if (!isRecord(item)) return [];
    let id = String(item.id ?? "");
    // 없거나 겹치는 id는 자리 번호로 새로 붙인다. 앱과 위젯이 따로 읽으므로 읽을 때마다 같아야 한다
    for (let n = index; !id || usedIds.has(id); n++) id = `goal-${n}`;
    usedIds.add(id);
    const title = String(item.title ?? "");
    // 구버전 데이터 호환: 단일 date 필드 → baseDate/targetDate로 마이그레이션
    const baseDate = toValidDateStr(item.baseDate ?? item.date);
    const targetDate = toValidDateStr(item.targetDate ?? item.date);
    return [{ id, title, baseDate, targetDate }];
  });
}

/** 저장된 글자가 목록이 아니면 CorruptedDatesError를 던진다 */
function parseSavedDates(raw: string): SavedDate[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (cause) {
    throw new CorruptedDatesError({ cause });
  }
  if (!Array.isArray(parsed)) throw new CorruptedDatesError();
  return migrateSavedDates(parsed);
}

let lastJob: Promise<unknown> = Promise.resolve();

/** 앱과 위젯이 함께 읽고 쓴다. 겹치면 되살린 옛 목록이 방금 저장한 목록을 덮을 수 있어 차례로 한다 */
function inOrder<T>(job: () => Promise<T>): Promise<T> {
  // 앞의 실패는 그때 부른 쪽이 받았다
  const result = lastJob.then(job, job);
  lastJob = result;
  return result;
}

/** Android는 저장 공간이 모자라거나 파일이 깨지면 AsyncStorage의 DB가 통째로 지워질 수 있어 목록을 파일에도 남긴다 */
async function saveCopy(raw: string): Promise<void> {
  // iOS에는 그런 DB가 없고, 이 폴더에 두면 iCloud에 백업되어 앱 정보의 안내와 달라진다
  if (Platform.OS !== "android") return;
  try {
    const copy = new File(Paths.document, COPY_FILE);
    if (raw === "[]") {
      // 공간이 없어도 지울 수는 있다. 옛 복사본이 남으면 모두 지운 목표가 되살아날 수 있다
      if (copy.exists) copy.delete();
      return;
    }
    if (copy.exists && (await copy.text()) === raw) return;
    // 바로 덮어쓰면 쓰기 전에 파일부터 비워져, 공간이 없을 때 있던 복사본까지 사라진다
    const next = new File(Paths.document, `${COPY_FILE}.tmp`);
    await next.write(raw);
    await next.move(copy, { overwrite: true });
  } catch (e) {
    // 목표는 저장돼 있다. 다음에 읽을 때 다시 남긴다
    console.warn("[savedDatesStorage] copy write failed", e);
  }
}

/** 목록이 사라졌으면 복사본으로 되살린다. 목표를 모두 지웠으면 복사본도 없다 */
async function restoreFromCopy(): Promise<SavedDate[]> {
  const copy = new File(Paths.document, COPY_FILE);
  if (!copy.exists) return [];
  // 읽지 못하면 던진다. 빈 목록으로 읽으면 알림이 취소되고 다음 저장이 복사본을 덮어쓴다
  const raw = await copy.text();
  let dates: SavedDate[];
  try {
    dates = parseSavedDates(raw);
  } catch (e) {
    console.warn("[savedDatesStorage] copy is corrupted", e);
    return [];
  }
  try {
    await AsyncStorage.setItem(STORAGE_KEY, raw);
  } catch (e) {
    // 복사본은 남아 있어 다음에 읽을 때 다시 되살린다
    console.warn("[savedDatesStorage] restore failed", e);
  }
  return dates;
}

/** 저장된 글자가 목록이 아니면 CorruptedDatesError를 던진다 */
export function readSavedDates(): Promise<SavedDate[]> {
  return inOrder(async () => {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return restoreFromCopy();
    const dates = parseSavedDates(raw);
    await saveCopy(raw);
    return dates;
  });
}

/** 읽으면서 빠지거나 바뀌는 내용이 있는지. 앱이 저장한 그대로면 없다 */
function losesContent(raw: string): boolean {
  try {
    return JSON.stringify(parseSavedDates(raw)) !== raw;
  } catch {
    return true;
  }
}

/** 덮어쓰면 사라질 내용이 있으면 원본을 먼저 백업 키에 남긴다. 남기지 못하면 저장하지 않고 던진다 */
export function writeSavedDates(dates: SavedDate[]): Promise<void> {
  return inOrder(async () => {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw && losesContent(raw)) {
      await AsyncStorage.setItem(`${BACKUP_KEY_PREFIX}${Date.now()}`, raw);
    }
    const next = JSON.stringify(dates);
    await AsyncStorage.setItem(STORAGE_KEY, next);
    await saveCopy(next);
  });
}

/** 깨진 목록을 빈 목록으로 바꾼다. 깨지지 않았으면 아무것도 하지 않는다 */
export async function discardCorruptedDates(): Promise<void> {
  try {
    await readSavedDates();
  } catch (e) {
    if (!(e instanceof CorruptedDatesError)) throw e;
    await writeSavedDates([]);
  }
}

/** 저장하지 않은 목표 창의 내용. goalId가 null이면 새 목표다 */
export type GoalDraft = GoalInput & { goalId: string | null };

/** 쓰는 동안 앱이 꺼져도 이어서 쓸 수 있게 남긴다. null이면 지운다 */
export async function writeGoalDraft(draft: GoalDraft | null): Promise<void> {
  try {
    if (draft) await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    else await AsyncStorage.removeItem(DRAFT_KEY);
  } catch (e) {
    // 쓰던 내용은 창에 그대로 있고 저장도 할 수 있다
    console.warn("[savedDatesStorage] draft write failed", e);
  }
}

/** 남긴 내용이 없거나 깨졌으면 null */
export async function readGoalDraft(): Promise<GoalDraft | null> {
  try {
    const raw = await AsyncStorage.getItem(DRAFT_KEY);
    const draft: unknown = raw && JSON.parse(raw);
    if (!isRecord(draft)) return null;
    const { goalId, title } = draft;
    const baseDate = toValidDateStr(draft.baseDate);
    if (!baseDate || typeof title !== "string") return null;
    return {
      goalId: typeof goalId === "string" ? goalId : null,
      title,
      baseDate,
      targetDate: toValidDateStr(draft.targetDate),
    };
  } catch (e) {
    // 이어 쓰지 못할 뿐 목표는 그대로다
    console.warn("[savedDatesStorage] draft read failed", e);
    return null;
  }
}
