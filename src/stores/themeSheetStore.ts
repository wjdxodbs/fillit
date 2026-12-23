import { create } from "zustand";

interface ThemeSheetStore {
  isOpen: boolean;
  setOpen: (isOpen: boolean) => void;
}

/** 홈의 버튼과 앱 맨 위에 그리는 테마 창이 함께 쓰는 열림 상태 */
export const useThemeSheetStore = create<ThemeSheetStore>()((set) => ({
  isOpen: false,
  setOpen: (isOpen) => set({ isOpen }),
}));
