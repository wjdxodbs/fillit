import React, { useEffect, useMemo } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
  useWindowDimensions,
} from "react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { SkiaPictureView } from "@shopify/react-native-skia";
import { setButtonStyleAsync } from "expo-navigation-bar";
import {
  GROUND_HEADROOM,
  GROUND_HEIGHT,
  LANDMARK_HEIGHT,
  createGroundPicture,
} from "../components/home/garden/ground";
import { SIGN_COLORS } from "../constants/gardenPalette";
import { useHomeLayout } from "../hooks/useHomeLayout";
import { useTodayStr } from "../hooks/useTodayStr";
import { useTheme } from "../stores/themeStore";
import { fromDateStr } from "../utils/dateUtils";
import { getYearProgress } from "../utils/yearProgress";

const SIGN_HEIGHT = 23;
const SIGN_BOTTOM = 11;
const MAX_FONT_SCALE = 1.2;
// 안드로이드 9까지는 시스템 바가 투명하지 않아 버튼 색을 시스템에 맡긴다
const MIN_TRANSPARENT_NAV_API = 29;

const LABELS: Record<string, string> = { Home: "홈", Dates: "목표" };

/** 화면 맨 아래의 땅이 탭 바다. 집은 홈, 깃발은 목표이고 고른 쪽이 크게 선다. */
export function GroundTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const { isDark } = useTheme();
  const systemScheme = useColorScheme();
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

  const { tabBarStyle } = descriptors[state.routes[state.index].key].options;
  const isHidden =
    (tabBarStyle as { display?: string } | undefined)?.display === "none";
  // 흙은 테마와 상관없이 어둡고, 땅을 숨긴 화면의 바탕은 테마를 따른다
  const systemButtonStyle = !isHidden || isDark ? "light" : "dark";

  // 시스템 테마가 바뀌면 안드로이드가 버튼 색을 되돌리므로 그때도 다시 정한다
  useEffect(() => {
    if (
      Platform.OS === "android" &&
      Platform.Version >= MIN_TRANSPARENT_NAV_API
    ) {
      setButtonStyleAsync(systemButtonStyle).catch(() => {
        // 실패하면 시스템이 정한 버튼 색으로 남는다
      });
    }
  }, [systemButtonStyle, systemScheme]);

  // 숨길 때 없애면 다시 나타날 때 땅이 이름보다 늦게 그려져 깜빡이므로 투명하게만 한다
  return (
    <View
      accessibilityRole="tablist"
      pointerEvents={isHidden ? "none" : "box-none"}
      accessibilityElementsHidden={isHidden}
      importantForAccessibility={isHidden ? "no-hide-descendants" : "auto"}
      style={[
        styles.container,
        { height: GROUND_HEADROOM + GROUND_HEIGHT + insets.bottom },
        isHidden && styles.hidden,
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
            activeOpacity={0.65}
            onPress={onPress}
            focusable={!isHidden}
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
  hidden: {
    opacity: 0,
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
    fontWeight: "700",
    color: "#f1dfc8",
    includeFontPadding: false,
  },
  signText: {
    color: SIGN_COLORS.ink,
  },
});
