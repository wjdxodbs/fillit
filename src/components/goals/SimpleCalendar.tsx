import React, { useMemo } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Ionicons from "@react-native-vector-icons/ionicons";
import { MAX_FONT_SCALE } from "../../constants/fontScale";
import { PRESSED_OPACITY } from "../../constants/press";
import {
  CROP_COLORS,
  FLAG_COLOR,
  SIGN_COLORS,
  SOIL_INK_COLORS,
  SOIL_TILE_COLOR,
  tintNight,
  tintNightCrop,
} from "../../constants/gardenPalette";
import { WEEKDAYS } from "../../constants/gridConstants";
import {
  CALENDAR_WEEKS,
  useCalendarGrid,
} from "../../hooks/goals/useCalendarGrid";
import { toMonthIndex } from "../../hooks/goals/useGoalForm";
import { JUA_FONT } from "../../hooks/useJuaFont";
import { fromDateStr, parseDateStr } from "../../utils/dateUtils";
import { StaticPicture } from "../common/StaticPicture";
import {
  TRAVELER_BADGE_SIZE,
  createTravelerPicture,
  type SceneDate,
} from "./scene/hills";

const TILE_GAP = 5;
/** 목표일 칸의 깃발과 오른쪽 테두리 사이 */
const FLAG_GAP = 3;
const CROP_INK = "#1f0d02";
/** 요일 줄까지 눌리게 한다 */
const HEADER_HIT_SLOP = { top: 4, bottom: 16 };
/** 열두 달을 놓는 줄마다의 첫 달 */
const MONTH_ROWS = [0, 3, 6, 9];
const MONTH_COLUMNS = [0, 1, 2];

type SimpleCalendarProps = {
  year: number;
  /** 0-indexed */
  month: number;
  /** 날짜 대신 그 해의 열두 달을 보여줄지 */
  showsMonths: boolean;
  minDate: string;
  maxDate: string;
  baseDate: string;
  targetDate: string;
  rowHeight: number;
  isCompact: boolean;
  date: SceneDate;
  onSelectDate: (dateStr: string) => void;
  onMoveMonth: (months: number) => void;
  onToggleMonths: () => void;
  /** monthIndex는 연도 * 12 + 월이다 */
  onSelectMonth: (monthIndex: number) => void;
};

/**
 * 하루가 밭 한 칸인 달력. 시작일부터 목표일까지 목표일이 있는 달의 작물 색으로 찬다.
 * 위의 연월을 누르면 열두 달이 나와 먼 달로 바로 갈 수 있다
 */
