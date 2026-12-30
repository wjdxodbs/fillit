import { Pressable, StyleSheet } from "react-native";
import Ionicons from "@react-native-vector-icons/ionicons";
import { PRESSED_OPACITY } from "../constants/press";
import { useSheetStore } from "../stores/sheetStore";
import { useTheme } from "../stores/themeStore";

type ThemeSelectorProps = {
  /** 누르는 영역의 한 변. 아이콘은 그 절반 크기다 */
  size: number;
};

/** 테마 창을 여는 버튼. 알림, 위젯, 문의를 알려 주는 앱 정보도 그 안에 있다 */
export function ThemeSelector({ size }: ThemeSelectorProps) {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={() => useSheetStore.setState({ isThemeOpen: true })}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityRole="button"
      accessibilityLabel="테마와 앱 정보"
      style={({ pressed }) => [
        styles.trigger,
        { width: size, height: size },
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name="settings-outline" size={size / 2} color={theme.homeInk} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  trigger: {
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
