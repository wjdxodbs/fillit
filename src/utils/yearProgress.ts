import { DAY_MS } from "./dateUtils";

export type YearProgress = {
  year: number;
  /** 0-indexed */
  month: number;
  /** 1월 1일 = 1 */
  day: number;
  /** 지난 비율(0~1). 하늘과 땅의 계절을 정한다 */
  ratio: number;
  remaining: number;
  /** 소수 첫째 자리까지의 지난 비율. 마지막 날에만 100이 된다 */
  gonePercent: number;
  leftPercent: number;
};

/** 1월 1일부터 그 달 1일 전까지의 일수. month가 12면 한 해의 일수다. 서머타임이 없는 UTC로 센다 */
const getDaysBefore = (year: number, month: number) =>
  (Date.UTC(year, month, 1) - Date.UTC(year, 0, 1)) / DAY_MS;

export function getYearProgress(date: Date): YearProgress {
  const year = date.getFullYear();
  const day = getDaysBefore(year, date.getMonth()) + date.getDate();
  const daysInYear = getDaysBefore(year, 12);
  // 반올림하면 12월 31일 전에 100%가 될 수 있어 내림한다. 0.1% 단위의 정수로 계산한다
  const goneTenths = Math.floor((day * 1000) / daysInYear);
  return {
    year,
    month: date.getMonth(),
    day,
    ratio: day / daysInYear,
    remaining: daysInYear - day,
    gonePercent: goneTenths / 10,
    leftPercent: (1000 - goneTenths) / 10,
  };
}

/** 화면과 스크린 리더, 위젯이 함께 쓰는 퍼센트 숫자. 0과 100에는 소수점을 붙이지 않는다 */
export const formatYearPercent = (percent: number) =>
  percent % 100 === 0 ? String(percent) : percent.toFixed(1);

export type MonthSpan = {
  days: number;
  /** 그 달 1일 전까지 지난 일수 */
  daysBefore: number;
};

export function getMonthSpans(year: number): MonthSpan[] {
  return Array.from({ length: 12 }, (_, month) => ({
    days: new Date(year, month + 1, 0).getDate(),
    daysBefore: getDaysBefore(year, month),
  }));
}
