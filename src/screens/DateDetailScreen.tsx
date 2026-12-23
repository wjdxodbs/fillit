import React, { useMemo } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTodayStr } from "../hooks/useTodayStr";
import { useTheme } from "../stores/themeStore";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { DatesStackParamList } from "../navigation/DatesStackScreen";
import { RangeGrassGrid } from "../components/goals/RangeGrassGrid";
import { HomeHero } from "../components/home/HomeHero";
import { HomeCard, HOME_CARD_PADDING } from "../components/home/HomeCard";
import { type Theme } from "../theme";
import { formatDateRange } from "../utils/dateUtils";
import { useGoalProgress } from "../hooks/goals/useGoalProgress";

type Props = NativeStackScreenProps<DatesStackParamList, "DateDetail">;

const CARD_INNER_PADDING = HOME_CARD_PADDING * 2;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingHorizontal: 14,
      paddingBottom: 16,
    },
    backBtn: {
      width: 36,
      height: 36,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: "700",
      color: theme.text,
      letterSpacing: -0.3,
      flex: 1,
      minWidth: 0,
    },
    scroll: {
      flex: 1,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 24,
    },
  });

export function DateDetailScreen({ route, navigation }: Props) {
  const { title, baseDate, targetDate } = route.params;
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const todayStr = useTodayStr();
  const { totalDays, elapsedDays, isCompleted, progressPercent } =
    useGoalProgress(baseDate, targetDate, todayStr);
  const remainingDays = Math.max(0, totalDays - elapsedDays);
  const subtitle = `${formatDateRange(baseDate, targetDate)} · ${isCompleted ? "완료" : `${elapsedDays}일째`}`;

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <HomeHero
          progress={progressPercent}
          elapsed={elapsedDays}
          remaining={remainingDays}
          title={title}
          subtitle={subtitle}
        />
        <HomeCard title={`${totalDays}일의 정원`}>
          <RangeGrassGrid
            totalDays={totalDays}
            elapsedDays={elapsedDays}
            isCompleted={isCompleted}
            extraPadding={CARD_INNER_PADDING}
          />
        </HomeCard>
      </ScrollView>
    </View>
  );
}
