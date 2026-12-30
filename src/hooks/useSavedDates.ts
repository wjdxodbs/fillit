import { useCallback, useEffect, useRef, useState } from "react";
import type { GoalInput, SavedDate } from "../types";
import { rescheduleAllReminders } from "../utils/notifications";
import {
  CorruptedDatesError,
  discardCorruptedDates,
  readSavedDates,
  writeSavedDates,
} from "../utils/savedDatesStorage";

/** failed는 다시 읽으면 될 수 있고, corrupted는 저장된 내용이 깨져 다시 읽어도 같다 */
type LoadError = "failed" | "corrupted";

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function useSavedDates() {
  const [dates, setDates] = useState<SavedDate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<LoadError | null>(null);
  // 저장소에서 읽은 목록. 아직 읽지 못했으면 null
  const datesRef = useRef<SavedDate[] | null>(null);

  // 목록을 읽지 못한 채 저장하면 기존 목표가 지워지므로, 바꾸기 전에 다시 읽는다
  const readCurrent = useCallback(async () => {
    const saved = datesRef.current ?? (await readSavedDates());
    // 읽는 동안 다른 저장이 끝났으면 그쪽이 더 새 목록이다
    datesRef.current ??= saved;
    setDates(datesRef.current);
    setLoadError(null);
    return datesRef.current;
  }, []);

  const load = useCallback(async () => {
    try {
      await readCurrent();
    } catch (e) {
      // 읽는 동안 다른 저장이 끝났으면 목록은 이미 있다
      if (datesRef.current) return;
      setLoadError(e instanceof CorruptedDatesError ? "corrupted" : "failed");
    } finally {
      setLoading(false);
    }
  }, [readCurrent]);

  useEffect(() => {
    load();
  }, [load]);

  const reload = useCallback(() => {
    setLoading(true);
    load();
  }, [load]);

  const lastSave = useRef<Promise<void>>(Promise.resolve());

  const save = useCallback(
    (
      change: (current: SavedDate[]) => SavedDate[],
      prepare?: () => Promise<void>,
    ) => {
      const run = async () => {
        await prepare?.();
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

  /** 새 목표의 id를 돌려준다 */
  const add = useCallback(
    async (input: GoalInput) => {
      const id = generateId();
      await save((current) => [...current, { id, ...input }]);
      return id;
    },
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

  /** 깨진 목록을 백업하고 빈 목록으로 시작한다. 읽지 못한 목표의 알림도 지워진다 */
  const startOver = useCallback(
    () => save((current) => current, discardCorruptedDates),
    [save],
  );

  return {
    dates,
    loading,
    loadError,
    reload,
    add,
    update,
    remove,
    startOver,
  };
}
