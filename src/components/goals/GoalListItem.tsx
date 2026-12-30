import React, { useMemo } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Ionicons from "@react-native-vector-icons/ionicons";
import { MAX_FONT_SCALE } from "../../constants/fontScale";
import { RED_INK_COLOR } from "../../constants/gardenPalette";
import { LIST_PRESS_DELAY, PRESSED_OPACITY } from "../../constants/press";
import { HOME_SIDE_MARGIN } from "../../hooks/useHomeLayout";
import { JUA_FONT } from "../../hooks/useJuaFont";
import { useTheme } from "../../stores/themeStore";
import type { Theme } from "../../theme";
import type { SavedDate } from "../../types";
import { formatNearDate, parseDateStr } from "../../utils/dateUtils";
import { getGoalProgress } from "../../utils/goalProgress";
import { keepWords } from "../../utils/keepWords";
import { HillBackdrop } from "./HillBackdrop";
import {
  createHillPicture,
  getHillColors,
  getHillLayout,
  getHillSize,
  type SceneDate,
} from "./scene/hills";

const MENU_SIZE = 48;
const TEXT_TOP = 15;
const TITLE_LINE_HEIGHT = 25;

const createStyles = (theme: Theme, ridgeTop: number) =>
  StyleSheet.create({
    pill: {
      position: "absolute",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 15,
      backgroundColor: "#ffffff",
      boxShadow: "0 2px 6px rgba(26,43,58,0.16)",
    },
    pillPercent: {
      fontFamily: JUA_FONT,
      fontSize: 15.5,
      includeFontPadding: false,
      color: RED_INK_COLOR,
    },
    pillLabel: {
      fontSize: 13,
      fontFamily: JUA_FONT,
      includeFontPadding: false,
      color: RED_INK_COLOR,
    },
    content: {
      paddingTop: ridgeTop + TEXT_TOP,
      paddingBottom: 16,
      paddingHorizontal: HOME_SIDE_MARGIN,
    },
    title: {
      // 오른쪽의 메뉴 표시를 피한다
      marginRight: 30,
      fontSize: 17.5,
      lineHeight: TITLE_LINE_HEIGHT,
      fontFamily: JUA_FONT,
      letterSpacing: -0.2,
      color: theme.goalInk,
    },
    details: {
      flexDirection: "row",
      // 큰 글씨에서 좁으면 날짜를 끊지 않고 남은 날을 아래로 내린다
      flexWrap: "wrap",
      alignItems: "flex-end",
      columnGap: 12,
    },
    date: {
      flexShrink: 1,
      paddingTop: 4,
      paddingBottom: 3,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: "500",
      color: theme.goalSubInk,
    },
    remaining: {
      marginLeft: "auto",
      flexDirection: "row",
      alignItems: "baseline",
      gap: 3,
    },
    number: {
      fontFamily: JUA_FONT,
      fontSize: 30,
      includeFontPadding: false,
      color: theme.goalInk,
    },
    // 한글은 같은 크기의 숫자보다 높아 메뉴 표시에 붙는다
    todayText: {
      fontSize: 26,
    },
    unit: {
      fontFamily: JUA_FONT,
      fontSize: 14.5,
      includeFontPadding: false,
      color: theme.goalInk,
    },
    pressed: {
      opacity: PRESSED_OPACITY,
    },
    menuIcon: {
      position: "absolute",
      // 글자의 첫 줄과 나란히 둔다
      top: ridgeTop + TEXT_TOP + (TITLE_LINE_HEIGHT - MENU_SIZE) / 2,
      right: 0,
      width: MENU_SIZE,
      height: MENU_SIZE,
      alignItems: "center",
      justifyContent: "center",
    },
  });

type GoalListItemProps = {
  item: SavedDate;
  /** 0이면 하늘 아래의 큰 언덕이다 */
  index: number;
  width: number;
  todayStr: string;
  date: SceneDate;
  /** 능선 뒤로 비치는 앞 언덕의 색 */
  previousColor: string;
  onPress: (item: SavedDate) => void;
};

