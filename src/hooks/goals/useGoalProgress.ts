import { useMemo } from "react";
import type { HillStatus } from "../../components/goals/scene/hills";
import { getDaysBetween, getElapsedDays, calcProgress } from "../../utils/dateUtils";

export function useGoalProgress(baseDate: string, targetDate: string, todayStr: string) {
  return useMemo(() => {
    const totalDays = getDaysBetween(baseDate, targetDate);
    const elapsedDays = getElapsedDays(baseDate, targetDate, totalDays, todayStr);
    const progressPercent = calcProgress(elapsedDays, totalDays);
    // getDaysBetween은 양 끝 날을 모두 센다
    const daysToTarget = getDaysBetween(todayStr, targetDate) - 1;
    const daysToStart = getDaysBetween(todayStr, baseDate) - 1;
    let status: HillStatus = "walking";
    if (todayStr > targetDate) status = "arrived";
    else if (daysToStart > 0) status = "waiting";
    else if (daysToTarget === 0) status = "today";
    return {
      totalDays,
      elapsedDays,
      status,
      progressPercent,
      daysToTarget,
      daysToStart,
    };
  }, [baseDate, targetDate, todayStr]);
}
