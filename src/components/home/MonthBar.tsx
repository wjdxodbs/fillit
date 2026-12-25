import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { CROP_COLORS } from "../../constants/gardenPalette";
import { JUA_FONT } from "../../hooks/useJuaFont";
import { useTheme } from "../../stores/themeStore";
import type { Theme } from "../../theme";
import { getMonthSpans, type YearProgress } from "../../utils/yearProgress";
import { clamp } from "./garden/random";

/** 시안 좌표 기준 높이 */
export const MONTH_BAR_HEIGHT = 49;
const MIN_FILL_WIDTH = 3;

const createStyles = (theme: Theme, scale: number) =>
  StyleSheet.create({
    panel: {
      height: MONTH_BAR_HEIGHT * scale,
      flexDirection: "row",
      gap: 4 * scale,
      paddingTop: 7 * scale,
      paddingHorizontal: 9 * scale,
      borderRadius: 15 * scale,
      borderCurve: "continuous",
      backgroundColor: theme.homePanelBg,
    },
    month: {
      flex: 1,
      alignItems: "center",
    },
    track: {
      width: "100%",
      height: 16 * scale,
      borderRadius: 5 * scale,
      borderWidth: 1,
      borderColor: theme.homeMonthBorder,
      backgroundColor: theme.homeMonthTrack,
      overflow: "hidden",
    },
    fill: {
      height: "100%",
    },
    label: {
      marginTop: 3 * scale,
      fontFamily: JUA_FONT,
      fontSize: Math.max(13, 14 * scale),
      lineHeight: Math.max(16, 17 * scale),
      includeFontPadding: false,
      color: theme.homeInk,
    },
    currentLabel: {
      color: theme.homeCurrentMonth,
    },
  });

type MonthBarProps = {
  progress: YearProgress;
  scale: number;
};

/** 열두 달이 각각 얼마나 지났는지 보여주는 막대 */
export function MonthBar({ progress, scale }: MonthBarProps) {
  const { theme } = useTheme();
  const styles = useMemo(
    () => createStyles(theme, scale),
    [theme, scale],
  );

  return (
    // 같은 내용을 숫자로 이미 읽어 주므로 화면 낭독기에서는 숨긴다
    <View
      style={styles.panel}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {getMonthSpans(progress.year).map(({ days, daysBefore }, month) => {
        const filled = clamp((progress.day - daysBefore) / days);
        return (
          <View key={month} style={styles.month}>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${filled * 100}%`,
                    // 월초의 채움이 테두리에 묻히지 않게 한다
                    minWidth: filled > 0 ? MIN_FILL_WIDTH * scale : 0,
                    backgroundColor: CROP_COLORS[month],
                  },
                ]}
              />
            </View>
            <Text
              // maxFontSizeMultiplier는 줄 높이가 커지는 것을 막지 못한다
              allowFontScaling={false}
              style={[
                styles.label,
                month === progress.month && styles.currentLabel,
              ]}
            >
              {month + 1}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
