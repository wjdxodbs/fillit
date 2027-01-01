import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  type TextInputInstance,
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
  SOIL_INK_COLORS,
  tintNight,
} from "../../constants/gardenPalette";
import { PRESSED_OPACITY } from "../../constants/press";
import { CALENDAR_WEEKS } from "../../hooks/goals/useCalendarGrid";
import { useGoalForm, type DateField } from "../../hooks/goals/useGoalForm";
import { useBottomSheet } from "../../hooks/useBottomSheet";
import { HOME_SIDE_MARGIN } from "../../hooks/useHomeLayout";
import { JUA_FONT } from "../../hooks/useJuaFont";
import { useSceneDate } from "../../hooks/useSceneDate";
import { useTodayStr } from "../../hooks/useTodayStr";
import { useSheetStore } from "../../stores/sheetStore";
import { useTheme } from "../../stores/themeStore";
import type { GoalInput, SavedDate } from "../../types";
import { formatNearDate, parseDateStr } from "../../utils/dateUtils";
import { getGoalProgress } from "../../utils/goalProgress";
import { offerNotifications } from "../../utils/notifications";
import { writeGoalDraft } from "../../utils/savedDatesStorage";
import { showNotice } from "../../utils/showNotice";
import { announce } from "../common/Announcer";
import { BottomSheet } from "../common/BottomSheet";
import { HillBackdrop } from "./HillBackdrop";
import { SimpleCalendar } from "./SimpleCalendar";
import { BUTTON_DEPTH, SoilButton } from "./SoilButton";
import {
  HERO_HILL,
  createHillPicture,
  getSkyColor,
} from "./scene/hills";

const TITLE_MAX_LENGTH = 30;
const TITLE_EXAMPLE = "예: 토익 900점 넘기";
const PLACEHOLDER_COLOR = "#c9ae8c";

/** 하늘, 여백, 달력의 크기. ridgeTop은 창의 위에서 땅까지의 높이다 */
const ROOMY = { ridgeTop: 136, contentTop: 20, gap: 10, rowHeight: 40 };
const COMPACT = { ridgeTop: 86, contentTop: 13, gap: 7, rowHeight: 33 };
/** 화면에 자리가 남으면 날짜 칸을 여기까지 키운다. 손가락으로 누르기 좋은 크기다 */
const MAX_ROW_HEIGHT = 48;
/** 목표 이름이 두 줄일 때 시스템 영역을 뺀 창의 높이 */
const ROOMY_HEIGHT = 699;
const COMPACT_HEIGHT = 566;
/** 글씨 크기 배율이 1 커질 때 늘어나는 높이. 한도인 1.3배에서 이름이 세 줄이 되는 만큼에 맞췄다 */
const TEXT_GROWTH = 180;

const BOX_PADDING = 13;
const BOX_BORDER = 1.5;
/** 날짜 칸에서 가장 긴 "2026년 12월 25일"의 폭. 폰의 글씨 크기가 기본일 때다 */
const DATE_TEXT_WIDTH = 123;

const MISSING_LABELS = {
  title: "이름을 적어 주세요",
  target: "목표일을 골라 주세요",
};

const closeForm = () => {
  useSheetStore.setState({ form: null });
  writeGoalDraft(null);
};

type AddEditGoalModalProps = {
  goal: SavedDate | null;
  draft?: GoalInput;
  onSave: (input: GoalInput) => Promise<void>;
};