export const SimpleCalendar = React.memo(function SimpleCalendar({
  year,
  month,
  showsMonths,
  minDate,
  maxDate,
  baseDate,
  targetDate,
  rowHeight,
  isCompact,
  date,
  onSelectDate,
  onMoveMonth,
  onToggleMonths,
  onSelectMonth,
}: SimpleCalendarProps) {
  const weeks = useCalendarGrid(year, month);
  const isLargeText = useWindowDimensions().fontScale > MAX_FONT_SCALE;
  const { isDark } = date;
  const flagSize = isCompact ? 12 : 15;
  const travelerPicture = useMemo(() => createTravelerPicture(date), [date]);
  const minMonth = toMonthIndex(minDate);
  const maxMonth = toMonthIndex(maxDate);
  const firstMonth = year * 12;
  const canGoPrev = (showsMonths ? firstMonth : firstMonth + month) > minMonth;
  const canGoNext =
    (showsMonths ? firstMonth + 11 : firstMonth + month) < maxMonth;

  const soil = { backgroundColor: tintNight(SOIL_TILE_COLOR, isDark) };
  const cropColor = targetDate
    ? CROP_COLORS[parseDateStr(targetDate).month]
    : undefined;
  const crop = cropColor && {
    backgroundColor: tintNightCrop(cropColor, isDark),
  };

  const baseWeek = weeks.findIndex((week) =>
    week.some((cell) => cell?.dateStr === baseDate),
  );

  const getTileStyle = (
    {
      isBase,
      isTarget,
      isBetween,
      isEnabled,
    }: Record<"isBase" | "isTarget" | "isBetween" | "isEnabled", boolean>,
    pressed: boolean,
  ) => [
    styles.tile,
    isEnabled && soil,
    isBetween && crop,
    (isBase || isTarget) && styles.endTile,
    isTarget && styles.targetTile,
    pressed && styles.pressed,
  ];
  const getRole = (isBase: boolean, isTarget: boolean) =>
    [isBase && ", 시작일", isTarget && ", 목표일"].filter(Boolean).join("");

  const arrow = (direction: 1 | -1, isEnabled: boolean) => (
    <Pressable
      onPress={() => onMoveMonth(showsMonths ? direction * 12 : direction)}
      disabled={!isEnabled}
      hitSlop={HEADER_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={`${direction > 0 ? "다음" : "이전"} ${showsMonths ? "해" : "달"}`}
      accessibilityState={{ disabled: !isEnabled }}
      style={({ pressed }) => [
        styles.arrow,
        !isEnabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Ionicons
        name={direction > 0 ? "chevron-forward" : "chevron-back"}
        size={22}
        color={SOIL_INK_COLORS.main}
      />
    </Pressable>
  );

  const renderMonth = (item: number) => {
    const index = firstMonth + item;
    const isBase = index === toMonthIndex(baseDate);
    const isTarget = targetDate !== "" && index === toMonthIndex(targetDate);
    const isBetween =
      targetDate !== "" &&
      index > toMonthIndex(baseDate) &&
      index < toMonthIndex(targetDate);
    const isEnabled = index >= minMonth && index <= maxMonth;
    const isPlanted = isBase || isTarget || isBetween;
    const state = { isBase, isTarget, isBetween, isEnabled };
    return (
      <Pressable
        key={item}
        style={styles.cell}
        disabled={!isEnabled}
        onPress={() => onSelectMonth(index)}
        accessibilityRole="button"
        accessibilityLabel={`${year}년 ${item + 1}월${getRole(isBase, isTarget)}`}
        accessibilityState={{
          disabled: !isEnabled,
          selected: isBase || isTarget,
        }}
      >
        {({ pressed }) => (
          <View collapsable={false} style={getTileStyle(state, pressed)}>
            <Text
              style={[
                styles.monthText,
                isPlanted && styles.plantedDay,
                !isPlanted && !isEnabled && styles.disabled,
              ]}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
            >
              {item + 1}월
            </Text>
          </View>
        )}
      </Pressable>
    );
  };

  const title = showsMonths ? `${year}년` : `${year}년 ${month + 1}월`;

  return (
    <View>
      <View style={[styles.header, isCompact && styles.compactHeader]}>
        {arrow(-1, canGoPrev)}
        <Pressable
          onPress={onToggleMonths}
          hitSlop={HEADER_HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel={title}
          accessibilityHint={showsMonths ? "날짜를 골라요" : "다른 달을 골라요"}
          accessibilityState={{ expanded: showsMonths }}
          accessibilityLiveRegion="polite"
          style={({ pressed }) => [styles.title, pressed && styles.pressed]}
        >
          <Text style={styles.titleText} maxFontSizeMultiplier={MAX_FONT_SCALE}>
            {title}
          </Text>
          <Ionicons
            name={showsMonths ? "caret-up" : "caret-down"}
            size={12}
            color={SOIL_INK_COLORS.main}
          />
        </Pressable>
        {arrow(1, canGoNext)}
      </View>
      {/* 화살표와 연월의 hitSlop이 요일 줄까지 내려온다 */}
      <View pointerEvents="box-none">
        <View
          // 열두 달을 고르는 동안에도 자리를 지켜 창의 높이가 그대로다
          style={showsMonths && styles.hidden}
          pointerEvents={showsMonths ? "none" : "box-none"}
          accessibilityElementsHidden={showsMonths}
          importantForAccessibility={
            showsMonths ? "no-hide-descendants" : "auto"
          }
        >
          <View
            style={styles.week}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {WEEKDAYS.map((weekday) => (
              <Text
                key={weekday}
                style={[
                  styles.weekday,
                  isCompact && styles.compactWeekday,
                  isLargeText && styles.naturalLine,
                ]}
                maxFontSizeMultiplier={MAX_FONT_SCALE}
              >
                {weekday}
              </Text>
            ))}
          </View>
          <View style={{ height: rowHeight * CALENDAR_WEEKS }}>
            {weeks.map((week, weekIndex) => (
              <View key={weekIndex} style={[styles.week, { height: rowHeight }]}>
                {week.map((cell, weekday) => {
                  if (!cell) return <View key={weekday} style={styles.cell} />;
                  const { day, dateStr } = cell;
                  const isBase = dateStr === baseDate;
                  const isTarget = dateStr === targetDate;
                  const isBetween = dateStr > baseDate && dateStr < targetDate;
                  const isEnabled = dateStr >= minDate && dateStr <= maxDate;
                  const isPlanted = isBase || isTarget || isBetween;
                  const state = { isBase, isTarget, isBetween, isEnabled };
                  return (
                    <Pressable
                      key={weekday}
                      style={styles.cell}
                      disabled={!isEnabled}
                      onPress={() => onSelectDate(dateStr)}
                      accessibilityRole="button"
                      accessibilityLabel={`${month + 1}월 ${day}일 ${WEEKDAYS[weekday]}요일${getRole(isBase, isTarget)}`}
                      accessibilityState={{
                        disabled: !isEnabled,
                        selected: isBase || isTarget,
                      }}
                    >
                      {({ pressed }) => (
                        // 색이 없는 칸의 뷰가 생략되면 나중에 색이 찰 때 모서리가 둥글지 않다
                        <View
                          collapsable={false}
                          style={getTileStyle(state, pressed)}
                        >
                          <Text
                            style={[
                              styles.day,
                              isPlanted && styles.plantedDay,
                              !isPlanted && !isEnabled && styles.disabled,
                            ]}
                            // 좁은 칸에서 숫자가 커지면 옆의 그림과 겹친다
                            maxFontSizeMultiplier={
                              isCompact && (isBase || isTarget) ? 1 : MAX_FONT_SCALE
                            }
                          >
                            {day}
                          </Text>
                          {isTarget && (
                            <Ionicons
                              name="flag"
                              size={flagSize}
                              color={FLAG_COLOR}
                              style={[styles.flag, { width: flagSize + FLAG_GAP }]}
                            />
                          )}
                          {/* 여행자는 아래에서 따로 그리므로 자리만 비운다 */}
                          {isBase && !isTarget && <View style={styles.badge} />}
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ))}
            {/* 달을 넘길 때마다 Skia 뷰를 새로 만들지 않게 하나를 옮겨 쓴다 */}
            <View
              pointerEvents="none"
              style={[
                styles.traveler,
                {
                  top: rowHeight * (baseWeek + 1) - TILE_GAP / 2,
                  left: `${((fromDateStr(baseDate).getDay() + 1) / 7) * 100}%`,
                  opacity: baseWeek >= 0 && baseDate !== targetDate ? 1 : 0,
                },
              ]}
            >
              <StaticPicture
                style={StyleSheet.absoluteFill}
                picture={travelerPicture}
              />
            </View>
          </View>
        </View>
        {showsMonths && (
          <View style={StyleSheet.absoluteFill}>
            {MONTH_ROWS.map((row) => (
              <View key={row} style={styles.monthRow}>
                {MONTH_COLUMNS.map((column) => renderMonth(row + column))}
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  header: {
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  compactHeader: {
    height: 28,
  },
  arrow: {
    width: `${100 / 7}%`,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    height: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
  },
  titleText: {
    fontSize: 16,
    fontFamily: JUA_FONT,
    includeFontPadding: false,
    color: SOIL_INK_COLORS.main,
  },
  week: {
    flexDirection: "row",
  },
  weekday: {
    flex: 1,
    lineHeight: 22,
    textAlign: "center",
    fontSize: 13,
    fontWeight: "500",
    includeFontPadding: false,
    color: SOIL_INK_COLORS.sub,
  },
  compactWeekday: {
    lineHeight: 18,
  },
  // 안드로이드의 lineHeight는 글씨 크기 한도를 모르고 계속 커진다
  naturalLine: {
    lineHeight: undefined,
  },
  hidden: {
    opacity: 0,
  },
  monthRow: {
    flex: 1,
    flexDirection: "row",
  },
  monthText: {
    fontFamily: JUA_FONT,
    fontSize: 16,
    includeFontPadding: false,
    color: SOIL_INK_COLORS.main,
  },
  // 칸 사이의 틈도 눌리게 안쪽에 둔다
  cell: {
    flex: 1,
    padding: TILE_GAP / 2,
  },
  tile: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
  },
  endTile: {
    backgroundColor: SIGN_COLORS.face,
  },
  targetTile: {
    borderWidth: 2,
    borderColor: FLAG_COLOR,
  },
  // 글자 폭에 딱 맞추면 픽셀 반올림으로 1px이 모자라 뒷자리가 다음 줄로 밀린다
  day: {
    flexGrow: 1,
    minWidth: 20,
    textAlign: "center",
    fontFamily: JUA_FONT,
    fontSize: 16,
    includeFontPadding: false,
    color: SOIL_INK_COLORS.main,
  },
  plantedDay: {
    color: CROP_INK,
  },
  // 폭 320 화면에서는 깃발과 여행자가 숫자에 자리를 내준다
  flag: {
    flexShrink: 1,
  },
  badge: {
    width: TRAVELER_BADGE_SIZE.width - 2,
    flexShrink: 1,
  },
  traveler: {
    position: "absolute",
    width: TRAVELER_BADGE_SIZE.width,
    height: TRAVELER_BADGE_SIZE.height,
    marginTop: -TRAVELER_BADGE_SIZE.height - 1,
    marginLeft: -TRAVELER_BADGE_SIZE.width - TILE_GAP / 2,
  },
  disabled: {
    opacity: 0.42,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