/** 진행 중인 목표 하나가 언덕 하나다. 지난 기간만큼 여행자가 깃발 쪽으로 걸어간다. */
export const GoalListItem = React.memo(function GoalListItem({
  item,
  index,
  width,
  todayStr,
  date,
  previousColor,
  onPress,
}: GoalListItemProps) {
  const { theme } = useTheme();
  const { ridgeTop } = getHillSize(index);
  const styles = useMemo(
    () => createStyles(theme, ridgeTop),
    [theme, ridgeTop],
  );
  const {
    totalDays,
    elapsedDays,
    progressPercent,
    daysToTarget,
    daysToStart,
    status,
  } = getGoalProgress(item.baseDate, item.targetDate, todayStr);

  const month = parseDateStr(item.targetDate).month;
  const ratio = elapsedDays / totalDays;
  // 목록에서 넘겨받으면 목표 하나만 바뀌어도 모든 언덕을 다시 그린다
  const color = useMemo(
    () => getHillColors(date, month, index),
    [date, month, index],
  );
  const picture = useMemo(
    () =>
      createHillPicture({ width, index, status, ratio, month, color, date }),
    [width, index, status, ratio, month, color, date],
  );
  const { pill } = getHillLayout({ width, index, status, ratio });

  const targetLabel = `${formatNearDate(item.targetDate, todayStr)}까지`;
  const spokenState = {
    waiting: `시작 전, ${daysToStart}일 뒤 시작, ${targetLabel}`,
    walking: `${daysToTarget}일 남음, ${targetLabel}, 기간의 ${progressPercent}% 지남`,
    today: "오늘이 목표일",
    arrived: `${targetLabel}, 도착`,
  }[status];

  return (
    <View style={{ backgroundColor: previousColor }}>
      <HillBackdrop
        ridgeTop={ridgeTop}
        pictureRidgeTop={ridgeTop}
        color={color}
        picture={picture}
      />
      <Pressable
        onPress={() => onPress(item)}
        unstable_pressDelay={LIST_PRESS_DELAY}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${spokenState}`}
        accessibilityHint="기간을 보고 수정하거나 삭제해요"
      >
        {({ pressed }) => (
          <>
            <View style={[styles.pill, pill, { top: ridgeTop + pill.top }]}>
              {status === "waiting" ? (
                <Text style={styles.pillLabel} maxFontSizeMultiplier={1}>
                  시작 전
                </Text>
              ) : (
                <Text style={styles.pillPercent} maxFontSizeMultiplier={1}>
                  {progressPercent}%
                </Text>
              )}
            </View>
            {/* 말풍선은 꼬리가 그림에 있어 함께 흐려지지 않으므로 그대로 둔다 */}
            <View style={[styles.content, pressed && styles.pressed]}>
              <Text style={styles.title} numberOfLines={2}>
                {keepWords(item.title)}
              </Text>
              <View style={styles.details}>
                <Text style={styles.date}>{targetLabel}</Text>
                <View style={styles.remaining}>
                  <Text
                    style={[
                      styles.number,
                      status === "today" && styles.todayText,
                    ]}
                    maxFontSizeMultiplier={MAX_FONT_SCALE}
                  >
                    {status === "today"
                      ? "오늘"
                      : status === "waiting"
                        ? daysToStart
                        : daysToTarget}
                  </Text>
                  {status !== "today" && (
                    <Text style={styles.unit}>
                      {status === "waiting" ? "일 뒤 시작" : "일 남음"}
                    </Text>
                  )}
                </View>
              </View>
            </View>
            <View style={[styles.menuIcon, pressed && styles.pressed]}>
              <Ionicons
                name="ellipsis-vertical"
                size={18}
                color={theme.goalInk}
              />
            </View>
          </>
        )}
      </Pressable>
    </View>
  );
});
