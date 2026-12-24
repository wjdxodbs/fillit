import { useCallback, useEffect, useRef, useState } from "react";
import type { SavedDate } from "../types";
import { scheduleGoalReminder, cancelGoalReminder, rescheduleAllReminders } from "../utils/notifications";
import { updateFillitWidgets } from "../widgets/widget-task-handler";
import { readSavedDates, writeSavedDates } from "../utils/savedDatesStorage";

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function useSavedDates() {
  const [dates, setDates] = useState<SavedDate[]>([]);
  const [loading, setLoading] = useState(true);
  // 저장소에서 읽은 목록. 아직 읽지 못했으면 null
  const datesRef = useRef<SavedDate[] | null>(null);

  // 목록을 읽지 못한 채 저장하면 기존 목표가 지워지므로, 바꾸기 전에 다시 읽는다
  const readCurrent = useCallback(async () => {
    const saved = datesRef.current ?? (await readSavedDates());
    // 읽는 동안 다른 저장이 끝났으면 그쪽이 더 새 목록이다
    datesRef.current ??= saved;
    return datesRef.current;
  }, []);

  const load = useCallback(async () => {
    try {
      const saved = await readCurrent();
      setDates(saved);
      rescheduleAllReminders(saved).catch(() => {});
    } catch {
      setDates(datesRef.current ?? []);
    } finally {
      setLoading(false);
    }
  }, [readCurrent]);

  useEffect(() => {
    load();
  }, [load]);

  const add = useCallback(async (title: string, baseDate: string, targetDate: string) => {
    const newItem: SavedDate = { id: generateId(), title, baseDate, targetDate };
    let next: SavedDate[];
    try {
      next = [...(await readCurrent()), newItem];
      await writeSavedDates(next);
    } catch {
      throw new Error("목표를 저장하지 못했습니다.");
    }
    datesRef.current = next;
    setDates(next);
    scheduleGoalReminder(newItem).catch(() => {});
  }, [readCurrent]);

  const update = useCallback(async (id: string, title: string, baseDate: string, targetDate: string) => {
    let next: SavedDate[];
    try {
      next = (await readCurrent()).map((d) =>
        d.id === id ? { ...d, title, baseDate, targetDate } : d
      );
      await writeSavedDates(next);
    } catch {
      throw new Error("목표를 수정하지 못했습니다.");
    }
    datesRef.current = next;
    setDates(next);
    scheduleGoalReminder({ id, title, baseDate, targetDate }).catch(() => {});
    updateFillitWidgets().catch(() => {});
  }, [readCurrent]);

  const remove = useCallback(async (id: string) => {
    let next: SavedDate[];
    try {
      next = (await readCurrent()).filter((d) => d.id !== id);
      await writeSavedDates(next);
    } catch {
      throw new Error("목표를 삭제하지 못했습니다.");
    }
    datesRef.current = next;
    setDates(next);
    cancelGoalReminder(id).catch(() => {});
    updateFillitWidgets().catch(() => {});
  }, [readCurrent]);

  return { dates, loading, add, update, remove };
}
