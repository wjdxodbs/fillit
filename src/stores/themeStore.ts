import { Appearance, useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { darkTheme, lightTheme, type Theme } from "../theme";

export type ThemeMode = "light" | "dark" | "system";

interface ThemeStore {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
}

const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({
      themeMode: "system",
      setThemeMode: (mode) => set({ themeMode: mode }),
    }),
    {
      name: "app_theme_mode",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// 삭제 확인처럼 폰이 그리는 창도 앱의 테마를 따르게 한다. 저장해 둔 테마를 읽었을 때도 불린다
useThemeStore.subscribe(({ themeMode }) =>
  Appearance.setColorScheme(themeMode === "system" ? "unspecified" : themeMode),
);

export function useTheme(): {
  theme: Theme;
  themeMode: ThemeMode;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => void;
} {
  const { themeMode, setThemeMode } = useThemeStore();
  const systemScheme = useColorScheme();

  const isDark =
    themeMode === "system" ? systemScheme !== "light" : themeMode === "dark";

  return {
    theme: isDark ? darkTheme : lightTheme,
    themeMode,
    isDark,
    setThemeMode,
  };
}
