import React, { useCallback, useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { MAX_FONT_SCALE, SHEET_MAX_FONT_SCALE } from "../../constants/fontScale";
import {
  DEEP_SOIL_COLORS,
  PEBBLE_COLOR,
  RED_INK_COLOR,
  SIGN_COLORS,
  SOIL_BUTTON_COLORS,
  SOIL_INK_COLORS,
} from "../../constants/gardenPalette";
import { useGoalProgress } from "../../hooks/goals/useGoalProgress";
import { useBottomSheet } from "../../hooks/useBottomSheet";
import { HOME_SIDE_MARGIN } from "../../hooks/useHomeLayout";
import { useJuaFont } from "../../hooks/useJuaFont";
import { useTodayStr } from "../../hooks/useTodayStr";
import { useGoalMenuStore } from "../../stores/goalMenuStore";
import { useTheme } from "../../stores/themeStore";
import type { SavedDate } from "../../types";
import {
  formatNearDate,
  fromDateStr,
  parseDateStr,
} from "../../utils/dateUtils";
import { getYearProgress } from "../../utils/yearProgress";
import { BottomSheet } from "../common/BottomSheet";
import { StaticPicture } from "../common/StaticPicture";
import { tintNight } from "../home/garden/island";
import { HillBackdrop } from "./HillBackdrop";
import { SoilButton } from "./SoilButton";
import {
  FIELD_BLEED,
  createFieldPicture,
  getFieldLayout,
} from "./scene/field";
import {
  HERO_HILL,
  createHillPicture,
  getHillLayout,
  getSkyColor,
} from "./scene/hills";

/** 큰 언덕의 그림 위에 하늘을 더 두는 높이 */
const SKY_TOP = 20;
const RIDGE_TOP = SKY_TOP + HERO_HILL.ridgeTop;
const STAMP_SIZE = 58;
/** 창 위로 남겨 두는 높이. 여기를 눌러 창을 닫는다 */
const MIN_BACKDROP_HEIGHT = 48;

const TEXT_COLOR = SOIL_INK_COLORS.main;
const DELETE_INK = "#ffd3da";

/** 흙에 박힌 돌. 버튼 줄에서 잰 자리로, 글자와 시스템 버튼을 피한다 */
const PEBBLES = [
  { width: 6, left: -9, bottom: -9 },
  { width: 6, left: "27%", bottom: -14 },
  { width: 10, left: "80%", bottom: -12 },
] as const;

type WordsProps = {
  words: string[];
  label: string;
  style: StyleProp<ViewStyle>;
  textStyle: StyleProp<TextStyle>;
};

/** 좁으면 묶음 사이에서만 줄을 바꾼다. 안드로이드는 한글을 낱말 중간에서도 끊는다 */
function Words({ words, label, style, textStyle }: WordsProps) {
  return (
    <View style={[styles.words, style]} accessible accessibilityLabel={label}>
      {words.map((word) => (
        <Text
          key={word}
          style={textStyle}
          maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
        >
          {word}
        </Text>
      ))}
    </View>
  );
}

type GoalItemMenuProps = {
  goal: SavedDate;
  onEdit: () => void;
  onDelete: () => void;
};

/**
 * 고른 목표의 언덕과 하루가 한 칸인 밭을 보여주고 할 일을 고르는 창. 도착한 목표는 삭제만 한다.
 * 날짜가 비었거나 깨진 목표도 지울 수 있게 제목과 삭제 버튼은 늘 보여준다.
 */
export function GoalItemMenu({ goal, onEdit, onDelete }: GoalItemMenuProps) {
  const setMenu = useGoalMenuStore((state) => state.setMenu);
  const { close, ...sheet } = useBottomSheet(
    useCallback(() => setMenu(null), [setMenu]),
  );
  const { isDark } = useTheme();
  const { width, height: screenHeight } = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  const jua = { fontFamily: useJuaFont().fontFamily };
  const todayStr = useTodayStr();
  const { title, baseDate, targetDate } = goal;
  const {
    totalDays,
    elapsedDays,
    progressPercent,
    daysToTarget,
    daysToStart,
    status: periodStatus,
  } = useGoalProgress(baseDate, targetDate, todayStr);

  // 날짜가 깨졌으면 NaN이다
  const hasPeriod = totalDays >= 1;
  const status = hasPeriod ? periodStatus : "arrived";

  const night = (color: string) => tintNight(color, isDark);
  const soilTop = night(DEEP_SOIL_COLORS.top);
  const soilBottom = night(DEEP_SOIL_COLORS.bottom);
  const pebbleColor = { backgroundColor: night(PEBBLE_COLOR) };

  const isArrived = status === "arrived";
  const month = parseDateStr(targetDate).month;
  const ratio = isArrived ? 1 : elapsedDays / totalDays;
  const date = useMemo(
    () => ({
      yearRatio: getYearProgress(fromDateStr(todayStr)).ratio,
      isDark,
    }),
    [todayStr, isDark],
  );
  const picture = useMemo(
    () =>
      createHillPicture({
        width,
        index: 0,
        status,
        ratio,
        month,
        color: { top: soilTop, bottom: soilBottom },
        date,
      }),
    [width, status, ratio, month, soilTop, soilBottom, date],
  );
  const { pill } = getHillLayout({ width, index: 0, status, ratio });

  const maxHeight = screenHeight - insets.top - MIN_BACKDROP_HEIGHT;
  const [isTooTall, setIsTooTall] = useState(false);
  const fieldWidth = width - HOME_SIDE_MARGIN * 2;
  const fieldHeight = hasPeriod
    ? getFieldLayout(fieldWidth, totalDays).height
    : 0;
  const hasField =
    hasPeriod && !isTooTall && RIDGE_TOP + fieldHeight < maxHeight;
  const fieldPicture = useMemo(
    () =>
      hasField
        ? createFieldPicture({
            width: fieldWidth,
            totalDays,
            elapsedDays,
            isArrived,
            month,
            isDark,
          })
        : null,
    [hasField, fieldWidth, totalDays, elapsedDays, isArrived, month, isDark],
  );
  // 글자 높이는 재 봐야 안다. 창이 올라오기 전에 재므로 밭이 빠지는 것은 보이지 않는다
  const handleContentLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    if (nativeEvent.layout.height > maxHeight) setIsTooTall(true);
  };

  const startLabel = formatNearDate(baseDate, todayStr);
  // 끝 날짜의 연도는 시작한 해와 다를 때만 붙는다
  const endLabel = formatNearDate(targetDate, baseDate);
  const dayWords = {
    waiting: [`총 ${totalDays}일`],
    walking: [`${totalDays}일 중`, `${elapsedDays}일째`],
    today: [`${totalDays}일 중`, `${elapsedDays}일째`],
    arrived: [`${totalDays}일을 걸었어요`],
  }[status];

  return (
    <BottomSheet
      {...sheet}
      close={close}
      style={{ backgroundColor: getSkyColor("top", date) }}
    >
      <HillBackdrop
        ridgeTop={RIDGE_TOP}
        pictureRidgeTop={HERO_HILL.ridgeTop}
        color={{ top: soilTop, bottom: soilBottom }}
        picture={picture}
      />
      {!isArrived && (
        <View style={[styles.pill, pill, { top: RIDGE_TOP + pill.top }]}>
          {status === "waiting" ? (
            <Text style={styles.pillLabel} maxFontSizeMultiplier={1}>
              시작 전
            </Text>
          ) : (
            <Text
              style={[styles.pillPercent, jua]}
              maxFontSizeMultiplier={1}
              accessibilityLabel={`기간의 ${progressPercent}% 지남`}
            >
              {progressPercent}%
            </Text>
          )}
        </View>
      )}

      <View
        style={[styles.content, { paddingBottom: 15 + insets.bottom }]}
        onLayout={handleContentLayout}
      >
        <View style={isArrived && hasPeriod && styles.arrivedInfo}>
          <Text
            accessibilityRole="header"
            numberOfLines={2}
            maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
            style={styles.title}
          >
            {title}
          </Text>
          {hasPeriod && (
            <>
              <Words
                words={[`${startLabel} ~`, endLabel]}
                label={`${startLabel}부터 ${endLabel}까지`}
                style={styles.period}
                textStyle={styles.periodText}
              />
              <View style={styles.details}>
                <Words
                  words={dayWords}
                  label={dayWords.join(" ")}
                  style={styles.days}
                  textStyle={styles.daysText}
                />
                {status === "today" && (
                  <Text
                    style={[styles.number, styles.todayText, jua]}
                    maxFontSizeMultiplier={MAX_FONT_SCALE}
                  >
                    오늘
                  </Text>
                )}
                {(status === "waiting" || status === "walking") && (
                  <View style={styles.remaining} accessible>
                    <Text
                      style={[styles.number, jua]}
                      maxFontSizeMultiplier={MAX_FONT_SCALE}
                    >
                      {status === "waiting" ? daysToStart : daysToTarget}
                    </Text>
                    <Text
                      style={
                        status === "waiting"
                          ? styles.waitingUnit
                          : [styles.unit, jua]
                      }
                      maxFontSizeMultiplier={MAX_FONT_SCALE}
                    >
                      {status === "waiting" ? "일 뒤 시작" : "일 남음"}
                    </Text>
                  </View>
                )}
              </View>
              {isArrived && (
                <View style={styles.stampArea}>
                  <View style={styles.stamp}>
                    <View style={styles.stampOuterRing} />
                    <View style={styles.stampInnerRing} />
                    <Text style={styles.stampText} maxFontSizeMultiplier={1}>
                      도착
                    </Text>
                  </View>
                </View>
              )}
            </>
          )}
        </View>
        {fieldPicture && (
          <View
            style={[
              styles.field,
              {
                height: FIELD_BLEED.top + fieldHeight + FIELD_BLEED.bottom,
              },
            ]}
            pointerEvents="none"
          >
            <StaticPicture
              style={StyleSheet.absoluteFill}
              picture={fieldPicture}
            />
          </View>
        )}
        <View style={styles.actions}>
          {PEBBLES.map((pebble) => (
            <View
              key={pebble.left}
              style={[styles.pebble, pebbleColor, pebble]}
            />
          ))}
          {!isArrived && (
            <SoilButton
              icon="create-outline"
              label="수정"
              {...SIGN_COLORS}
              onPress={() => close(onEdit)}
            />
          )}
          <SoilButton
            icon="trash-outline"
            label="삭제"
            face={night(SOIL_BUTTON_COLORS.face)}
            shade={night(SOIL_BUTTON_COLORS.shade)}
            ink={DELETE_INK}
            onPress={() => close(onDelete)}
          />
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  pill: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: "#ffffff",
  },
  pillPercent: {
    fontSize: 15.5,
    includeFontPadding: false,
    color: RED_INK_COLOR,
  },
  pillLabel: {
    fontSize: 13,
    fontWeight: "800",
    includeFontPadding: false,
    color: RED_INK_COLOR,
  },
  content: {
    paddingTop: RIDGE_TOP + 23,
    paddingHorizontal: HOME_SIDE_MARGIN,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "800",
    letterSpacing: -0.2,
    color: TEXT_COLOR,
  },
  details: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
  },
  words: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 4,
  },
  period: {
    paddingTop: 6,
  },
  periodText: {
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: "600",
    color: SOIL_INK_COLORS.sub,
  },
  days: {
    flexShrink: 1,
    paddingTop: 10,
    paddingBottom: 3,
  },
  daysText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
    color: TEXT_COLOR,
  },
  remaining: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 3,
  },
  number: {
    fontSize: 34,
    includeFontPadding: false,
    color: TEXT_COLOR,
  },
  // 한글은 같은 크기의 숫자보다 높다
  todayText: {
    fontSize: 29.5,
  },
  unit: {
    fontSize: 16,
    includeFontPadding: false,
    color: TEXT_COLOR,
  },
  // Jua 글꼴 파일에 없는 글자다
  waitingUnit: {
    fontSize: 16,
    fontWeight: "700",
    includeFontPadding: false,
    color: TEXT_COLOR,
  },
  // 오른쪽의 도장을 피한다
  arrivedInfo: {
    paddingRight: STAMP_SIZE + 14,
  },
  stampArea: {
    position: "absolute",
    top: 0,
    right: 2,
    bottom: 0,
    justifyContent: "center",
  },
  stamp: {
    width: STAMP_SIZE,
    height: STAMP_SIZE,
    borderRadius: STAMP_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: TEXT_COLOR,
    transform: [{ rotate: "-9deg" }],
  },
  stampOuterRing: {
    position: "absolute",
    width: 53.4,
    height: 53.4,
    borderRadius: 26.7,
    borderWidth: 2.4,
    borderColor: RED_INK_COLOR,
  },
  stampInnerRing: {
    position: "absolute",
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: RED_INK_COLOR,
  },
  stampText: {
    fontSize: 16,
    fontWeight: "800",
    includeFontPadding: false,
    color: RED_INK_COLOR,
  },
  // 그림이 밭보다 큰 만큼 당긴다
  field: {
    marginTop: 14 - FIELD_BLEED.top,
    marginBottom: 6 - FIELD_BLEED.bottom,
    marginHorizontal: -FIELD_BLEED.side,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
  },
  pebble: {
    position: "absolute",
    height: 4.4,
    borderRadius: 5,
  },
});
