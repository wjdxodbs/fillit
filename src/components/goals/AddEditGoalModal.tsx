import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { MAX_FONT_SCALE, SHEET_MAX_FONT_SCALE } from "../../constants/fontScale";
import {
  DEEP_SOIL_COLORS,
  FLAG_COLOR,
  SIGN_COLORS,
  SOIL_BUTTON_COLORS,
  SOIL_INK_COLORS,
} from "../../constants/gardenPalette";
import type { DateField } from "../../hooks/goals/useDatePickerState";
import { useGoalForm } from "../../hooks/goals/useGoalForm";
import { useBottomSheet } from "../../hooks/useBottomSheet";
import { HOME_SIDE_MARGIN } from "../../hooks/useHomeLayout";
import { useJuaFont } from "../../hooks/useJuaFont";
import { useTodayStr } from "../../hooks/useTodayStr";
import { useGoalFormStore, type GoalInput } from "../../stores/goalFormStore";
import { useTheme } from "../../stores/themeStore";
import type { SavedDate } from "../../types";
import {
  formatNearDate,
  fromDateStr,
  getDaysBetween,
  parseDateStr,
} from "../../utils/dateUtils";
import { getYearProgress } from "../../utils/yearProgress";
import { BottomSheet } from "../common/BottomSheet";
import { tintNight } from "../home/garden/island";
import { HillBackdrop } from "./HillBackdrop";
import { SimpleCalendar } from "./SimpleCalendar";
import { SoilButton } from "./SoilButton";
import {
  HERO_HILL,
  createHillPicture,
  getSkyColor,
  type HillStatus,
} from "./scene/hills";

const TITLE_MAX_LENGTH = 30;
const PLACEHOLDER_COLOR = "#c9ae8c";

/** 하늘, 여백, 달력의 크기. ridgeTop은 창의 위에서 땅까지의 높이다 */
const ROOMY = { ridgeTop: 136, contentTop: 20, gap: 10, rowHeight: 40 };
const COMPACT = { ridgeTop: 86, contentTop: 13, gap: 7, rowHeight: 33 };
/** 시스템 영역을 뺀 창의 높이. 제목이 두 줄이면 한 줄만큼 더 커진다 */
const ROOMY_HEIGHT = 745;
const COMPACT_HEIGHT = 592;

const MISSING_LABELS = {
  title: "이름을 적어 주세요",
  base: "출발할 날을 골라 주세요",
  target: "도착할 날을 골라 주세요",
};

type AddEditGoalModalProps = {
  goal: SavedDate | null;
  onSave: (input: GoalInput) => Promise<void>;
};

