import { useMemo } from "react";
import { toDateStr } from "../../utils/dateUtils";

export const CALENDAR_WEEKS = 6;

/** 달의 날짜(YYYY-MM-DD)를 주 단위로 나눈다. 달마다 높이가 바뀌지 않게 늘 6주이고 빈 칸은 null */
export function useCalendarGrid(year: number, month: number) {
  return useMemo(() => {
    const startPad = new Date(year, month, 1).getDay();
    return Array.from({ length: CALENDAR_WEEKS }, (_, week) =>
      Array.from({ length: 7 }, (_, weekday) => {
        const date = new Date(year, month, week * 7 + weekday - startPad + 1);
        return date.getMonth() === month
          ? { day: date.getDate(), dateStr: toDateStr(date) }
          : null;
      }),
    );
  }, [year, month]);
}
