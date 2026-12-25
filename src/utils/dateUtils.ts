export const DAY_MS = 24 * 60 * 60 * 1000;

/** 두 날짜(YYYY-MM-DD) 사이의 일수. 양 끝 날을 모두 센다. 날짜가 비었거나 깨졌으면 NaN이다 */
export function getDaysBetween(baseStr: string, targetStr: string): number {
  // 시간 없는 날짜는 UTC로 읽으므로 서머타임의 영향을 받지 않는다
  return (Date.parse(targetStr) - Date.parse(baseStr)) / DAY_MS + 1;
}

/** Date → "YYYY-MM-DD" (로컬 시간 기준) */
export function toDateStr(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function addDays(dateStr: string, days: number): string {
  const { year, month, day } = parseDateStr(dateStr);
  return toDateStr(new Date(year, month, day + days));
}

/** 옮긴 달에 그 날짜가 없으면 그달의 마지막 날로 한다 */
export function addMonths(dateStr: string, months: number): string {
  const { year, month, day } = parseDateStr(dateStr);
  const lastDay = new Date(year, month + months + 1, 0).getDate();
  return toDateStr(new Date(year, month + months, Math.min(day, lastDay)));
}

/** 올해면 "M월 D일", 아니면 "YYYY년 M월 D일" */
export function formatNearDate(dateStr: string, todayStr: string): string {
  const { year, month, day } = parseDateStr(dateStr);
  const monthDay = `${month + 1}월 ${day}일`;
  return year === parseDateStr(todayStr).year
    ? monthDay
    : `${year}년 ${monthDay}`;
}

/** "YYYY-MM-DD" → { year, month(0-indexed), day } */
export function parseDateStr(dateStr: string): {
  year: number;
  month: number;
  day: number;
} {
  const [y, m, d] = dateStr.split("-").map(Number);
  return { year: y, month: m - 1, day: d };
}

/** "YYYY-MM-DD" → Date (로컬 자정 기준) */
export function fromDateStr(dateStr: string): Date {
  const { year, month, day } = parseDateStr(dateStr);
  return new Date(year, month, day);
}
