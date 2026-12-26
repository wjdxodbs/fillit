import { useMemo } from "react";
import type { SceneDate } from "../components/goals/scene/hills";
import { fromDateStr } from "../utils/dateUtils";
import { getYearProgress } from "../utils/yearProgress";

/** 그림의 계절과 밤낮. 날짜나 테마가 바뀔 때만 새 값이 되어 그림의 의존값으로 쓸 수 있다 */
export function useSceneDate(todayStr: string, isDark: boolean): SceneDate {
  return useMemo(
    () => ({
      yearRatio: getYearProgress(fromDateStr(todayStr)).ratio,
      isDark,
    }),
    [todayStr, isDark],
  );
}
