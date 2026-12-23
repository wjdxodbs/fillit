import React from "react";
import { StyleSheet, TouchableOpacity } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme, type ThemeMode } from "../stores/themeStore";
import { useThemeSheetStore } from "../stores/themeSheetStore";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

const TRIGGER_ICONS: Record<ThemeMode, IoniconName> = {
  light: "sunny-outline",
  dark: "moon-outline",
  system: "phone-portrait-outline",
};

type ThemeSelectorProps = {
  /** 누르는 영역의 한 변. 아이콘은 그 절반 크기다 */
  size: number;
};

export const ThemeSelector = React.memo(function ThemeSelector({
  size,
}: ThemeSelectorProps) {
  const { theme, themeMode } = useTheme();
  const setOpen = useThemeSheetStore((state) => state.setOpen);

  return (
    <TouchableOpacity
      onPress={() => setOpen(true)}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityRole="button"
      accessibilityLabel="테마 변경"
      style={[styles.trigger, { width: size, height: size }]}
    >
      <Ionicons name={TRIGGER_ICONS[themeMode]} size={size / 2} color={theme.homeInk} />
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  trigger: {
    alignItems: "center",
    justifyContent: "center",
  },
});
