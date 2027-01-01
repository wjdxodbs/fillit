import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Ionicons from "@react-native-vector-icons/ionicons";
import { LinearGradient } from "expo-linear-gradient";
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { LIST_PRESS_DELAY, PRESSED_OPACITY } from "../constants/press";
import { useTodayStr } from "../hooks/useTodayStr";
import { HOME_SIDE_MARGIN, TAB_BAR_SPACE } from "../hooks/useHomeLayout";
import { JUA_FONT } from "../hooks/useJuaFont";
import { useSheetStore } from "../stores/sheetStore";
import { useTheme } from "../stores/themeStore";
import { useSavedDates } from "../hooks/useSavedDates";
import type { GoalInput, SavedDate } from "../types";
import type { Theme } from "../theme";
import { ArrivedGoalItem } from "../components/goals/ArrivedGoalItem";
import {
  EmptyGoalPath,
  type EmptyKind,
} from "../components/goals/EmptyGoalPath";
import { GoalListItem } from "../components/goals/GoalListItem";
import { announce } from "../components/common/Announcer";
import { StaticPicture } from "../components/common/StaticPicture";
import {
  HERO_HILL,
  MEADOW_RIDGE_TOP,
  RIDGE_DEPTH,
  SCENERY_ROW_HEIGHT,
  createMeadowPicture,
  createSceneryPicture,
  getHillColors,
  getSkyColor,
} from "../components/goals/scene/hills";
import { fromDateStr, parseDateStr } from "../utils/dateUtils";
import { readGoalDraft, writeGoalDraft } from "../utils/savedDatesStorage";
import { getGoalProgress } from "../utils/goalProgress";
import { showNotice } from "../utils/showNotice";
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
// 줄 높이를 재기 전에는 어림한 자리로 옮겨지므로, 창이 내려가는 동안 다시 맞춘다
const SCROLL_TIMES_MS = [0, 100, 300];

