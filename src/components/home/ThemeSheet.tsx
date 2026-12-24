import React, { useCallback, useMemo } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SkiaPictureView } from "@shopify/react-native-skia";
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { SHEET_MAX_FONT_SCALE } from "../../constants/fontScale";
import { SIGN_COLORS, SOIL_INK_COLORS } from "../../constants/gardenPalette";
import { useBottomSheet } from "../../hooks/useBottomSheet";
import { JUA_FONT } from "../../hooks/useJuaFont";
import { useTodayStr } from "../../hooks/useTodayStr";
import { useThemeSheetStore } from "../../stores/themeSheetStore";
import { useTheme, type ThemeMode } from "../../stores/themeStore";
import { fromDateStr } from "../../utils/dateUtils";
import { getYearProgress } from "../../utils/yearProgress";
import { BottomSheet } from "../common/BottomSheet";
import {
  SELECTED_WINDOW_LIFT,
  WINDOW_MODES,
  createThemeSheetPicture,
  getThemeSheetLayout,
} from "./garden/themeWindows";

const OPTIONS: Record<ThemeMode, { label: string; caption?: string }> = {
  light: { label: "라이트" },
  system: { label: "시스템", caption: "폰 설정 따름" },
  dark: { label: "다크" },
};

/** 땅속 창문 세 개로 테마를 고르는 창 */
export function ThemeSheet() {
  const setOpen = useThemeSheetStore((state) => state.setOpen);
  const { close, ...sheet } = useBottomSheet(
    useCallback(() => setOpen(false), [setOpen]),
  );
  const { themeMode, isDark, setThemeMode } = useTheme();
  const { width } = useSafeAreaFrame();
  const { bottom } = useSafeAreaInsets();
  const fontScale = Math.min(
    useWindowDimensions().fontScale,
    SHEET_MAX_FONT_SCALE,
  );
  const todayStr = useTodayStr();
  const layout = useMemo(
    () => getThemeSheetLayout(width, bottom, fontScale),
    [width, bottom, fontScale],
  );
  const picture = useMemo(() => {
    return createThemeSheetPicture({
      layout,
      progress: getYearProgress(fromDateStr(todayStr)).ratio,
      isDark,
      selected: themeMode,
    });
  }, [layout, todayStr, isDark, themeMode]);

  return (
    <BottomSheet
      {...sheet}
      close={close}
      backdropColor="rgba(8,12,36,0.34)"
      style={[styles.sheet, { height: layout.height }]}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <SkiaPictureView style={StyleSheet.absoluteFill} picture={picture} />
      </View>
      <View
        style={[
          styles.center,
          styles.title,
          { top: layout.titleTop, height: layout.titleHeight },
        ]}
      >
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
          style={styles.titleText}
        >
          테마
        </Text>
      </View>
      <View accessibilityRole="radiogroup" style={StyleSheet.absoluteFill}>
        {WINDOW_MODES.map((mode, i) => {
          const { label, caption } = OPTIONS[mode];
          const selected = mode === themeMode;
          return (
            <Pressable
              key={mode}
              onPress={() => close(() => setThemeMode(mode))}
              accessibilityRole="radio"
              accessibilityLabel={caption ? `${label}, ${caption}` : label}
              accessibilityState={{ checked: selected }}
              style={[
                styles.option,
                {
                  left: layout.windowLefts[i] - layout.gap / 2,
                  width: layout.windowWidth + layout.gap,
                  top: layout.windowTop,
                  height:
                    layout.captionTop +
                    layout.captionHeight -
                    layout.windowTop,
                  paddingTop: layout.labelTop - layout.windowTop,
                },
              ]}
            >
              {({ pressed }) => (
                <>
                  {pressed && (
                    <View
                      style={[
                        styles.pressedWindow,
                        {
                          top: selected ? -SELECTED_WINDOW_LIFT : 0,
                          left: layout.gap / 2,
                          width: layout.windowWidth,
                          height: layout.windowHeight,
                          borderRadius: layout.windowRadius,
                        },
                      ]}
                    />
                  )}
                  <View
                    style={[
                      styles.center,
                      styles.label,
                      { height: layout.labelHeight },
                      selected && styles.sign,
                      pressed && styles.pressedLabel,
                    ]}
                  >
                    <Text
                      maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
                      style={[styles.labelText, selected && styles.signText]}
                    >
                      {label}
                    </Text>
                  </View>
                  {caption && (
                    <Text
                      maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
                      numberOfLines={1}
                      style={[
                        styles.caption,
                        pressed && styles.pressedLabel,
                        {
                          marginTop:
                            layout.captionTop -
                            layout.labelTop -
                            layout.labelHeight,
                        },
                      ]}
                    >
                      {caption}
                    </Text>
                  )}
                </>
              )}
            </Pressable>
          );
        })}
      </View>
      {/* 땅 위는 뒤가 비쳐 보이므로 배경처럼 눌러 닫는다 */}
      <Pressable
        accessible={false}
        onPress={() => close()}
        style={[styles.sky, { height: layout.groundTop }]}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  // 땅 위로 나온 풀과 나무가 잘리지 않게 모서리를 깎지 않는다
  sheet: {
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  pressedWindow: {
    position: "absolute",
    backgroundColor: "rgba(59,31,10,0.35)",
  },
  pressedLabel: {
    opacity: 0.65,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  sky: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  title: {
    position: "absolute",
    left: 0,
    right: 0,
  },
  titleText: {
    fontSize: 20,
    fontFamily: JUA_FONT,
    letterSpacing: -0.2,
    color: SOIL_INK_COLORS.main,
    includeFontPadding: false,
  },
  option: {
    position: "absolute",
    alignItems: "center",
  },
  label: {
    paddingHorizontal: 13,
    borderRadius: 7,
  },
  sign: {
    backgroundColor: SIGN_COLORS.face,
    boxShadow: `0 2.5px 0 ${SIGN_COLORS.shade}`,
  },
  labelText: {
    fontSize: 15,
    fontFamily: JUA_FONT,
    color: "#fbeed9",
    includeFontPadding: false,
  },
  signText: {
    color: SIGN_COLORS.ink,
  },
  caption: {
    fontSize: 13,
    fontWeight: "500",
    color: SOIL_INK_COLORS.sub,
    includeFontPadding: false,
  },
});
