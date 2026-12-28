import type { SavedDate } from "../types";
import { getDaysBetween } from "./dateUtils";

/** 시작 전, 가는 중, 오늘이 목표일, 목표일이 지남 */
export type GoalStatus = "waiting" | "walking" | "today" | "arrived";

/** 날짜가 비었거나, 없는 날이거나, 시작일이 목표일보다 뒤인지. 화면, 위젯, 알림이 함께 쓴다 */
export function hasBrokenDates({
  baseDate,
  targetDate,
}: Pick<SavedDate, "baseDate" | "targetDate">): boolean {
  // 비었거나 없는 날이면 NaN이다
  return !(getDaysBetween(baseDate, targetDate) >= 1);
}

/** 날짜가 깨진 목표(hasBrokenDates)는 지울 수 있게 도착한 목표로 다룬다. 이때 일수는 쓰지 않는다 */
export function getGoalProgress(
  baseDate: string,
  targetDate: string,
  todayStr: string,
) {
  // getDaysBetween은 양 끝 날을 모두 센다
  const totalDays = getDaysBetween(baseDate, targetDate);
  const elapsedDays = Math.max(
    Math.min(getDaysBetween(baseDate, todayStr), totalDays),
    0,
  );
  const daysToTarget = getDaysBetween(todayStr, targetDate) - 1;
  const daysToStart = getDaysBetween(todayStr, baseDate) - 1;
  let status: GoalStatus = "walking";
  if (hasBrokenDates({ baseDate, targetDate }) || todayStr > targetDate) {
    status = "arrived";
  } else if (daysToStart > 0) {
    status = "waiting";
  } else if (daysToTarget === 0) {
    status = "today";
  }
  return {
    totalDays,
    elapsedDays,
    status,
    // 도착하기 전에 100%가 되지 않게 내림한다
    progressPercent:
      totalDays > 0 ? Math.floor((elapsedDays * 100) / totalDays) : 0,
    daysToTarget,
    daysToStart,
  };
}