/** 목표를 추가하고 고치는 창. 도착일을 고르면 풍경에 깃발이 서고 달력의 밭이 찬다 */
export function AddEditGoalModal({ goal, onSave }: AddEditGoalModalProps) {
  const setOpenForm = useGoalFormStore((state) => state.setForm);
  const titleRef = useRef<TextInput>(null);
  const { close, ...sheet } = useBottomSheet(
    useCallback(() => setOpenForm(null), [setOpenForm]),
    // 올라오는 중에 키보드를 띄우면 움직임이 끊긴다
    useCallback(() => {
      if (!goal) titleRef.current?.focus();
    }, [goal]),
  );
  const { theme, isDark } = useTheme();
  const { width, height } = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  const fontScale = Math.min(
    Math.max(useWindowDimensions().fontScale, 1),
    SHEET_MAX_FONT_SCALE,
  );
  const { fontFamily } = useJuaFont();
  const todayStr = useTodayStr();
  const form = useGoalForm(goal, todayStr);
  const { title, baseDate, targetDate, field, missing, daysToTarget } = form;
  const [isTitleFocused, setTitleFocused] = useState(!goal);
  const [isSaving, setSaving] = useState(false);
  /** 저장하거나 닫히는 동안에는 다른 동작을 받지 않는다 */
  const lockedRef = useRef(false);

  // 안드로이드는 뒤로 가기로 키보드를 내려도 포커스가 남아, 다시 포커스해도 키보드가 뜨지 않는다
  useEffect(() => {
    const subscription = Keyboard.addListener("keyboardDidHide", () =>
      titleRef.current?.blur(),
    );
    return () => subscription.remove();
  }, []);

  const availableHeight = height - insets.top - insets.bottom;
  const isCompact = availableHeight < ROOMY_HEIGHT * fontScale;
  const size = isCompact ? COMPACT : ROOMY;
  // 작은 화면에서도 남는 높이만큼 날짜를 누르기 쉽게 키운다
  const spareRowHeight = Math.floor((availableHeight - COMPACT_HEIGHT) / 6);
  const rowHeight = isCompact
    ? Math.min(
        Math.max(COMPACT.rowHeight + spareRowHeight, COMPACT.rowHeight),
        ROOMY.rowHeight,
      )
    : ROOMY.rowHeight;

  const soilTop = tintNight(DEEP_SOIL_COLORS.top, isDark);
  const soilBottom = tintNight(DEEP_SOIL_COLORS.bottom, isDark);
  const lineColor = tintNight("#c29a70", isDark);
  const soilButton = {
    face: tintNight(SOIL_BUTTON_COLORS.face, isDark),
    shade: tintNight(SOIL_BUTTON_COLORS.shade, isDark),
  };

  const isStarted = baseDate !== "" && baseDate <= todayStr;
  let status: HillStatus = "waiting";
  if (targetDate === todayStr) status = "today";
  else if (targetDate && isStarted) status = "walking";
  const ratio =
    status === "walking"
      ? getDaysBetween(baseDate, todayStr) / getDaysBetween(baseDate, targetDate)
      : 0;
  const hasTarget = targetDate !== "";
  const month = hasTarget ? parseDateStr(targetDate).month : 0;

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
        form: { hasTarget, hasSunOrMoon: !isCompact },
      }),
    [
      width,
      status,
      ratio,
      month,
      soilTop,
      soilBottom,
      date,
      hasTarget,
      isCompact,
    ],
  );

  const finish = () => {
    lockedRef.current = true;
    Keyboard.dismiss();
    close();
  };
  const requestClose = () => {
    if (lockedRef.current) return;
    if (!form.isDirty) {
      finish();
      return;
    }
    Alert.alert("쓰던 내용을 지울까요?", "저장하지 않은 내용은 사라집니다.", [
      { text: "계속 쓰기", style: "cancel" },
      { text: "지우고 닫기", style: "destructive", onPress: finish },
    ]);
  };
  // 잘못 눌러 쓰던 내용을 잃지 않게 한다
  const handleBackdropPress = () => {
    if (lockedRef.current) return;
    if (form.isDirty) Keyboard.dismiss();
    else finish();
  };

  const openField = (next: DateField) => {
    Keyboard.dismiss();
    form.openField(next);
  };
  const { selectDate, selectTarget } = form;
  const handleSelectDate = useCallback(
    (dateStr: string) => {
      Keyboard.dismiss();
      selectDate(dateStr);
    },
    [selectDate],
  );
  const handleMissingPress = () => {
    if (missing === "title") titleRef.current?.focus();
    else if (missing) openField(missing);
  };
  const handleTitleSubmit = () => {
    if (!targetDate) form.openField("target");
  };

  const handleSave = async () => {
    if (lockedRef.current) return;
    lockedRef.current = true;
    setSaving(true);
    Keyboard.dismiss();
    try {
      // 이름은 한 줄이다. 붙여 넣은 줄바꿈은 띄어쓰기로 바꾼다
      await onSave({
        title: title.trim().replace(/\s*\n\s*/g, " "),
        baseDate,
        targetDate,
      });
      // 닫히는 동안 또 저장되지 않게 잠근 채로 닫는다
      close();
    } catch {
      lockedRef.current = false;
      setSaving(false);
      Alert.alert(
        "저장 실패",
        "목표를 저장하지 못했습니다. 다시 시도해주세요.",
      );
    }
  };

  const renderDateBox = (box: DateField, label: string, dateStr: string) => {
    const isActive = field === box && !isTitleFocused;
    const value = dateStr ? formatNearDate(dateStr, todayStr) : "날짜 고르기";
    return (
      <Pressable
        onPress={() => openField(box)}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value}`}
        accessibilityHint="달력에서 고릅니다"
        accessibilityState={{ selected: field === box }}
        style={[
          styles.box,
          styles.dateBox,
          isCompact && styles.compactBox,
          { borderColor: lineColor },
          isActive && styles.activeBox,
        ]}
      >
        <Text
          style={[styles.boxLabel, isActive && styles.activeLabel]}
          maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
        >
          {label}
        </Text>
        <Text
          style={[styles.dateText, !dateStr && styles.placeholder]}
          maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
        >
          {value}
        </Text>
      </Pressable>
    );
  };

  const heading = goal ? "목표 수정" : "새 목표";
  const saveLabel = goal ? "저장" : "깃발 세우기";

  return (
    <BottomSheet
      {...sheet}
      close={close}
      onBack={requestClose}
      onBackdropPress={handleBackdropPress}
      style={{
        maxHeight: height - insets.top,
        backgroundColor: getSkyColor("top", date),
      }}
    >
      <ScrollView
        style={styles.scroll}
        bounces={false}
        overScrollMode="never"
        keyboardShouldPersistTaps="handled"
      >
        <HillBackdrop
          ridgeTop={size.ridgeTop}
          pictureRidgeTop={HERO_HILL.ridgeTop}
          color={{ top: soilTop, bottom: soilBottom }}
          picture={picture}
        />

        <View style={[styles.header, isCompact && styles.compactHeader]}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={[styles.heading, { color: theme.homeInk }]}
          >
            {heading}
          </Text>
          {daysToTarget !== null && (
            <DaysLabel
              days={daysToTarget}
              isStarted={isStarted}
              isEditing={goal !== null}
              color={theme.homeInk}
              fontFamily={fontFamily}
            />
          )}
        </View>

        <View
          style={[
            styles.content,
            {
              marginTop: size.ridgeTop + size.contentTop,
              gap: size.gap,
            },
          ]}
        >
          <Pressable
            accessible={false}
            onPress={() => titleRef.current?.focus()}
            style={[
              styles.box,
              isCompact && styles.compactBox,
              { borderColor: lineColor },
              isTitleFocused && styles.activeBox,
            ]}
          >
            <View style={styles.titleLabels}>
              <Text
                style={[styles.boxLabel, isTitleFocused && styles.activeLabel]}
                maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
              >
                목표 이름
              </Text>
              <Text
                style={styles.boxLabel}
                maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
                accessibilityLabel={`${TITLE_MAX_LENGTH}자 중 ${title.length}자`}
              >
                {title.length}/{TITLE_MAX_LENGTH}
              </Text>
            </View>
            <TextInput
              ref={titleRef}
              style={styles.titleInput}
              value={title}
              onChangeText={form.setTitle}
              onFocus={() => setTitleFocused(true)}
              onBlur={() => setTitleFocused(false)}
              onSubmitEditing={handleTitleSubmit}
              submitBehavior="blurAndSubmit"
              returnKeyType="done"
              multiline
              scrollEnabled={false}
              maxLength={TITLE_MAX_LENGTH}
              maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
              placeholder="예: 토익 900점 넘기"
              placeholderTextColor={PLACEHOLDER_COLOR}
              selectionColor={FLAG_COLOR}
              accessibilityLabel="목표 이름"
            />
          </Pressable>

          <View style={[styles.row, { gap: size.gap }]}>
            {renderDateBox("base", "출발", baseDate)}
            {renderDateBox("target", "도착", targetDate)}
          </View>

          <View style={[styles.row, styles.quickRow]}>
            {field === "base" ? (
              <Text
                style={styles.hint}
                maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
              >
                출발할 날을 눌러 주세요
              </Text>
            ) : (
              form.quickTargets.map(({ label, dateStr }) => (
                <Pressable
                  key={label}
                  onPress={() => {
                    Keyboard.dismiss();
                    selectTarget(dateStr);
                  }}
                  hitSlop={{ top: 6, bottom: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel={`${label} 도착`}
                  accessibilityState={{ selected: dateStr === targetDate }}
                  style={({ pressed }) => [
                    styles.quick,
                    dateStr === targetDate && styles.selectedQuick,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={styles.quickText}
                    maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
                    numberOfLines={1}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))
            )}
          </View>

          <SimpleCalendar
            year={form.viewYear}
            month={form.viewMonth}
            minDate={form.minDate}
            maxDate={form.maxDate}
            baseDate={baseDate}
            targetDate={targetDate}
            rowHeight={rowHeight}
            isCompact={isCompact}
            date={date}
            fontFamily={fontFamily}
            onSelectDate={handleSelectDate}
            onMoveMonth={form.moveMonth}
          />
        </View>
      </ScrollView>

      <View
        style={[
          styles.row,
          styles.actions,
          {
            paddingBottom: (isCompact ? 10 : 15) + insets.bottom,
            backgroundColor: soilBottom,
          },
        ]}
      >
        <SoilButton
          label="취소"
          {...soilButton}
          ink={SOIL_INK_COLORS.sub}
          style={styles.cancel}
          onPress={requestClose}
        />
        {missing ? (
          <Pressable
            onPress={handleMissingPress}
            accessibilityRole="button"
            style={[styles.missing, { borderColor: lineColor }]}
          >
            <Text
              style={styles.missingText}
              maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {MISSING_LABELS[missing]}
            </Text>
          </Pressable>
        ) : (
          <SoilButton
            icon={goal ? undefined : "flag"}
            iconColor={FLAG_COLOR}
            label={saveLabel}
            {...SIGN_COLORS}
            isBusy={isSaving}
            onPress={handleSave}
          />
        )}
      </View>
    </BottomSheet>
  );
}

type DaysLabelProps = {
  days: number;
  isStarted: boolean;
  isEditing: boolean;
  color: string;
  fontFamily?: string;
};

/** 제목 옆의 남은 날. 고치는 중에는 목록과 같은 말을 쓴다 */
function DaysLabel({
  days,
  isStarted,
  isEditing,
  color,
  fontFamily,
}: DaysLabelProps) {
  const number = (
    <Text style={[styles.days, { fontFamily }]}>
      {isStarted && isEditing && days === 0 ? "오늘" : days}
    </Text>
  );
  let unit = " 일 뒤 도착";
  if (isStarted && isEditing) unit = days === 0 ? "" : " 일 남음";
  return (
    <Text
      style={[styles.daysUnit, { color }]}
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.6}
      accessibilityLiveRegion="polite"
    >
      {!isStarted && "출발하고 "}
      {number}
      {unit}
    </Text>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  header: {
    position: "absolute",
    top: 14,
    left: HOME_SIDE_MARGIN,
    right: HOME_SIDE_MARGIN,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 12,
  },
  // 낮은 하늘에서는 오른쪽의 깃발을 피한다
  compactHeader: {
    top: 5,
    right: 68,
  },
  heading: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  days: {
    fontSize: 27,
    fontWeight: "normal",
  },
  daysUnit: {
    flexShrink: 1,
    fontSize: 14.5,
    fontWeight: "700",
    includeFontPadding: false,
  },
  content: {
    paddingHorizontal: HOME_SIDE_MARGIN,
  },
  row: {
    flexDirection: "row",
  },
  box: {
    minHeight: 58,
    paddingTop: 8,
    paddingBottom: 7,
    paddingHorizontal: 13,
    borderWidth: 1.5,
    borderRadius: 13,
    backgroundColor: "rgba(20,8,0,0.38)",
  },
  compactBox: {
    minHeight: 52,
    paddingTop: 6,
    paddingBottom: 4,
  },
  activeBox: {
    borderColor: SOIL_INK_COLORS.main,
    boxShadow: `0 0 0 1px ${SOIL_INK_COLORS.main}`,
  },
  dateBox: {
    flex: 1,
  },
  boxLabel: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: "700",
    includeFontPadding: false,
    color: SOIL_INK_COLORS.sub,
  },
  activeLabel: {
    color: SOIL_INK_COLORS.main,
  },
  titleLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  titleInput: {
    padding: 0,
    fontSize: 18,
    lineHeight: 23,
    fontWeight: "800",
    includeFontPadding: false,
    textAlignVertical: "top",
    color: SOIL_INK_COLORS.main,
  },
  dateText: {
    fontSize: 16.5,
    lineHeight: 22,
    fontWeight: "800",
    includeFontPadding: false,
    color: SOIL_INK_COLORS.main,
  },
  placeholder: {
    fontWeight: "600",
    color: PLACEHOLDER_COLOR,
  },
  quickRow: {
    minHeight: 36,
    alignItems: "center",
    gap: 8,
  },
  quick: {
    flex: 1,
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "rgba(255,236,208,0)",
    backgroundColor: "rgba(255,236,208,0.13)",
  },
  selectedQuick: {
    borderColor: SOIL_INK_COLORS.main,
  },
  quickText: {
    fontSize: 14.5,
    fontWeight: "700",
    includeFontPadding: false,
    color: SOIL_INK_COLORS.main,
  },
  hint: {
    flex: 1,
    textAlign: "center",
    fontSize: 14.5,
    fontWeight: "700",
    color: SOIL_INK_COLORS.sub,
  },
  pressed: {
    opacity: 0.6,
  },
  actions: {
    gap: 12,
    paddingTop: 12,
    paddingHorizontal: HOME_SIDE_MARGIN,
  },
  cancel: {
    flex: 0,
    width: 104,
  },
  missing: {
    flex: 1,
    minHeight: 61,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 13,
    backgroundColor: "rgba(20,8,0,0.38)",
  },
  missingText: {
    fontSize: 15.5,
    fontWeight: "700",
    textAlign: "center",
    includeFontPadding: false,
    color: SOIL_INK_COLORS.sub,
  },
});
