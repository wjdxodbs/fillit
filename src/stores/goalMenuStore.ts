import { create } from "zustand";
import type { SavedDate } from "../types";

interface GoalMenu {
  goal: SavedDate;
  onEdit: () => void;
  onDelete: () => void;
}

interface GoalMenuStore {
  /** 메뉴를 연 목표. 닫혀 있으면 null */
  menu: GoalMenu | null;
  setMenu: (menu: GoalMenu | null) => void;
}

/** 목표 화면의 목표와 앱 맨 위에 그리는 메뉴가 함께 쓰는 열림 상태 */
export const useGoalMenuStore = create<GoalMenuStore>()((set) => ({
  menu: null,
  setMenu: (menu) => set({ menu }),
}));
