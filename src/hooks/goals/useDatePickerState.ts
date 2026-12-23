import { useCallback, useState } from "react";
import { parseDateStr } from "../../utils/dateUtils";

export type DateField = "base" | "target";

/** 연도 * 12 + 월. 달끼리 비교하고 옮기기 쉽게 한 수로 센다 */
const toMonthIndex = (dateStr: string) => {
  const { year, month } = parseDateStr(dateStr);
  return year * 12 + month;
};

/** 달력이 고르고 있는 날짜 칸과 보고 있는 달 */
export function useDatePickerState(
  initialField: DateField,
  initialDate: string,
) {
  const [picker, setPicker] = useState(() => ({
    field: initialField,
    monthIndex: toMonthIndex(initialDate),
  }));

  const openPicker = useCallback(
    (field: DateField, dateStr: string) =>
      setPicker({ field, monthIndex: toMonthIndex(dateStr) }),
    [],
  );
  const moveMonth = useCallback(
    (months: number) =>
      setPicker((prev) => ({ ...prev, monthIndex: prev.monthIndex + months })),
    [],
  );

  return {
    field: picker.field,
    viewYear: Math.floor(picker.monthIndex / 12),
    viewMonth: picker.monthIndex % 12,
    openPicker,
    moveMonth,
  };
}
