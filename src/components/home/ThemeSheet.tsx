import React, { useCallback, useEffect, useMemo, useRef } from "react";
import {
  Animated,
  BackHandler,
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
import { SIGN_COLORS } from "../../constants/gardenPalette";
import { useTodayStr } from "../../hooks/useTodayStr";
import { useThemeSheetStore } from "../../stores/themeSheetStore";
import { useTheme, type ThemeMode } from "../../stores/themeStore";
import { fromDateStr } from "../../utils/dateUtils";
import { getYearProgress } from "../../utils/yearProgress";
import {
  SELECTED_WINDOW_LIFT,
  WINDOW_MODES,
  createThemeSheetPicture,
  getThemeSheetLayout,
} from "./garden/themeWindows";

// 이보다 큰 글씨는 폭 320 화면에서 옆 창문의 이름과 겹친다
const MAX_FONT_SCALE = 1.3;

// Skia 화면은 글자보다 늦게 준비된다. 바로 올리면 글자만 먼저 올라온다
const OPEN_DELAY = 120;

const OPTIONS: Record<ThemeMode, { label: string; caption?: string }> = {
  light: { label: "라이트" },
  system: { label: "시스템", caption: "폰 설정 따름" },
  dark: { label: "다크" },
};

/**
 * 땅속 창문 세 개로 테마를 고르는 창. 시스템 버튼 자리의 색이 흙과 이어지도록 Modal을 쓰지
 * 않고 앱 화면 맨 위에 그린다. Modal은 그 색을 폰 설정에 따라 스스로 정한다.
 */
function ThemeSheet() {
  const setOpen = useThemeSheetStore((state) => state.setOpen);
  const { themeMode, isDark, setThemeMode } = useTheme();
  const { width } = useSafeAreaFrame();
  const { bottom } = useSafeAreaInsets();
  const fontScale = Math.min(useWindowDimensions().fontScale, MAX_FONT_SCALE);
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

  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(layout.height)).current;
  const isClosing = useRef(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 280,
        delay: OPEN_DELAY,
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdropOpacity, translateY]);

  const { height } = layout;
  const close = useCallback(
    (selectedMode?: ThemeMode) => {
      // 닫히는 동안 또 누르면 테마가 두 번 바뀌므로 첫 번째만 받는다
      if (isClosing.current) return;
      isClosing.current = true;
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: height,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setOpen(false);
        if (selectedMode) setThemeMode(selectedMode);
      });
    },
    [backdropOpacity, translateY, height, setOpen, setThemeMode],
  );

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        close();
        return true;
      },
    );
    return () => subscription.remove();
  }, [close]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      accessibilityViewIsModal
      onAccessibilityEscape={() => close()}
    >
      <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={() => close()}
        />
      </Animated.View>
      <Animated.View
        style={[styles.sheet, { height, transform: [{ translateY }] }]}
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
            maxFontSizeMultiplier={MAX_FONT_SCALE}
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
                onPress={() => close(mode)}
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
                        maxFontSizeMultiplier={MAX_FONT_SCALE}
                        style={[styles.labelText, selected && styles.signText]}
                      >
                        {label}
                      </Text>
                    </View>
                    {caption && (
                      <Text
                        maxFontSizeMultiplier={MAX_FONT_SCALE}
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
      </Animated.View>
    </View>
  );
}

type ThemeSheetHostProps = {
  /** 테마 창이 덮을 앱 화면 */
  children: React.ReactNode;
};

/** 앱 화면 위에 테마 창을 겹친다. 열려 있는 동안 뒤는 스크린 리더가 읽지 않는다 */
export function ThemeSheetHost({ children }: ThemeSheetHostProps) {
  const isOpen = useThemeSheetStore((state) => state.isOpen);
  return (
    <>
      {/* collapsable이 없으면 여닫을 때 화면 전체가 떼였다 붙어 Skia 그림이 깜빡일 수 있다 */}
      <View
        collapsable={false}
        style={styles.app}
        accessibilityElementsHidden={isOpen}
        importantForAccessibility={isOpen ? "no-hide-descendants" : "auto"}
      >
        {children}
      </View>
      {isOpen && <ThemeSheet />}
    </>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(8,12,36,0.34)",
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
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
    fontSize: 18,
    fontWeight: "700",
    color: "#fff6df",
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
    fontWeight: "700",
    color: "#fbeed9",
    includeFontPadding: false,
  },
  signText: {
    color: SIGN_COLORS.ink,
  },
  caption: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#ecd6b8",
    includeFontPadding: false,
  },
});