const createStyles = (theme: Theme) =>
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
      fontFamily: JUA_FONT,
      color: theme.homeInk,
      letterSpacing: -0.3,
    },
    headerCount: {
      fontFamily: JUA_FONT,
      fontSize: 20,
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
      fontFamily: JUA_FONT,
      color: theme.goalInk,
    },
    arrivedCount: {
      fontFamily: JUA_FONT,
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
    pressed: {
      opacity: PRESSED_OPACITY,
    },
    moreText: {
      fontSize: 14,
      fontFamily: JUA_FONT,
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
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const { width } = useSafeAreaFrame();
  const {
    dates,
    loading,
    loadError,
    reload,
    add,
    update,
    remove,
    startOver,
  } = useSavedDates();
  const todayStr = useTodayStr();

  const [showsAllArrived, setShowsAllArrived] = useState(false);
  // 목록이 화면보다 짧을 때 그 아래에 남는 들판의 높이
  const [spareHeight, setSpareHeight] = useState(0);

  const { active, arrived } = useMemo(() => {
    // 날짜가 깨진 목표는 언덕을 그릴 수 없어 도착한 목표와 함께 둔다
    const isArrived = (d: SavedDate) =>
      getGoalProgress(d.baseDate, d.targetDate, todayStr).status === "arrived";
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

  const confirmStartOver = () =>
    Alert.alert(
      "새로 시작할까요?",
      "읽을 수 없는 목표를 비우고 시작해요.",
      [
        { text: "취소", style: "cancel" },
        {
          text: "새로 시작하기",
          style: "destructive",
          onPress: () =>
            startOver().catch(() =>
              showNotice(
                "새로 시작하지 못했어요",
                "잠시 뒤에 다시 시도해 주세요.",
              ),
            ),
        },
      ],
      // 안드로이드의 뒤로 가기로 닫히게 한다
      { cancelable: true },
    );

  // 목표일 순서로 놓이므로 새 목표가 화면 밖에 생길 수 있다. 창이 내려가기 전에 그 자리로 옮겨 둔다
  const listRef = useRef<SectionList<SavedDate, GoalSection>>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const shownId = useRef<string | null>(null);
  const addAndShow = useCallback(
    async (input: GoalInput) => setAddedId(await add(input)),
    [add],
  );
  useEffect(() => {
    const index = active.findIndex(({ id }) => id === addedId);
    // 목록이 다시 바뀌어도 한 번만 옮긴다
    if (index < 0 || shownId.current === addedId) return;
    shownId.current = addedId;
    SCROLL_TIMES_MS.forEach((ms) =>
      setTimeout(
        () =>
          listRef.current?.scrollToLocation({
            sectionIndex: 0,
            // 목록은 구역의 머리도 한 줄로 센다
            itemIndex: index + 1,
            viewPosition: 0.5,
            animated: false,
          }),
        ms,
      ),
    );
  }, [active, addedId]);

  const isDraftChecked = useRef(false);
  const openAdd = () => {
    // 깨진 목록에는 저장할 수 없으므로 다 쓴 뒤에 막히지 않게 먼저 묻는다
    if (loadError === "corrupted") confirmStartOver();
    else if (loadError === "failed") reload();
    // 쓰던 내용을 확인하기 전에 새 창을 열면 그 내용이 지워진다
    else if (isDraftChecked.current) {
      useSheetStore.setState({ form: { goal: null, onSave: addAndShow } });
    }
  };

  // 앱이 꺼지거나 화면이 새로 만들어져 사라진 목표 창을 쓰던 내용으로 다시 연다
  useEffect(() => {
    if (loading || loadError || isDraftChecked.current) return;
    readGoalDraft().then((draft) => {
      isDraftChecked.current = true;
      if (!draft || useSheetStore.getState().form) return;
      const { goalId, ...input } = draft;
      const goal = dates.find(({ id }) => id === goalId) ?? null;
      if (goalId !== null && !goal) {
        // 고치던 목표가 없어졌다
        writeGoalDraft(null);
        return;
      }
      useSheetStore.setState({
        form: {
          goal,
          draft: input,
          onSave: goal ? (changed) => update(goal.id, changed) : addAndShow,
        },
      });
    });
  }, [loading, loadError, dates, addAndShow, update]);

  const handleGoalPress = useCallback(
    (item: SavedDate) => {
      const confirmDelete = () =>
        Alert.alert(
          "목표를 삭제할까요?",
          `${item.title}\n삭제하면 되돌릴 수 없어요.`,
          [
            { text: "취소", style: "cancel" },
            {
              text: "삭제",
              style: "destructive",
              onPress: () =>
                remove(item.id).then(
                  () => announce("목표를 삭제했어요"),
                  () =>
                    showNotice(
                      "목표를 삭제하지 못했어요",
                      "잠시 뒤에 다시 시도해 주세요.",
                    ),
                ),
            },
          ],
          // 안드로이드의 뒤로 가기로 닫히게 한다
          { cancelable: true },
        );
      useSheetStore.setState({
        menu: {
          goal: item,
          onEdit: () =>
            useSheetStore.setState({
              form: { goal: item, onSave: (input) => update(item.id, input) },
            }),
          onDelete: confirmDelete,
        },
      });
    },
    [update, remove],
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
      let kind: EmptyKind = arrived.length > 0 ? "arrived" : "none";
      if (loadError) kind = loadError;
      return (
        <EmptyGoalPath
          width={width}
          date={sceneDate}
          color={fieldColor}
          skyColor={skyColor}
          kind={kind}
          onPress={openAdd}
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
        <Pressable
          unstable_pressDelay={LIST_PRESS_DELAY}
          style={({ pressed }) => [styles.moreBtn, pressed && styles.pressed]}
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
        </Pressable>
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
        <Pressable
          style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
          onPress={openAdd}
          accessibilityRole="button"
          accessibilityLabel="목표 세우기"
        >
          <Ionicons name="add" size={ADD_ICON_SIZE} color={theme.homeInk} />
        </Pressable>
      </View>

      {loading ? (
        // 곧 앞 언덕 뒤에 보일 하늘을 먼저 칠해 색이 번쩍이지 않게 한다
        <View
          style={{ height: HERO_HILL.ridgeTop, backgroundColor: skyColor }}
        />
      ) : (
        <View style={styles.list}>
          <SectionList
            ref={listRef}
            sections={sections}
            // 아직 그리지 않은 줄은 자리를 모른다. 어림한 자리로 옮겨 그 근처를 그리게 한다
            onScrollToIndexFailed={({ index, averageItemLength }) =>
              listRef.current
                ?.getScrollResponder()
                ?.scrollTo({ y: averageItemLength * index, animated: false })
            }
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