/** 목표를 추가하고 고치는 창. 목표일을 고르면 풍경에 깃발이 서고 달력의 밭이 찬다 */
export function AddEditGoalModal({
  goal,
  draft,
  onSave,
}: AddEditGoalModalProps) {
  const titleRef = useRef<TextInputInstance>(null);
  const { close, headingRef, ...sheet } = useBottomSheet(
    closeForm,
    // 올라오는 중에 키보드를 띄우면 움직임이 끊긴다
    useCallback(() => {
      if (!goal) titleRef.current?.focus();
    }, [goal]),
  );
  const { theme, isDark } = useTheme();
  const { width, height } = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  const { fontScale: systemFontScale } = useWindowDimensions();
  const fontScale = Math.min(
    Math.max(systemFontScale, 1),
    SHEET_MAX_FONT_SCALE,
  );
  const lineStyle =
    systemFontScale > SHEET_MAX_FONT_SCALE && styles.naturalLine;
  // TextInput은 lineHeight를 undefined로 덮으면 글자가 보이지 않아, 필요할 때만 넣는다
  const inputLineStyle =
    systemFontScale <= SHEET_MAX_FONT_SCALE && styles.inputLine;
  const todayStr = useTodayStr();
  const form = useGoalForm(goal, todayStr, draft);
  const { title, baseDate, targetDate, field, missing, isDirty } = form;
  const [isTitleFocused, setTitleFocused] = useState(!goal);
  /** 저장하거나 닫히는 동안에는 다른 동작을 받지 않는다 */
  const lockedRef = useRef(false);

  // 뒤에 있는 동안 폰이 앱을 끄면 창이 사라진다. 다시 열 수 있게 쓰는 대로 남긴다
  const goalId = goal?.id ?? null;
  useEffect(() => {
    writeGoalDraft(isDirty ? { goalId, title, baseDate, targetDate } : null);
  }, [goalId, title, baseDate, targetDate, isDirty]);

  // 안드로이드는 뒤로 가기로 키보드를 내려도 포커스가 남아, 다시 포커스해도 키보드가 뜨지 않는다
  useEffect(() => {
    const subscription = Keyboard.addListener("keyboardDidHide", () =>
      titleRef.current?.blur(),
    );
    return () => subscription.remove();
  }, []);

  const availableHeight = height - insets.top - insets.bottom;
  const textGrowth = TEXT_GROWTH * (fontScale - 1);
  const isCompact = availableHeight < ROOMY_HEIGHT + textGrowth;
  const size = isCompact ? COMPACT : ROOMY;
  // 남는 높이만큼 날짜를 누르기 쉽게 키운다
  const spareRowHeight = Math.floor(
    (availableHeight -
      (isCompact ? COMPACT_HEIGHT : ROOMY_HEIGHT) -
      textGrowth) /
      CALENDAR_WEEKS,
  );
  const rowHeight = Math.min(
    Math.max(size.rowHeight + spareRowHeight, size.rowHeight),
    MAX_ROW_HEIGHT,
  );

  // 칸보다 넓어진 글씨를 줄이는 일을 시스템에 맡기면 키우기 전보다 작아진다. 들어가는 만큼만 키운다
  const dateBoxWidth = (width - HOME_SIDE_MARGIN * 2 - size.gap) / 2;
  const dateFontScale = Math.min(
    Math.max(
      (dateBoxWidth - (BOX_PADDING + BOX_BORDER) * 2) / DATE_TEXT_WIDTH,
      1,
    ),
    SHEET_MAX_FONT_SCALE,
  );

  const soilTop = tintNight(DEEP_SOIL_COLORS.top, isDark);
  const soilBottom = tintNight(DEEP_SOIL_COLORS.bottom, isDark);
  const lineColor = tintNight("#c29a70", isDark);

  const hasTarget = targetDate !== "";
  const progress = hasTarget
    ? getGoalProgress(baseDate, targetDate, todayStr)
    : null;
  const status = progress?.status ?? "waiting";
  const ratio = progress ? progress.elapsedDays / progress.totalDays : 0;
  const month = hasTarget ? parseDateStr(targetDate).month : 0;

  const date = useSceneDate(todayStr, isDark);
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
    // 닫히는 사이 앱이 꺼져도 버린 내용이 다시 열리지 않게 한다
    writeGoalDraft(null);
    close();
  };
  const requestClose = () => {
    if (lockedRef.current) return;
    if (!isDirty) {
      finish();
      return;
    }
    Alert.alert(
      "저장하지 않고 닫을까요?",
      "쓰던 내용이 사라져요.",
      [
        { text: "계속 쓰기", style: "cancel" },
        { text: "저장 안 하고 닫기", style: "destructive", onPress: finish },
      ],
      // 안드로이드의 뒤로 가기로 닫히게 한다
      { cancelable: true },
    );
  };
  // 잘못 눌러 쓰던 내용을 잃지 않게 한다
  const handleBackdropPress = () => {
    if (lockedRef.current) return;
    if (isDirty) Keyboard.dismiss();
    else finish();
  };

  const openField = (next: DateField) => {
    Keyboard.dismiss();
    form.openField(next);
  };
  const { selectDate, toggleMonths } = form;
  const handleSelectDate = useCallback(
    (dateStr: string) => {
      Keyboard.dismiss();
      selectDate(dateStr);
      // 목표일이 비워지는 것은 화면에만 나타나므로 스크린 리더에 알린다
      if (field === "base" && targetDate && targetDate <= dateStr) {
        announce("목표일은 시작일보다 뒤여야 해요. 다시 골라 주세요");
      }
    },
    [selectDate, field, targetDate],
  );
  const handleToggleMonths = useCallback(() => {
    // 키보드가 열두 달을 가린다
    Keyboard.dismiss();
    toggleMonths();
  }, [toggleMonths]);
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
    Keyboard.dismiss();
    try {
      // 이름은 한 줄이다. 붙여 넣은 줄바꿈은 띄어쓰기로 바꾼다
      await onSave({
        title: title.trim().replace(/\s*\n\s*/g, " "),
        baseDate,
        targetDate,
      });
    } catch {
      lockedRef.current = false;
      showNotice(
        "목표를 저장하지 못했어요",
        "쓴 내용은 그대로 있어요. 잠시 뒤에 다시 저장해 주세요.",
      );
      return;
    }
    // 닫히는 사이 앱이 꺼져도 저장한 목표가 다시 열리지 않게 한다
    writeGoalDraft(null);
    // 닫히는 동안 또 저장되지 않게 잠근 채로 닫는다
    close(() => {
      announce("목표를 저장했어요");
      offerNotifications();
    });
  };

  const renderDateBox = (box: DateField, label: string, dateStr: string) => {
    const isActive = field === box && !isTitleFocused;
    const value = dateStr ? formatNearDate(dateStr, todayStr) : "날짜 고르기";
    return (
      <Pressable
        onPress={() => openField(box)}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value}`}
        accessibilityHint="달력에서 골라요"
        accessibilityState={{ selected: field === box }}
        style={({ pressed }) => [
          styles.box,
          styles.dateBox,
          isCompact && styles.compactBox,
          { borderColor: lineColor },
          isActive && styles.activeBox,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[styles.boxLabel, lineStyle, isActive && styles.activeLabel]}
          maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
        >
          {label}
        </Text>
        <Text
          style={[styles.dateText, lineStyle, !dateStr && styles.placeholder]}
          maxFontSizeMultiplier={dateFontScale}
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
  const saveLabel = goal ? "저장" : "목표 세우기";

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
            ref={headingRef}
            accessibilityRole="header"
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={[styles.heading, { color: theme.homeInk }]}
          >
            {heading}
          </Text>
          <DaysLabel progress={progress} color={theme.homeInk} />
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
                style={[
                  styles.boxLabel,
                  lineStyle,
                  isTitleFocused && styles.activeLabel,
                ]}
                maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
              >
                목표 이름
              </Text>
              <Text
                style={[styles.boxLabel, lineStyle]}
                maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
                accessibilityLabel={`${TITLE_MAX_LENGTH}자 중 ${title.length}자`}
              >
                {title.length}/{TITLE_MAX_LENGTH}
              </Text>
            </View>
            <View>
              {/* 안드로이드의 placeholder는 lineHeight를 따르지 않아, 쓰기 시작하면 글자가 내려간다 */}
              {title === "" && (
                <Text
                  style={[
                    styles.titleInput,
                    inputLineStyle,
                    styles.placeholder,
                    styles.titleExample,
                  ]}
                  maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
                  numberOfLines={1}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                >
                  {TITLE_EXAMPLE}
                </Text>
              )}
              <TextInput
                ref={titleRef}
                style={[styles.titleInput, inputLineStyle]}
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
                selectionColor={FLAG_COLOR}
                accessibilityLabel="목표 이름"
                accessibilityHint={title === "" ? TITLE_EXAMPLE : undefined}
              />
            </View>
          </Pressable>

          <View style={[styles.row, { gap: size.gap }]}>
            {renderDateBox("base", "시작일", baseDate)}
            {renderDateBox("target", "목표일", targetDate)}
          </View>

          <SimpleCalendar
            year={form.viewYear}
            month={form.viewMonth}
            showsMonths={form.showsMonths}
            minDate={form.minDate}
            maxDate={form.maxDate}
            baseDate={baseDate}
            targetDate={targetDate}
            rowHeight={rowHeight}
            isCompact={isCompact}
            date={date}
            onSelectDate={handleSelectDate}
            onMoveMonth={form.moveMonth}
            onToggleMonths={handleToggleMonths}
            onSelectMonth={form.selectMonth}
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
          ink={SOIL_INK_COLORS.sub}
          style={styles.cancel}
          onPress={requestClose}
        />
        {missing ? (
          <Pressable
            onPress={handleMissingPress}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.missing,
              { borderColor: lineColor },
              pressed && styles.pressed,
            ]}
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
            onPress={handleSave}
          />
        )}
      </View>
    </BottomSheet>
  );
}

type DaysLabelProps = {
  /** 목표일을 고르기 전에는 null */
  progress: ReturnType<typeof getGoalProgress> | null;
  color: string;
};

/** 제목 옆의 남은 날. 시작 전이면 메뉴처럼 시작일과 목표일을 모두 센 기간이다. 고르기 전에도 자리를 지켜야 고를 때 제목이 움직이지 않는다 */
function DaysLabel({ progress, color }: DaysLabelProps) {
  const isHidden = progress === null;
  const isWaiting = progress?.status === "waiting";
  const isToday = progress?.status === "today";
  const days = isWaiting ? progress.totalDays : progress?.daysToTarget;
  return (
    <Text
      style={[styles.daysUnit, { color }, isHidden && styles.hidden]}
      accessibilityElementsHidden={isHidden}
      importantForAccessibility={isHidden ? "no" : "auto"}
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.6}
      accessibilityLiveRegion="polite"
    >
      {isWaiting && "총 "}
      <Text style={styles.days}>{isToday ? "오늘" : (days ?? 0)}</Text>
      {!isToday && (isWaiting ? " 일" : " 일 남음")}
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
    fontFamily: JUA_FONT,
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  days: {
    fontSize: 27,
  },
  daysUnit: {
    flexShrink: 1,
    fontSize: 14,
    fontFamily: JUA_FONT,
    includeFontPadding: false,
  },
  hidden: {
    opacity: 0,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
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
    paddingHorizontal: BOX_PADDING,
    borderWidth: BOX_BORDER,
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
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "500",
    includeFontPadding: false,
    color: SOIL_INK_COLORS.sub,
  },
  activeLabel: {
    color: SOIL_INK_COLORS.main,
  },
  titleLabels: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  titleInput: {
    padding: 0,
    fontSize: 16,
    fontFamily: JUA_FONT,
    includeFontPadding: false,
    textAlignVertical: "top",
    color: SOIL_INK_COLORS.main,
  },
  inputLine: {
    lineHeight: 22,
  },
  titleExample: {
    position: "absolute",
  },
  dateText: {
    fontSize: 16,
    lineHeight: 22,
    fontFamily: JUA_FONT,
    includeFontPadding: false,
    color: SOIL_INK_COLORS.main,
  },
  // 안드로이드의 lineHeight는 글씨 크기 한도를 모르고 계속 커진다
  naturalLine: {
    lineHeight: undefined,
  },
  placeholder: {
    color: PLACEHOLDER_COLOR,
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
    // 글자가 옆 버튼의 글자와 같은 높이에 오게 한다
    paddingBottom: BUTTON_DEPTH,
    paddingHorizontal: 8,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 13,
    backgroundColor: "rgba(20,8,0,0.38)",
  },
  missingText: {
    fontSize: 16,
    fontFamily: JUA_FONT,
    textAlign: "center",
    includeFontPadding: false,
    color: SOIL_INK_COLORS.sub,
  },
});
