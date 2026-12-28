import { create } from "zustand";
import type { GoalInput, SavedDate } from "../types";

interface SheetStore {
  isThemeOpen: boolean;
  isInfoOpen: boolean;
  /** 메뉴를 연 목표. 닫혀 있으면 null */
  menu: { goal: SavedDate; onEdit: () => void; onDelete: () => void } | null;
  /** 목표를 쓰는 창. goal이 null이면 새 목표다. draft는 앱이 꺼지기 전에 쓰던 내용이다 */
  form: {
    goal: SavedDate | null;
    draft?: GoalInput;
    onSave: (input: GoalInput) => Promise<void>;
  } | null;
}

/**
 * 화면의 버튼과 앱 맨 위에 그리는 창들이 함께 쓰는 열림 상태.
 * 한 창이 닫히는 동안 다음 창이 열리므로 창마다 따로 둔다
 */
export const useSheetStore = create<SheetStore>()(() => ({
  isThemeOpen: false,
  isInfoOpen: false,
  menu: null,
  form: null,
}));
