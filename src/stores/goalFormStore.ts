import { create } from "zustand";
import type { SavedDate } from "../types";

export type GoalInput = Omit<SavedDate, "id">;

interface GoalForm {
  /** 고칠 목표. 새 목표면 null */
  goal: SavedDate | null;
  onSave: (input: GoalInput) => Promise<void>;
}

interface GoalFormStore {
  /** 열려 있는 창. 닫혀 있으면 null */
  form: GoalForm | null;
  setForm: (form: GoalForm | null) => void;
}

/** 목표 화면과 앱 맨 위에 그리는 목표 추가·수정 창이 함께 쓰는 열림 상태 */
export const useGoalFormStore = create<GoalFormStore>()((set) => ({
  form: null,
  setForm: (form) => set({ form }),
}));
