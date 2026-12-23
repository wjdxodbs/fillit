import { useCallback, useState } from "react";
import type { SavedDate } from "../../types";
import {
  addDays,
  addMonths,
  fromDateStr,
  getDaysBetween,
} from "../../utils/dateUtils";
import { useDatePickerState, type DateField } from "./useDatePickerState";

const isValidDate = (dateStr: string) =>
  !Number.isNaN(fromDateStr(dateStr).getTime());

const later = (a: string, b: string) => (a > b ? a : b);
const earlier = (a: string, b: string) => (a < b ? a : b);

/** 목표를 쓰는 창의 값과 날짜 규칙. goal이 없으면 오늘 출발하는 새 목표다 */
export function useGoalForm(goal: SavedDate | null, todayStr: string) {
  const [initial] = useState(() => {
    const { title, baseDate, targetDate } = goal ?? {
      title: "",
      baseDate: todayStr,
      targetDate: "",
    };
    return {
      title,
      // 깨진 날짜는 비워서 다시 고르게 한다
      baseDate: isValidDate(baseDate) ? baseDate : "",
      targetDate: isValidDate(targetDate) ? targetDate : "",
    };
  });
  const [form, setForm] = useState(initial);
  const { title, baseDate } = form;

  // 지난 날을 도착일로 고르면 바로 도착한 목표가 되어 다시 고칠 수 없다
  const tomorrow = addDays(todayStr, 1);
  // 창을 연 채 자정을 넘겨 도착일이 지나면 다시 고르게 한다. 원래 도착일은 그대로 둘 수 있다
  const isExpired =
    form.targetDate !== initial.targetDate && form.targetDate < tomorrow;
  const targetDate = isExpired ? "" : form.targetDate;

  const minTarget = baseDate ? later(tomorrow, addDays(baseDate, 1)) : tomorrow;
  const maxTarget = later(addMonths(todayStr, 12), initial.targetDate);
  const minBase = initial.baseDate
    ? earlier(todayStr, initial.baseDate)
    : todayStr;
  const maxBase = addDays(maxTarget, -1);

  const { field, viewYear, viewMonth, openPicker, moveMonth } =
    useDatePickerState(
      baseDate ? "target" : "base",
      baseDate ? targetDate || minTarget : todayStr,
    );

  const setTitle = useCallback(
    (value: string) => setForm((prev) => ({ ...prev, title: value })),
    [],
  );

  const openField = (next: DateField) =>
    openPicker(
      next,
      next === "base" ? baseDate || todayStr : targetDate || minTarget,
    );

  const selectTarget = useCallback(
    (dateStr: string) => {
      setForm((prev) => ({ ...prev, targetDate: dateStr }));
      openPicker("target", dateStr);
    },
    [openPicker],
  );

  const selectDate = useCallback(
    (dateStr: string) => {
      if (field === "target") {
        selectTarget(dateStr);
        return;
      }
      // 출발일보다 이르거나 같은 도착일은 다시 고른다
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
    [field, targetDate, tomorrow, openPicker, selectTarget],
  );

  // 이미 출발한 목표는 오늘부터 센다
  const quickStart = baseDate ? later(baseDate, todayStr) : todayStr;
  const quickTargets = [
    { label: "한 달 뒤", dateStr: addMonths(quickStart, 1) },
    { label: "100일 뒤", dateStr: addDays(quickStart, 100) },
    { label: "1년 뒤", dateStr: addMonths(quickStart, 12) },
  ].filter(({ dateStr }) => dateStr <= maxTarget);

  let missing: "title" | DateField | null = null;
  if (!title.trim()) missing = "title";
  else if (!baseDate) missing = "base";
  else if (!targetDate) missing = "target";

  return {
    title,
    baseDate,
    targetDate,
    setTitle,
    field,
    openField,
    viewYear,
    viewMonth,
    moveMonth,
    minDate: field === "base" ? minBase : minTarget,
    maxDate: field === "base" ? maxBase : maxTarget,
    selectDate,
    quickTargets,
    selectTarget,
    missing,
    isDirty:
      title !== initial.title ||
      baseDate !== initial.baseDate ||
      targetDate !== initial.targetDate,
    /** 도착일까지 남은 날. 아직 출발 전이면 출발일부터 센다 */
    daysToTarget: targetDate ? getDaysBetween(quickStart, targetDate) - 1 : null,
  };
}
