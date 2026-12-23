import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  SectionList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useTodayStr } from "../hooks/useTodayStr";
import { HOME_SIDE_MARGIN, TAB_BAR_SPACE } from "../hooks/useHomeLayout";
import { useJuaFont } from "../hooks/useJuaFont";
import { useGoalFormStore } from "../stores/goalFormStore";
import { useGoalMenuStore } from "../stores/goalMenuStore";
import { useTheme } from "../stores/themeStore";
import { useSavedDates } from "../hooks/useSavedDates";
import type { SavedDate } from "../types";
import type { Theme } from "../theme";
import { ArrivedGoalItem } from "../components/goals/ArrivedGoalItem";
import { EmptyGoalPath } from "../components/goals/EmptyGoalPath";
import { GoalListItem } from "../components/goals/GoalListItem";
import { StaticPicture } from "../components/common/StaticPicture";
import { SkeletonGoalList } from "../components/goals/SkeletonGoalList";
import {
  MEADOW_RIDGE_TOP,
  RIDGE_DEPTH,
  SCENERY_ROW_HEIGHT,
  createMeadowPicture,
  createSceneryPicture,
  getHillColors,
  getSkyColor,
} from "../components/goals/scene/hills";
import { fromDateStr, parseDateStr } from "../utils/dateUtils";
import { getYearProgress } from "../utils/yearProgress";

const ADD_BUTTON_SIZE = 48;
const ADD_ICON_SIZE = 32;
// 아이콘 그림의 오른쪽에 비어 있는 폭
const ADD_ICON_BLANK = 6;
const HEADER_FADE_HEIGHT = 8;
const TAB_BAR_RESERVE = TAB_BAR_SPACE + 20;
// 목록이 탭 바의 집과 깃발에 겹치지 않도록 그 뒤에서 들판 색으로 사라지게 한다
const LIST_FADE_BOTTOM = 46;
const LIST_FADE_HEIGHT = 64;
const LIST_FADE_STOPS = [0, 0.62] as const;
const ARRIVED_PREVIEW_COUNT = 3;
// 언덕 다섯이면 폰 화면이 찬다. 목표가 그보다 많으면 이만큼만 먼저 그려 목록이 빨리 뜨게 한다
const SCREENFUL_HILLS = 5;

const createStyles = (theme: Theme, fontFamily?: string) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingLeft: HOME_SIDE_MARGIN,
      // + 모양의 오른쪽 끝을 아래 글자의 끝과 맞춘다
      paddingRight:
        HOME_SIDE_MARGIN -
        (ADD_BUTTON_SIZE - ADD_ICON_SIZE) / 2 -
        ADD_ICON_BLANK,
    },
    headerLeft: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 7,
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: "800",
      color: theme.homeInk,
      letterSpacing: -0.3,
    },
    headerCount: {
      fontFamily,
      fontSize: 19,
      includeFontPadding: false,
      color: theme.homeInk,
    },
    addBtn: {
      width: ADD_BUTTON_SIZE,
      height: ADD_BUTTON_SIZE,
      alignItems: "center",
      justifyContent: "center",
    },
    listContent: {
      flexGrow: 1,
    },
    list: {
      flex: 1,
    },
    headerFade: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: HEADER_FADE_HEIGHT,
    },
    meadow: {
      height: MEADOW_RIDGE_TOP + RIDGE_DEPTH,
    },
    lastSlope: {
      height: MEADOW_RIDGE_TOP,
    },
    arrivedHeader: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 6,
      marginTop: -RIDGE_DEPTH + 18,
      marginBottom: 10,
      paddingHorizontal: HOME_SIDE_MARGIN,
    },
    arrivedTitle: {
      fontSize: 16,
      fontWeight: "800",
      color: theme.goalInk,
    },
    arrivedCount: {
      fontFamily,
      fontSize: 16,
      includeFontPadding: false,
      color: theme.goalInk,
    },
    moreBtn: {
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
    },
    moreText: {
      fontSize: 14,
      fontWeight: "700",
      color: theme.goalInk,
    },
    footer: {
      flexGrow: 1,
    },
    scenery: {
      flex: 1,
    },
    listFade: {
      position: "absolute",
      left: 0,
      right: 0,
      height: LIST_FADE_HEIGHT,
    },
  });

