import { useCallback, useEffect, useRef, useState } from "react";
import type { GoalInput, SavedDate } from "../types";
import { rescheduleAllReminders } from "../utils/notifications";
import { readSavedDates, writeSavedDates } from "../utils/savedDatesStorage";

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function useSavedDates() {
  const [dates, setDates] = useState<SavedDate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  // 저장소에서 읽은 목록. 아직 읽지 못했으면 null
  const datesRef = useRef<SavedDate[] | null>(null);

  // 목록을 읽지 못한 채 저장하면 기존 목표가 지워지므로, 바꾸기 전에 다시 읽는다
  const readCurrent = useCallback(async () => {
    const saved = datesRef.current ?? (await readSavedDates());
    // 읽는 동안 다른 저장이 끝났으면 그쪽이 더 새 목록이다
    datesRef.current ??= saved;
    setDates(datesRef.current);
    setLoadFailed(false);
    return datesRef.current;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      await readCurrent();
    } catch {
      // 읽는 동안 다른 저장이 끝났으면 목록은 이미 있다
      setLoadFailed(datesRef.current === null);
    } finally {
      setLoading(false);
    }
  }, [readCurrent]);

  useEffect(() => {
    load();
  }, [load]);

  const lastSave = useRef<Promise<void>>(Promise.resolve());

  const save = useCallback(
    (change: (current: SavedDate[]) => SavedDate[]) => {
      const run = async () => {
        const next = change(await readCurrent());
        await writeSavedDates(next);
        datesRef.current = next;
        setDates(next);
        // 알림을 못 걸어도 목표는 저장됐다. 앱을 켤 때 다시 건다
        rescheduleAllReminders(next).catch(() => {});
      };
      // 앞의 저장이 끝나기 전에 시작하면 옛 목록으로 덮어쓰므로 차례로 한다. 앞의 저장이 실패해도 이어서 한다
      lastSave.current = lastSave.current.then(run, run);
      return lastSave.current;
    },
    [readCurrent],
  );

  const add = useCallback(
    (input: GoalInput) =>
      save((current) => [...current, { id: generateId(), ...input }]),
    [save],
  );

  const update = useCallback(
    (id: string, input: GoalInput) =>
      save((current) =>
        current.map((goal) => (goal.id === id ? { ...goal, ...input } : goal)),
      ),
    [save],
  );

  const remove = useCallback(
    (id: string) =>
      save((current) => current.filter((goal) => goal.id !== id)),
    [save],
  );

  return { dates, loading, loadFailed, reload: load, add, update, remove };
}
