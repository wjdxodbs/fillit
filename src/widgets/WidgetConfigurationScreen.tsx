import React, { useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { SkPicture } from "@shopify/react-native-skia";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import type { WidgetConfigurationScreenProps } from "react-native-android-widget";
import {
  SafeAreaProvider,
  useSafeAreaFrame,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StaticPicture } from "../components/common/StaticPicture";
import { SoilButton } from "../components/goals/SoilButton";
import {
  BADGE_SIZE,
  createBadgePicture,
  getSkyColor,
} from "../components/goals/scene/hills";
import { MAX_FONT_SCALE, SHEET_MAX_FONT_SCALE } from "../constants/fontScale";
import {
  DEEP_SOIL_COLORS,
  RED_INK_COLOR,
  SIGN_COLORS,
  SOIL_INK_COLORS,
  TODAY_COLOR,
  tintNight,
} from "../constants/gardenPalette";
import { LIST_PRESS_DELAY } from "../constants/press";
import { HOME_SIDE_MARGIN } from "../hooks/useHomeLayout";
import { JUA_FONT, useJuaFont } from "../hooks/useJuaFont";
import { useLightSystemButtons } from "../hooks/useLightSystemButtons";
import { useSavedDates } from "../hooks/useSavedDates";
import { useTodayStr } from "../hooks/useTodayStr";
import { useTheme } from "../stores/themeStore";
import { fromDateStr, parseDateStr } from "../utils/dateUtils";
import { keepWords } from "../utils/keepWords";
import { getYearProgress } from "../utils/yearProgress";
import {
  SETUP_HEADROOM,
  SETUP_TURF_HEIGHT,
  YEAR_BADGE_SIZE,
  createSetupGroundPicture,
  createSetupSkyPicture,
  createYearBadgePicture,
} from "./setupPictures";
import { useWidgetConfiguration } from "./useWidgetConfiguration";
import {
  getGoalWidgetData,
  getYearTexts,
  type WidgetTexts,
} from "./widgetDataHelpers";

const CARD_DEPTH = 5;
const CARD_DETAIL_INK = "#6b4a2c";
const LIST_FADE_HEIGHT = 24;

type OptionCardProps = {
  texts: WidgetTexts;
  detail: string;
  picture: SkPicture;
  pictureSize: { width: number; height: number };
  /** 다시 설정하는 위젯이 지금 보여주는 것 */
  isCurrent: boolean;
  onPress: () => void;
};

function OptionCard({
  texts,
  detail,
  picture,
  pictureSize,
  isCurrent,
  onPress,
}: OptionCardProps) {
  return (
    <Pressable
      onPress={onPress}
      unstable_pressDelay={LIST_PRESS_DELAY}
      accessibilityRole="button"
      accessibilityLabel={
        isCurrent ? `${texts.spoken}, 지금 표시 중` : texts.spoken
      }
      accessibilityState={{ selected: isCurrent }}
      style={styles.card}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.cardFace,
            isCurrent && styles.currentFace,
            pressed && styles.pressedFace,
          ]}
        >
          <View style={styles.badge}>
            <StaticPicture style={pictureSize} picture={picture} />
          </View>
          <View style={styles.cardTexts}>
            <View style={styles.cardTitleRow}>
              <Text
                maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
                style={styles.cardTitle}
              >
                {keepWords(texts.title)}
              </Text>
              {isCurrent && (
                <View style={styles.currentSign}>
                  <Text maxFontSizeMultiplier={1} style={styles.currentText}>
                    지금 표시 중
                  </Text>
                </View>
              )}
            </View>
            <Text
              maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
              style={styles.cardDetail}
            >
              {keepWords(detail)}
            </Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

function SetupScreen({
  widgetInfo,
  setResult,
}: Pick<WidgetConfigurationScreenProps, "widgetInfo" | "setResult">) {
  const { theme, isDark } = useTheme();
  const { width } = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  const isFontReady = useJuaFont();
  useLightSystemButtons();
  const { dates, loading, loadError } = useSavedDates();
  const { current, finishWith, cancel } = useWidgetConfiguration({
    widgetInfo,
    setResult,
  });
  const todayStr = useTodayStr();

  const progress = getYearProgress(fromDateStr(todayStr));
  const yearTexts = getYearTexts(progress);
  const date = useMemo(
    () => ({ yearRatio: progress.ratio, isDark }),
    [progress.ratio, isDark],
  );
  const groundPicture = useMemo(
    () => createSetupGroundPicture(width, date),
    [width, date],
  );
  const skyPicture = useMemo(
    () => createSetupSkyPicture(width, date),
    [width, date],
  );
  const yearPicture = useMemo(createYearBadgePicture, []);
  const flagPicture = useMemo(() => createBadgePicture(NaN, date), [date]);

  const night = (color: string) => tintNight(color, isDark);
  const soilTop = night(DEEP_SOIL_COLORS.top);
  const soilBottom = night(DEEP_SOIL_COLORS.bottom);

  const currentId = current?.mode === "date" ? current.id : null;
  const goals = useMemo(
    () =>
      dates
        .map((goal) => ({ goal, data: getGoalWidgetData(goal, todayStr) }))
        // 도착한 목표는 지금 보여주고 있을 때만 남긴다
        .filter(
          ({ goal, data }) =>
            !data.isBroken &&
            (data.status !== "arrived" || goal.id === currentId),
        )
        .sort((a, b) => a.goal.targetDate.localeCompare(b.goal.targetDate))
        .map(({ goal, data }) => ({
          id: goal.id,
          texts: data.texts,
          detail: `${data.texts.detail} · ${data.texts.number}${data.texts.unit ?? ""}`,
          picture: createBadgePicture(parseDateStr(goal.targetDate).month, date),
        })),
    [dates, todayStr, currentId, date],
  );
  // 보여주던 목표가 지워졌으면 위젯은 올해를 보여주고 있다
  const showsYear =
    current != null &&
    (current.mode === "year" ||
      (loadError !== "failed" && !dates.some(({ id }) => id === currentId)));
  let emptyTexts = {
    title:
      dates.length > 0 ? "모든 깃발에 도착했어요" : "아직 목표가 없어요",
    detail: "앱에서 목표를 세우면 여기서 고를 수 있어요",
  };
  if (loadError === "failed") {
    emptyTexts = {
      title: "목표를 불러오지 못했어요",
      detail: "잠시 뒤에 이 화면을 다시 열어 주세요",
    };
  } else if (loadError === "corrupted") {
    emptyTexts = {
      title: "저장된 목표를 읽을 수 없어요",
      detail: "앱의 목표 화면에서 새로 시작할 수 있어요",
    };
  }
  const isReady = isFontReady && !loading && current !== undefined;

  return (
    <View style={[styles.screen, { backgroundColor: soilBottom }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <LinearGradient
        colors={[getSkyColor("top", date), getSkyColor("bottom", date)]}
        style={{ paddingTop: insets.top }}
      >
        <View style={styles.header}>
          <StaticPicture style={StyleSheet.absoluteFill} picture={skyPicture} />
          {isFontReady && (
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              style={[styles.title, { color: theme.homeInk }]}
            >
              위젯에 무엇을 보여줄까요?
            </Text>
          )}
        </View>
      </LinearGradient>
      <LinearGradient colors={[soilTop, soilBottom]} style={styles.soil}>
        {isReady && (
          <ScrollView
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          >
            <Text
              maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
              style={styles.sectionLabel}
            >
              올해
            </Text>
            <OptionCard
              texts={yearTexts}
              detail={`${yearTexts.number}${yearTexts.unit} · ${yearTexts.detail}`}
              picture={yearPicture}
              pictureSize={{ width: YEAR_BADGE_SIZE, height: YEAR_BADGE_SIZE }}
              isCurrent={showsYear}
              onPress={() => finishWith({ mode: "year" })}
            />
            <Text
              maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
              style={[styles.sectionLabel, styles.goalLabel]}
            >
              목표
            </Text>
            {goals.map(({ id, texts, detail, picture }) => (
              <OptionCard
                key={id}
                texts={texts}
                detail={detail}
                picture={picture}
                pictureSize={BADGE_SIZE}
                isCurrent={id === currentId}
                onPress={() => finishWith({ mode: "date", id })}
              />
            ))}
            {goals.length === 0 && (
              <View style={styles.empty}>
                <StaticPicture style={BADGE_SIZE} picture={flagPicture} />
                <Text
                  maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
                  accessibilityLabel={emptyTexts.title}
                  style={styles.emptyTitle}
                >
                  {keepWords(emptyTexts.title)}
                </Text>
                <Text
                  maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
                  textBreakStrategy="balanced"
                  accessibilityLabel={emptyTexts.detail}
                  style={styles.emptyText}
                >
                  {keepWords(emptyTexts.detail)}
                </Text>
              </View>
            )}
          </ScrollView>
        )}
        <View style={styles.ground} pointerEvents="none">
          <StaticPicture style={StyleSheet.absoluteFill} picture={groundPicture} />
        </View>
      </LinearGradient>
      <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
        <LinearGradient
          colors={[`${soilBottom}00`, soilBottom]}
          style={styles.listFade}
          pointerEvents="none"
        />
        {isFontReady && (
          <SoilButton
            label="취소"
            ink={SOIL_INK_COLORS.main}
            onPress={cancel}
          />
        )}
      </View>
    </View>
  );
}

/** 위젯을 놓거나 다시 설정할 때 보여줄 것을 고르는 화면. 앱 화면과 따로 뜬다 */
export function WidgetConfigurationScreen({
  widgetInfo,
  setResult,
}: WidgetConfigurationScreenProps) {
  return (
    <SafeAreaProvider>
      <SetupScreen widgetInfo={widgetInfo} setResult={setResult} />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    minHeight: 112,
    paddingHorizontal: HOME_SIDE_MARGIN,
    paddingTop: 28,
    paddingBottom: SETUP_HEADROOM,
  },
  title: {
    fontSize: 20,
    fontFamily: JUA_FONT,
  },
  soil: {
    flex: 1,
  },
  ground: {
    position: "absolute",
    top: -SETUP_HEADROOM,
    left: 0,
    right: 0,
    height: SETUP_HEADROOM + SETUP_TURF_HEIGHT,
  },
  list: {
    paddingTop: SETUP_TURF_HEIGHT + 12,
    paddingBottom: LIST_FADE_HEIGHT,
    paddingHorizontal: HOME_SIDE_MARGIN,
  },
  sectionLabel: {
    marginBottom: 8,
    fontSize: 13,
    fontWeight: "500",
    color: SOIL_INK_COLORS.sub,
  },
  goalLabel: {
    marginTop: 12,
  },
  card: {
    marginBottom: 12,
    paddingBottom: CARD_DEPTH,
    borderRadius: 16,
    backgroundColor: SIGN_COLORS.shade,
  },
  cardFace: {
    minHeight: 74,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 8,
    paddingRight: 12,
    paddingVertical: 8,
    borderRadius: 16,
    // 고른 카드와 글자 자리가 같게 테두리를 늘 둔다
    borderWidth: 3,
    borderColor: SIGN_COLORS.face,
    backgroundColor: SIGN_COLORS.face,
  },
  currentFace: {
    borderColor: TODAY_COLOR,
  },
  pressedFace: {
    transform: [{ translateY: CARD_DEPTH - 1 }],
  },
  badge: {
    width: BADGE_SIZE.width,
    alignItems: "center",
  },
  cardTexts: {
    flex: 1,
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  cardTitle: {
    flexShrink: 1,
    fontSize: 16,
    fontFamily: JUA_FONT,
    color: SIGN_COLORS.ink,
  },
  cardDetail: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: "500",
    color: CARD_DETAIL_INK,
  },
  currentSign: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    backgroundColor: RED_INK_COLOR,
  },
  currentText: {
    fontSize: 13,
    fontFamily: JUA_FONT,
    color: "#ffffff",
  },
  empty: {
    alignItems: "center",
    paddingTop: 48,
  },
  emptyTitle: {
    marginTop: 12,
    fontSize: 20,
    fontFamily: JUA_FONT,
    color: SOIL_INK_COLORS.main,
  },
  emptyText: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
    color: SOIL_INK_COLORS.sub,
  },
  footer: {
    flexDirection: "row",
    paddingTop: 4,
    paddingHorizontal: HOME_SIDE_MARGIN,
  },
  listFade: {
    position: "absolute",
    top: -LIST_FADE_HEIGHT,
    left: 0,
    right: 0,
    height: LIST_FADE_HEIGHT,
  },
});
