import { useCallback, useState } from "react";
import type { GoalInput, SavedDate } from "../../types";
import { addDays, addMonths, parseDateStr } from "../../utils/dateUtils";

export type DateField = "base" | "target";

/** 목표일로 고를 수 있는 가장 먼 날과 시작일로 고를 수 있는 가장 이른 날. 오늘부터 센 달 수다 */
const MAX_TARGET_MONTHS = 36;
const MAX_ELAPSED_MONTHS = 12;

const later = (a: string, b: string) => (a > b ? a : b);
const earlier = (a: string, b: string) => (a < b ? a : b);

/** 연도 * 12 + 월. 달끼리 비교하고 옮기기 쉽게 한 수로 센다 */
export const toMonthIndex = (dateStr: string) => {
  const { year, month } = parseDateStr(dateStr);
  return year * 12 + month;
};

/** 목표를 쓰는 창의 값과 날짜 규칙. goal이 없으면 오늘 시작하는 새 목표다. draft가 있으면 이어서 쓴다 */
export function useGoalForm(
  goal: SavedDate | null,
  todayStr: string,
  draft?: GoalInput,
) {
  const [initial] = useState(
    () => goal ?? { title: "", baseDate: todayStr, targetDate: "" },
  );
  const [form, setForm] = useState<GoalInput>(draft ?? initial);
  const { title, baseDate } = form;

  // 지난 날을 목표일로 고르면 바로 도착한 목표가 되어 다시 고칠 수 없다
  const tomorrow = addDays(todayStr, 1);
  // 창을 연 채 자정을 넘겨 목표일이 지나면 다시 고르게 한다. 원래 목표일은 오늘이어도 그대로 둘 수 있다
  const isKept = form.targetDate === initial.targetDate;
  const isExpired = form.targetDate < (isKept ? todayStr : tomorrow);
  const targetDate = isExpired ? "" : form.targetDate;

  const minTarget = later(tomorrow, addDays(baseDate, 1));
  const maxTarget = later(
    addMonths(todayStr, MAX_TARGET_MONTHS),
    initial.targetDate,
  );
  // 이미 시작한 목표도 넣을 수 있다
  const minBase = earlier(
    addMonths(todayStr, -MAX_ELAPSED_MONTHS),
    initial.baseDate,
  );
  const maxBase = addDays(maxTarget, -1);

  /** 달력이 고르고 있는 날짜 칸, 보고 있는 달, 날짜 대신 열두 달을 보여주는지 */
  const [picker, setPicker] = useState(() => ({
    field: "target" as DateField,
    monthIndex: toMonthIndex(targetDate || minTarget),
    showsMonths: false,
  }));
  const { field, monthIndex, showsMonths } = picker;
  const minDate = field === "base" ? minBase : minTarget;
  const maxDate = field === "base" ? maxBase : maxTarget;

  const openPicker = (next: DateField, dateStr: string) =>
    setPicker({
      field: next,
      monthIndex: toMonthIndex(dateStr),
      showsMonths: false,
    });

  const openField = (next: DateField) =>
    openPicker(next, next === "base" ? baseDate : targetDate || minTarget);

  const moveMonth = useCallback(
    (months: number) =>
      setPicker((prev) => ({
        ...prev,
        // 한 해씩 넘기면 고를 수 있는 달을 지나칠 수 있다
        monthIndex: Math.min(
          Math.max(prev.monthIndex + months, toMonthIndex(minDate)),
          toMonthIndex(maxDate),
        ),
      })),
    [minDate, maxDate],
  );
  const toggleMonths = useCallback(
    () => setPicker((prev) => ({ ...prev, showsMonths: !prev.showsMonths })),
    [],
  );
  const selectMonth = useCallback(
    (index: number) =>
      setPicker((prev) => ({ ...prev, monthIndex: index, showsMonths: false })),
    [],
  );

  const setTitle = (value: string) =>
    setForm((prev) => ({ ...prev, title: value }));

  const selectDate = useCallback(
    (dateStr: string) => {
      if (field === "target") {
        setForm((prev) => ({ ...prev, targetDate: dateStr }));
        return;
      }
      // 시작일보다 이르거나 같은 목표일은 다시 고른다
      const keepsTarget = targetDate > dateStr;
      setForm((prev) => ({
        ...prev,
        baseDate: dateStr,
        targetDate: keepsTarget ? targetDate : "",
      }));
      if (!keepsTarget) {
        openPicker("target", later(tomorrow, addDays(dateStr, 1)));
      }
    },
    [field, targetDate, tomorrow],
  );

  let missing: "title" | "target" | null = null;
  if (!title.trim()) missing = "title";
  else if (!targetDate) missing = "target";

  return {
    title,
    baseDate,
    targetDate,
    setTitle,
    field,
    openField,
    viewYear: Math.floor(monthIndex / 12),
    viewMonth: monthIndex % 12,
    showsMonths,
    moveMonth,
    toggleMonths,
    selectMonth,
    minDate,
    maxDate,
    selectDate,
    missing,
    isDirty:
      title !== initial.title ||
      baseDate !== initial.baseDate ||
      form.targetDate !== initial.targetDate,
  };
}
