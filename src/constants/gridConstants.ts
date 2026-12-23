import type { CellState } from "../components/common/DayCell";

/** 정원 그리드 열 수 */
export const COLUMNS = 16;
/** 셀 간격 (px) */
export const CELL_GAP = 6;
/** 홈/상세 화면 좌우 패딩 합계 (content 20*2) */
export const GRID_HORIZONTAL_PADDING = 40;
/** 요일 레이블 (일~토) */
export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 셀 상태 결정 헬퍼 */
export function resolveCellState(filled: boolean, isToday: boolean): CellState {
  if (!filled) return "empty";
  if (isToday) return "today";
  return "filled";
}
