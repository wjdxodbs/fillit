import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  SectionList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTodayStr } from "../hooks/useTodayStr";
import { TAB_BAR_SPACE } from "../hooks/useHomeLayout";
import { useTheme } from "../stores/themeStore";
import { useSavedDates } from "../hooks/useSavedDates";
import { useGoalForm } from "../hooks/goals/useGoalForm";
import type { DatesStackParamList } from "../navigation/DatesStackScreen";
import type { SavedDate } from "../types";
import type { Theme } from "../theme";
import { GoalListItem } from "../components/goals/GoalListItem";
import { GoalItemMenu } from "../components/goals/GoalItemMenu";
import { SkeletonGoalList } from "../components/goals/SkeletonGoalList";
import { AddEditGoalModal } from "../components/goals/AddEditGoalModal";
import { useBottomSheet } from "../hooks/useBottomSheet";

const TAB_BAR_RESERVE = TAB_BAR_SPACE + 32;
// 목록이 탭 바의 집과 깃발에 겹치지 않도록 그 뒤에서 배경색으로 사라지게 한다
const LIST_FADE_BOTTOM = 46;
const LIST_FADE_HEIGHT = 64;
const LIST_FADE_STOPS = [0, 0.62] as const;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingBottom: 16,
    },
    headerLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    headerDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: theme.grassFilled,
      boxShadow: `0 0 10px ${theme.grassFilled}`,
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: "700",
      color: theme.text,
      letterSpacing: -0.3,
    },
    addBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: "rgba(0,196,154,0.12)",
      alignItems: "center",
      justifyContent: "center",
    },
    listContent: {
      paddingHorizontal: 20,
    },
    sectionHeader: {
      marginTop: 10,
      marginBottom: 10,
      paddingHorizontal: 4,
    },
    sectionTitle: {
      fontSize: 11,
      fontWeight: "600",
      letterSpacing: 1.2,
      color: theme.heroMutedText,
      textTransform: "uppercase",
    },
    listFade: {
      position: "absolute",
      left: 0,
      right: 0,
      height: LIST_FADE_HEIGHT,
    },
    emptyState: {
      alignItems: "center",
      marginTop: 80,
      gap: 8,
    },
    emptyTitle: {
      fontSize: 16,
      fontWeight: "600",
      color: theme.text,
      marginTop: 8,
    },
    emptySubtitle: {
      fontSize: 13,
      color: theme.textSecondary,
    },
  });

type Props = NativeStackScreenProps<DatesStackParamList, "DatesList">;

type GoalSection = {
  title: string;
  data: SavedDate[];
};

export function DatesListScreen({ navigation }: Props) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const { dates, loading, add, update, remove } = useSavedDates();
  const todayStr = useTodayStr();

  const sections = useMemo<GoalSection[]>(() => {
    const isCompleted = (d: { targetDate: string }) => d.targetDate < todayStr;
    const sortByDate = (a: SavedDate, b: SavedDate) =>
      a.targetDate.localeCompare(b.targetDate);
    const inProgress = dates.filter((d) => !isCompleted(d)).sort(sortByDate);
    const completed = dates.filter((d) => isCompleted(d)).sort(sortByDate);
    const out: GoalSection[] = [];
    if (inProgress.length > 0) out.push({ title: "진행 중", data: inProgress });
    if (completed.length > 0) out.push({ title: "완료", data: completed });
    return out;
  }, [dates, todayStr]);

  const { openAdd, openEdit, ...modalProps } = useGoalForm(add, update);
  const {
    visible: menuVisible,
    setVisible: setMenuVisible,
    close: closeMenu,
    backdropOpacity,
    sheetTranslateY,
  } = useBottomSheet();
  const [menuItem, setMenuItem] = useState<SavedDate | null>(null);

  const handleNavigate = useCallback(
    (item: SavedDate) => {
      navigation.navigate("DateDetail", {
        title: item.title,
        baseDate: item.baseDate,
        targetDate: item.targetDate,
      });
    },
    [navigation],
  );

  const handleMenuPress = useCallback(
    (item: SavedDate) => {
      setMenuItem(item);
      setMenuVisible(true);
    },
    [setMenuVisible],
  );

  const handleDelete = useCallback(
    (item: SavedDate) => {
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
    },
    [remove],
  );

  const renderItem = useCallback(
    ({ item }: { item: SavedDate }) => (
      <GoalListItem
        item={item}
        todayStr={todayStr}
        onPress={handleNavigate}
        onMenuPress={handleMenuPress}
      />
    ),
    [todayStr, handleNavigate, handleMenuPress],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: GoalSection }) => (
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {section.title} · {section.data.length}
        </Text>
      </View>
    ),
    [styles.sectionHeader, styles.sectionTitle],
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerDot} />
          <Text style={styles.headerTitle}>목표</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={openAdd}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="add" size={22} color={theme.grassFilled} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <SkeletonGoalList />
      ) : sections.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons
            name="flag-outline"
            size={48}
            color={theme.grassFilled}
            style={{ opacity: 0.5 }}
          />
          <Text style={styles.emptyTitle}>아직 목표일이 없어요</Text>
          <Text style={styles.emptySubtitle}>
            + 버튼을 눌러 목표를 추가해보세요
          </Text>
        </View>
      ) : (
        <>
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            renderSectionHeader={renderSectionHeader}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: TAB_BAR_RESERVE + insets.bottom },
            ]}
          />
          <LinearGradient
            colors={[`${theme.background}00`, theme.background]}
            locations={LIST_FADE_STOPS}
            style={[
              styles.listFade,
              { bottom: LIST_FADE_BOTTOM + insets.bottom },
            ]}
            pointerEvents="none"
          />
        </>
      )}

      <AddEditGoalModal {...modalProps} />
      {menuItem && (
        <GoalItemMenu
          title={menuItem.title}
          visible={menuVisible}
          backdropOpacity={backdropOpacity}
          sheetTranslateY={sheetTranslateY}
          onClose={() => closeMenu()}
          onEdit={() => closeMenu(() => openEdit(menuItem))}
          onDelete={() => closeMenu(() => handleDelete(menuItem))}
        />
      )}
    </View>
  );
}
