import React, { useMemo, useState } from "react";
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { MAX_FONT_SCALE } from "../../constants/fontScale";
import { PRESSED_OPACITY } from "../../constants/press";
import { HOME_SIDE_MARGIN } from "../../hooks/useHomeLayout";
import { JUA_FONT } from "../../hooks/useJuaFont";
import { useTheme } from "../../stores/themeStore";
import type { Theme } from "../../theme";
import { formatYearPercent, type YearProgress } from "../../utils/yearProgress";
import { ThemeSelector } from "../ThemeSelector";

const BUTTON_HEIGHT = 48;
const MIN_TOUCH_HEIGHT = 48;

const createStyles = (theme: Theme, scale: number) =>
  StyleSheet.create({
    header: {
      height: 48 * scale,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingLeft: HOME_SIDE_MARGIN,
      // 아이콘(누르는 영역 안쪽 12)의 오른쪽 끝을 아래 버튼과 맞춘다
      paddingRight: HOME_SIDE_MARGIN - 12 * scale,
    },
    date: {
      fontSize: Math.max(14, 16 * scale),
      fontFamily: JUA_FONT,
      color: theme.homeInk,
    },
    percent: {
      alignSelf: "flex-start",
      marginLeft: HOME_SIDE_MARGIN - 2 * scale,
    },
    percentText: {
      fontFamily: JUA_FONT,
      fontSize: 86 * scale,
      lineHeight: 94 * scale,
      includeFontPadding: false,
      color: theme.homeInk,
    },
    percentDecimal: {
      fontSize: 44 * scale,
    },
    percentUnit: {
      fontSize: 25 * scale,
    },
    buttons: {
      flexDirection: "row",
      gap: 8 * scale,
      paddingHorizontal: HOME_SIDE_MARGIN,
    },
    button: {
      flex: 1,
      height: BUTTON_HEIGHT * scale,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16 * scale,
      borderRadius: 16 * scale,
      borderCurve: "continuous",
      backgroundColor: theme.homeButtonBg,
    },
    buttonActive: {
      backgroundColor: theme.homeButtonActiveBg,
    },
    buttonLabel: {
      fontSize: Math.max(13, 15 * scale),
      fontWeight: "500",
      color: theme.homeInk,
    },
    buttonValue: {
      fontFamily: JUA_FONT,
      fontSize: 24 * scale,
      includeFontPadding: false,
      color: theme.homeInk,
    },
    buttonTextActive: {
      color: theme.homeButtonActiveInk,
    },
    pressed: {
      opacity: PRESSED_OPACITY,
    },
  });

type YearSummaryProps = {
  progress: YearProgress;
  dateLabel: string;
  scale: number;
};

/** 날짜, 퍼센트, 지난 날과 남은 날. 숫자나 버튼을 누르면 지남과 남음이 바뀐다. */
export function YearSummary({
  progress,
  dateLabel,
  scale,
}: YearSummaryProps) {
  const { theme } = useTheme();
  const styles = useMemo(
    () => createStyles(theme, scale),
    [theme, scale],
  );
  const [showsRemaining, setShowsRemaining] = useState(false);

  const getPercent = (isRemaining: boolean) =>
    formatYearPercent(
      isRemaining ? progress.leftPercent : progress.gonePercent,
    );
  const getUnit = (isRemaining: boolean) => (isRemaining ? "남음" : "지남");
  const percent = getPercent(showsRemaining);
  const unit = getUnit(showsRemaining);
  const [whole, decimal] = percent.split(".");
  const show = (isRemaining: boolean) => {
    setShowsRemaining(isRemaining);
    // 숫자가 바뀐 것은 화면에만 나타나므로 스크린 리더에 알린다
    if (isRemaining !== showsRemaining) {
      AccessibilityInfo.announceForAccessibility(
        `${getPercent(isRemaining)}% ${getUnit(isRemaining)}`,
      );
    }
  };
  // 버튼이 줄어드는 작은 화면에서도 누르는 높이는 지킨다
  const buttonSlop = Math.max(0, (MIN_TOUCH_HEIGHT - BUTTON_HEIGHT * scale) / 2);
  const options = [
    { label: "지난 날", days: progress.day, isRemaining: false },
    { label: "남은 날", days: progress.remaining, isRemaining: true },
  ];

  return (
    <View pointerEvents="box-none">
      <View style={styles.header} pointerEvents="box-none">
        <Text style={styles.date} maxFontSizeMultiplier={MAX_FONT_SCALE}>
          {dateLabel}
        </Text>
        <ThemeSelector size={48 * scale} />
      </View>
      <Pressable
        style={({ pressed }) => [styles.percent, pressed && styles.pressed]}
        onPress={() => show(!showsRemaining)}
        accessibilityRole="button"
        accessibilityLabel={`${percent}% ${unit}`}
        accessibilityHint={`${showsRemaining ? "지난" : "남은"} 비율로 바꿔요`}
      >
        {/* maxFontSizeMultiplier는 줄 높이가 커지는 것을 막지 못한다 */}
        <Text style={styles.percentText} allowFontScaling={false}>
          {whole}
          <Text style={styles.percentDecimal}>
            {decimal === undefined ? "%" : `.${decimal}%`}
          </Text>
          <Text style={styles.percentUnit}> {unit}</Text>
        </Text>
      </Pressable>
      <View style={styles.buttons} pointerEvents="box-none">
        {options.map(({ label, days, isRemaining }) => {
          const isActive = showsRemaining === isRemaining;
          return (
            <Pressable
              key={label}
              style={({ pressed }) => [
                styles.button,
                isActive && styles.buttonActive,
                pressed && styles.pressed,
              ]}
              onPress={() => show(isRemaining)}
              hitSlop={{ top: buttonSlop, bottom: buttonSlop }}
              accessibilityRole="button"
              accessibilityLabel={`${label} ${days}일`}
              accessibilityState={{ selected: isActive }}
            >
              <Text
                style={[styles.buttonLabel, isActive && styles.buttonTextActive]}
                maxFontSizeMultiplier={MAX_FONT_SCALE}
              >
                {label}
              </Text>
              <Text
                style={[styles.buttonValue, isActive && styles.buttonTextActive]}
                maxFontSizeMultiplier={1}
              >
                {days}일
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
