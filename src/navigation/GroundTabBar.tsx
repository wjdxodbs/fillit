import React, { useMemo } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { SkiaPictureView } from "@shopify/react-native-skia";
import {
  GROUND_HEADROOM,
  GROUND_HEIGHT,
  LANDMARK_HEIGHT,
  createGroundPicture,
} from "../components/home/garden/ground";
import { MAX_FONT_SCALE } from "../constants/fontScale";
import { SIGN_COLORS } from "../constants/gardenPalette";
import { PRESSED_OPACITY } from "../constants/press";
import { useHomeLayout } from "../hooks/useHomeLayout";
import { JUA_FONT } from "../hooks/useJuaFont";
import { useLightSystemButtons } from "../hooks/useLightSystemButtons";
import { useTodayStr } from "../hooks/useTodayStr";
import { useTheme } from "../stores/themeStore";
import { fromDateStr } from "../utils/dateUtils";
import { getYearProgress } from "../utils/yearProgress";

const SIGN_HEIGHT = 23;
const SIGN_BOTTOM = 11;

const LABELS: Record<string, string> = { Home: "홈", Dates: "목표" };

/** 화면 맨 아래의 땅이 탭 바다. 집은 홈, 깃발은 목표이고 고른 쪽이 크게 선다. */
export function GroundTabBar({ state, navigation }: BottomTabBarProps) {
  const { isDark } = useTheme();
  const { insets, frame, scale } = useHomeLayout();
  const fontScale = Math.min(useWindowDimensions().fontScale, MAX_FONT_SCALE);
  const signHeight = SIGN_HEIGHT * fontScale;
  // 위로 커지면 잔디를 덮으므로 커진 만큼 아래로 내린다
  const signBottom = SIGN_BOTTOM - (signHeight - SIGN_HEIGHT);
  const todayStr = useTodayStr();
  const picture = useMemo(() => {
    return createGroundPicture({
      width: frame.width,
      bottomInset: insets.bottom,
      landmarkScale: Math.min(1, scale),
      progress: getYearProgress(fromDateStr(todayStr)).ratio,
      isDark,
      selected: state.index,
    });
  }, [todayStr, frame.width, insets.bottom, scale, isDark, state.index]);

  useLightSystemButtons();

  return (
    <View
      accessibilityRole="tablist"
      pointerEvents="box-none"
      style={[
        styles.container,
        { height: GROUND_HEADROOM + GROUND_HEIGHT + insets.bottom },
      ]}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <SkiaPictureView style={StyleSheet.absoluteFill} picture={picture} />
      </View>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const label = LABELS[route.name];

        const onPress = () => {
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name as never);
          }
        };

        return (
          <TouchableOpacity
            key={route.key}
            activeOpacity={PRESSED_OPACITY}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={focused ? { selected: true } : {}}
            style={[styles.tab, { paddingBottom: insets.bottom + signBottom }]}
          >
            <View
              style={[
                styles.label,
                { height: signHeight },
                focused && styles.sign,
              ]}
            >
              {focused && <View style={styles.nail} />}
              <Text
                maxFontSizeMultiplier={MAX_FONT_SCALE}
                style={[styles.labelText, focused && styles.signText]}
              >
                {label}
              </Text>
              {focused && <View style={styles.nail} />}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    marginTop: GROUND_HEADROOM - LANDMARK_HEIGHT,
  },
  label: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sign: {
    paddingHorizontal: 7,
    borderRadius: 7,
    backgroundColor: SIGN_COLORS.face,
    boxShadow: `0 2.5px 0 ${SIGN_COLORS.shade}`,
  },
  nail: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: "#b8935a",
  },
  labelText: {
    fontSize: 15,
    fontFamily: JUA_FONT,
    color: "#f1dfc8",
    includeFontPadding: false,
  },
  signText: {
    color: SIGN_COLORS.ink,
  },
});
