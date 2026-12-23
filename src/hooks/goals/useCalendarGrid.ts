import { useMemo } from "react";
import { chunkArray, formatDateComponents } from "../../utils/dateUtils";

export const CALENDAR_WEEKS = 6;

/** 달의 날짜(YYYY-MM-DD)를 주 단위로 나눈다. 달마다 높이가 바뀌지 않게 늘 6주이고 빈 칸은 null */
export function useCalendarGrid(year: number, month: number) {
  return useMemo(() => {
    const startPad = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = Array.from({ length: CALENDAR_WEEKS * 7 }, (_, i) => {
      const day = i - startPad + 1;
      return day >= 1 && day <= daysInMonth
        ? { day, dateStr: formatDateComponents(year, month, day) }
        : null;
    });
    return chunkArray(cells, 7);
  }, [year, month]);
}