type GoalSection = {
  key: "active" | "arrived";
  data: SavedDate[];
};

export function DatesListScreen() {
  const { theme, isDark } = useTheme();
  const { fontFamily } = useJuaFont();
  const styles = useMemo(
    () => createStyles(theme, fontFamily),
    [theme, fontFamily],
  );
  const insets = useSafeAreaInsets();
  const { width } = useSafeAreaFrame();
  const { dates, loading, add, update, remove } = useSavedDates();
  const todayStr = useTodayStr();

  const [showsAllArrived, setShowsAllArrived] = useState(false);
  // 목록이 화면보다 짧을 때 그 아래에 남는 들판의 높이
  const [spareHeight, setSpareHeight] = useState(0);

  const { active, arrived } = useMemo(() => {
    const isArrived = (d: SavedDate) => d.targetDate < todayStr;
    return {
      active: dates
        .filter((d) => !isArrived(d))
        .sort((a, b) => a.targetDate.localeCompare(b.targetDate)),
      arrived: dates
        .filter(isArrived)
        .sort((a, b) => b.targetDate.localeCompare(a.targetDate)),
    };
  }, [dates, todayStr]);

  const { month, sceneDate, skyColor, fieldColor } = useMemo(() => {
    const { ratio, month } = getYearProgress(fromDateStr(todayStr));
    const sceneDate = { yearRatio: ratio, isDark };
    return {
      month,
      sceneDate,
      skyColor: getSkyColor("top", sceneDate),
      fieldColor: getHillColors(sceneDate, month, 0),
    };
  }, [todayStr, isDark]);
  const meadowColor = fieldColor.top;

  const hillColors = useMemo(
    () =>
      active.map((goal, index) =>
        getHillColors(sceneDate, parseDateStr(goal.targetDate).month, index),
      ),
    [active, sceneDate],
  );

  const meadowPicture = useMemo(
    () => createMeadowPicture(width, meadowColor, sceneDate),
    [width, meadowColor, sceneDate],
  );
  const sceneryPicture = useMemo(
    () =>
      createSceneryPicture({ width, height: spareHeight }, month, sceneDate),
    [width, spareHeight, month, sceneDate],
  );

  const hiddenCount = arrived.length - ARRIVED_PREVIEW_COUNT;
  const sections: GoalSection[] = [
    { key: "active", data: active },
    {
      key: "arrived",
      data: showsAllArrived ? arrived : arrived.slice(0, ARRIVED_PREVIEW_COUNT),
    },
  ];

  const setForm = useGoalFormStore((state) => state.setForm);
  const setMenu = useGoalMenuStore((state) => state.setMenu);

  const openAdd = () =>
    setForm({
      goal: null,
      onSave: ({ title, baseDate, targetDate }) =>
        add(title, baseDate, targetDate),
    });

  const handleGoalPress = useCallback(
    (item: SavedDate) => {
      const confirmDelete = () =>
        Alert.alert("목표 삭제", `'${item.title}'을 삭제할까요?`, [
          { text: "취소", style: "cancel" },
          {
            text: "삭제",
            style: "destructive",
            onPress: () =>
              remove(item.id).catch(() =>
                Alert.alert(
                  "삭제 실패",
                  "목표를 삭제하지 못했습니다. 다시 시도해주세요.",
                ),
              ),
          },
        ]);
      setMenu({
        goal: item,
        onEdit: () =>
          setForm({
            goal: item,
            onSave: ({ title, baseDate, targetDate }) =>
              update(item.id, title, baseDate, targetDate),
          }),
        onDelete: confirmDelete,
      });
    },
    [setMenu, setForm, update, remove],
  );

  const renderItem = ({
    item,
    index,
    section,
  }: {
    item: SavedDate;
    index: number;
    section: GoalSection;
  }) =>
    section.key === "active" ? (
      <GoalListItem
        item={item}
        index={index}
        width={width}
        todayStr={todayStr}
        date={sceneDate}
        previousColor={index ? hillColors[index - 1].bottom : skyColor}
        fontFamily={fontFamily}
        onPress={handleGoalPress}
      />
    ) : (
      <ArrivedGoalItem
        item={item}
        todayStr={todayStr}
        date={sceneDate}
        onPress={handleGoalPress}
      />
    );

  const renderSectionHeader = ({ section }: { section: GoalSection }) => {
    if (section.key === "active") {
      if (active.length > 0) return null;
      return (
        <EmptyGoalPath
          width={width}
          date={sceneDate}
          color={fieldColor}
          skyColor={skyColor}
          hasArrived={arrived.length > 0}
          onAdd={openAdd}
        />
      );
    }
    const lastColor = hillColors[hillColors.length - 1] ?? fieldColor;
    return (
      <>
        <View style={styles.meadow} pointerEvents="none">
          <View
            style={[styles.lastSlope, { backgroundColor: lastColor.bottom }]}
          />
          <StaticPicture
            style={StyleSheet.absoluteFill}
            picture={meadowPicture}
          />
        </View>
        {arrived.length > 0 && (
          <View
            style={styles.arrivedHeader}
            accessible
            accessibilityRole="header"
          >
            <Text style={styles.arrivedTitle}>도착한 목표</Text>
            <Text style={styles.arrivedCount}>{arrived.length}</Text>
          </View>
        )}
      </>
    );
  };

  const listFooter = (
    <>
      {hiddenCount > 0 && (
        <TouchableOpacity
          style={styles.moreBtn}
          onPress={() => setShowsAllArrived((shows) => !shows)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showsAllArrived }}
        >
          <Text style={styles.moreText}>
            {showsAllArrived ? "접기" : `${hiddenCount}개 더 보기`}
          </Text>
          <Ionicons
            name={showsAllArrived ? "chevron-up" : "chevron-down"}
            size={16}
            color={theme.goalInk}
          />
        </TouchableOpacity>
      )}
      <View
        style={styles.scenery}
        pointerEvents="none"
        onLayout={({ nativeEvent }) =>
          setSpareHeight(Math.round(nativeEvent.layout.height))
        }
      >
        {spareHeight >= SCENERY_ROW_HEIGHT && (
          <StaticPicture
            style={StyleSheet.absoluteFill}
            picture={sceneryPicture}
          />
        )}
      </View>
    </>
  );

  return (
    <View style={[styles.container, { backgroundColor: meadowColor }]}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top, backgroundColor: skyColor },
        ]}
      >
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle} accessibilityRole="header">
            목표
          </Text>
          {active.length > 0 && (
            <Text
              style={styles.headerCount}
              accessibilityLabel={`진행 중 ${active.length}개`}
            >
              {active.length}
            </Text>
          )}
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={openAdd}
          accessibilityRole="button"
          accessibilityLabel="목표 추가"
        >
          <Ionicons name="add" size={ADD_ICON_SIZE} color={theme.homeInk} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <SkeletonGoalList skyColor={skyColor} />
      ) : (
        <View style={styles.list}>
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            renderSectionHeader={renderSectionHeader}
            stickySectionHeadersEnabled={false}
            // 목록은 구역의 머리도 한 칸으로 센다. 언덕이 적으면 도착한 목표까지 한 번에 그린다
            initialNumToRender={
              active.length >= SCREENFUL_HILLS ? SCREENFUL_HILLS + 1 : undefined
            }
            ListFooterComponent={listFooter}
            ListFooterComponentStyle={styles.footer}
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: TAB_BAR_RESERVE + insets.bottom },
            ]}
          />
          <LinearGradient
            colors={[skyColor, `${skyColor}00`]}
            style={styles.headerFade}
            pointerEvents="none"
          />
          <LinearGradient
            colors={[`${meadowColor}00`, meadowColor]}
            locations={LIST_FADE_STOPS}
            style={[
              styles.listFade,
              { bottom: LIST_FADE_BOTTOM + insets.bottom },
            ]}
            pointerEvents="none"
          />
        </View>
      )}
    </View>
  );
}
