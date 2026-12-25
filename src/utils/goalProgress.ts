import { getDaysBetween } from "./dateUtils";

/** 시작 전, 가는 중, 오늘이 목표일, 목표일이 지남 */
export type GoalStatus = "waiting" | "walking" | "today" | "arrived";

/** 날짜가 비었거나 깨졌으면 totalDays가 NaN이다 */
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
  if (todayStr > targetDate) status = "arrived";
  else if (daysToStart > 0) status = "waiting";
  else if (daysToTarget === 0) status = "today";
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
