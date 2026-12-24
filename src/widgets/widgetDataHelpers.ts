import { getGoalProgress } from "../hooks/goals/useGoalProgress";
import type { SavedDate } from "../types";
import { formatNearDate } from "../utils/dateUtils";
import type { YearProgress } from "../utils/yearProgress";
import { readWidgetConfig } from "./widget-config";

/** 위젯과 고르는 화면에 적는 말 */
export type WidgetTexts = {
  title: string;
  detail: string;
  /** 크게 적는 숫자나 말. 날짜가 깨진 목표에는 없다 */
  number?: string;
  unit?: string;
  /** 스크린 리더가 읽는 문장 */
  spoken: string;
};

/** 위젯에 보여줄 목표. 올해를 골랐거나 목표가 지워졌으면 null이다 */
export async function findWidgetGoal(
  widgetId: number,
  goals: SavedDate[],
): Promise<SavedDate | null> {
  const config = await readWidgetConfig(widgetId);
  if (config?.mode !== "date") return null;
  return goals.find(({ id }) => id === config.id) ?? null;
}

export function getYearTexts({
  year,
  gonePercent,
  remaining,
}: YearProgress): WidgetTexts {
  const title = `${year}년`;
  const detail = remaining === 0 ? "올해 마지막 날" : `${remaining}일 남음`;
  // 홈처럼 100%에는 소수점을 붙이지 않는다
  const number = gonePercent === 100 ? "100" : gonePercent.toFixed(1);
  return {
    title,
    detail,
    number,
    unit: "% 지남",
    spoken: `${title}, ${number}% 지남, ${detail}`,
  };
}

/** 목표가 언덕의 어디쯤 있는지와 위젯에 적는 말 */
export function getGoalWidgetData(goal: SavedDate, todayStr: string) {
  const { title, baseDate, targetDate } = goal;
  const { totalDays, elapsedDays, progressPercent, daysToTarget, daysToStart, status } =
    getGoalProgress(baseDate, targetDate, todayStr);

  // 날짜가 깨졌으면 NaN이다
  if (!(totalDays >= 1)) {
    const detail = "날짜를 확인할 수 없어요";
    return {
      isBroken: true,
      status: "arrived" as const,
      ratio: 1,
      progressPercent: 0,
      texts: { title, detail, spoken: `${title}, ${detail}` } as WidgetTexts,
    };
  }

  const targetLabel = formatNearDate(targetDate, todayStr);
  const until = `${targetLabel}까지`;
  const texts: Omit<WidgetTexts, "title" | "spoken"> = {
    waiting: { detail: until, number: String(daysToStart), unit: "일 뒤 시작" },
    walking: { detail: until, number: String(daysToTarget), unit: "일 남음" },
    today: { detail: until, number: "오늘" },
    arrived: {
      detail: `${targetLabel} 완료 · ${totalDays}일을 걸었어요`,
      number: "도착",
    },
  }[status];
  const spokenState = {
    waiting: `${daysToStart}일 뒤 시작, ${until}`,
    walking: `${daysToTarget}일 남음, ${until}, 기간의 ${progressPercent}% 지남`,
    today: "오늘이 목표일",
    arrived: `${targetLabel} 완료`,
  }[status];
  return {
    isBroken: false,
    status,
    ratio: elapsedDays / totalDays,
    progressPercent,
    texts: { title, ...texts, spoken: `${title}, ${spokenState}` } as WidgetTexts,
  };
}
