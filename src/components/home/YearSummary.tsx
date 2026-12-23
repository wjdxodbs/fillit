import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MAX_FONT_SCALE } from "../../constants/fontScale";
import { HOME_SIDE_MARGIN } from "../../hooks/useHomeLayout";
import { useTheme } from "../../stores/themeStore";
import type { Theme } from "../../theme";
import type { YearProgress } from "../../utils/yearProgress";
import { ThemeSelector } from "../ThemeSelector";

const BUTTON_HEIGHT = 48;
const MIN_TOUCH_HEIGHT = 48;

const createStyles = (theme: Theme, scale: number, fontFamily?: string) =>
  StyleSheet.create({
    header: {
      height: 48 * scale,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingLeft: HOME_SIDE_MARGIN * scale,
      // 아이콘(누르는 영역 안쪽 12)의 오른쪽 끝을 아래 버튼과 맞춘다
      paddingRight: (HOME_SIDE_MARGIN - 12) * scale,
    },
    date: {
      fontSize: 16 * scale,
      fontWeight: "700",
      color: theme.homeInk,
    },
    dayOfYear: {
      marginTop: 6 * scale,
      marginLeft: HOME_SIDE_MARGIN * scale,
      fontSize: 15 * scale,
      lineHeight: 20 * scale,
      fontWeight: "600",
      color: theme.homeInk,
    },
    percent: {
      alignSelf: "flex-start",
      marginLeft: 18 * scale,
    },
    percentText: {
      fontFamily,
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
      paddingHorizontal: HOME_SIDE_MARGIN * scale,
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
      fontSize: 15 * scale,
      fontWeight: "600",
      color: theme.homeInk,
    },
    buttonValue: {
      fontFamily,
      fontSize: 24 * scale,
      includeFontPadding: false,
      color: theme.homeInk,
    },
    buttonTextActive: {
      color: theme.homeButtonActiveInk,
    },
  });

type YearSummaryProps = {
  progress: YearProgress;
  dateLabel: string;
  scale: number;
  fontFamily?: string;
};

/** 날짜, 퍼센트, 지난 날과 남은 날. 숫자나 버튼을 누르면 지남과 남음이 바뀐다. */
export function YearSummary({
  progress,
  dateLabel,
  scale,
  fontFamily,
}: YearSummaryProps) {
  const { theme } = useTheme();
  const styles = useMemo(
    () => createStyles(theme, scale, fontFamily),
    [theme, scale, fontFamily],
  );
  const [showsRemaining, setShowsRemaining] = useState(false);

  const percent = showsRemaining ? progress.leftPercent : progress.gonePercent;
  const unit = showsRemaining ? "남음" : "지남";
  // 0%와 100%에는 소수점을 붙이지 않는다
  const [whole, decimal] = (
    percent % 100 === 0 ? String(percent) : percent.toFixed(1)
  ).split(".");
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
      <Text style={styles.dayOfYear} maxFontSizeMultiplier={MAX_FONT_SCALE}>
        오늘은 {progress.year}년의 {progress.day}번째 날
      </Text>
      <Pressable
        style={styles.percent}
        onPress={() => setShowsRemaining((shows) => !shows)}
        accessibilityRole="button"
        accessibilityLabel={`${percent}% ${unit}`}
        accessibilityHint={`${showsRemaining ? "지난" : "남은"} 비율로 바꿉니다`}
      >
        <Text style={styles.percentText} maxFontSizeMultiplier={1}>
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
              style={[styles.button, isActive && styles.buttonActive]}
              onPress={() => setShowsRemaining(isRemaining)}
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
