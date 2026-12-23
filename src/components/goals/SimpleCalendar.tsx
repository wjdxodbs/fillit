import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { MAX_FONT_SCALE } from "../../constants/fontScale";
import {
  CROP_COLORS,
  FLAG_COLOR,
  SIGN_COLORS,
  SOIL_INK_COLORS,
  SOIL_TILE_COLOR,
} from "../../constants/gardenPalette";
import { WEEKDAYS } from "../../constants/gridConstants";
import {
  CALENDAR_WEEKS,
  useCalendarGrid,
} from "../../hooks/goals/useCalendarGrid";
import { formatDateComponents, parseDateStr } from "../../utils/dateUtils";
import { StaticPicture } from "../common/StaticPicture";
import { tintNight, tintNightCrop } from "../home/garden/island";
import {
  TRAVELER_BADGE_SIZE,
  createTravelerPicture,
  type SceneDate,
} from "./scene/hills";

const TILE_GAP = 5;
const CROP_INK = "#1f0d02";

type SimpleCalendarProps = {
  year: number;
  /** 0-indexed */
  month: number;
  minDate: string;
  maxDate: string;
  baseDate: string;
  targetDate: string;
  rowHeight: number;
  isCompact: boolean;
  date: SceneDate;
  fontFamily?: string;
  onSelectDate: (dateStr: string) => void;
  onMoveMonth: (months: number) => void;
};

/** 하루가 밭 한 칸인 달력. 출발일부터 도착일까지 도착 달의 작물 색으로 찬다 */
export const SimpleCalendar = React.memo(function SimpleCalendar({
  year,
  month,
  minDate,
  maxDate,
  baseDate,
  targetDate,
  rowHeight,
  isCompact,
  date,
  fontFamily,
  onSelectDate,
  onMoveMonth,
}: SimpleCalendarProps) {
  const weeks = useCalendarGrid(year, month);
  const { isDark } = date;
  const travelerPicture = useMemo(() => createTravelerPicture(date), [date]);
  const canGoPrev = formatDateComponents(year, month, 1) > minDate;
  const canGoNext = formatDateComponents(year, month, 31) < maxDate;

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

  const arrow = (months: 1 | -1, isEnabled: boolean) => (
    <Pressable
      onPress={() => onMoveMonth(months)}
      disabled={!isEnabled}
      hitSlop={{ top: 4, bottom: 16 }}
      accessibilityRole="button"
      accessibilityLabel={months > 0 ? "다음 달" : "이전 달"}
      accessibilityState={{ disabled: !isEnabled }}
      style={({ pressed }) => [
        styles.arrow,
        !isEnabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Ionicons
        name={months > 0 ? "chevron-forward" : "chevron-back"}
        size={22}
        color={SOIL_INK_COLORS.main}
      />
    </Pressable>
  );

  return (
    <View>
      <View style={[styles.header, isCompact && styles.compactHeader]}>
        {arrow(-1, canGoPrev)}
        <Text
          style={styles.month}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          accessibilityLiveRegion="polite"
        >
          {year}년 {month + 1}월
        </Text>
        {arrow(1, canGoNext)}
      </View>
      {/* 화살표의 hitSlop이 이 줄까지 내려온다 */}
      <View
        style={styles.week}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {WEEKDAYS.map((weekday) => (
          <Text
            key={weekday}
            style={[styles.weekday, isCompact && styles.compactWeekday]}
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
              const isBetween =
                baseDate !== "" && dateStr > baseDate && dateStr < targetDate;
              const isEnabled = dateStr >= minDate && dateStr <= maxDate;
              const isPlanted = isBase || isTarget || isBetween;
              const role = [isBase && "출발일", isTarget && "도착일"]
                .filter(Boolean)
                .join(", ");
              return (
                <Pressable
                  key={weekday}
                  style={styles.cell}
                  disabled={!isEnabled}
                  onPress={() => onSelectDate(dateStr)}
                  accessibilityRole="button"
                  accessibilityLabel={`${month + 1}월 ${day}일 ${WEEKDAYS[weekday]}요일${role && `, ${role}`}`}
                  accessibilityState={{
                    disabled: !isEnabled,
                    selected: isBase || isTarget,
                  }}
                >
                  {({ pressed }) => (
                    // 색이 없는 칸의 뷰가 생략되면 나중에 색이 찰 때 모서리가 둥글지 않다
                    <View
                      collapsable={false}
                      style={[
                        styles.tile,
                        isEnabled && soil,
                        isBetween && crop,
                        (isBase || isTarget) && styles.endTile,
                        isTarget && styles.targetTile,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.day,
                          { fontFamily },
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
                          size={isCompact ? 12 : 15}
                          color={FLAG_COLOR}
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
              left: `${((parseWeekday(baseDate) + 1) / 7) * 100}%`,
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
  );
});

function parseWeekday(dateStr: string) {
  if (!dateStr) return 0;
  const { year, month, day } = parseDateStr(dateStr);
  return new Date(year, month, day).getDay();
}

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
  month: {
    fontSize: 16,
    fontWeight: "800",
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
    fontSize: 12.5,
    fontWeight: "700",
    includeFontPadding: false,
    color: SOIL_INK_COLORS.sub,
  },
  compactWeekday: {
    lineHeight: 18,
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
    justifyContent: "space-evenly",
    backgroundColor: SIGN_COLORS.face,
  },
  targetTile: {
    borderWidth: 2,
    borderColor: FLAG_COLOR,
  },
  day: {
    fontSize: 16,
    includeFontPadding: false,
    color: SOIL_INK_COLORS.main,
  },
  plantedDay: {
    color: CROP_INK,
  },
  badge: {
    width: TRAVELER_BADGE_SIZE.width - 6,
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
    opacity: 0.6,
  },
});
