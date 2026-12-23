import React, { useMemo } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../stores/themeStore";
import { type Theme } from "../../theme";
import type { SavedDate } from "../../types";
import { formatDateRange } from "../../utils/dateUtils";
import { useGoalProgress } from "../../hooks/goals/useGoalProgress";

const PROGRESS_GRADIENT_COLORS_DARK = [
  "rgba(0,196,154,0.28)",
  "rgba(91,194,127,0.14)",
] as const;
const PROGRESS_GRADIENT_COLORS_LIGHT = [
  "rgba(0,196,154,0.22)",
  "rgba(91,194,127,0.10)",
] as const;

interface GoalListItemProps {
  item: SavedDate;
  todayStr: string;
  onPress: (item: SavedDate) => void;
  onMenuPress: (item: SavedDate) => void;
}

const createStyles = (theme: Theme, isDark: boolean) =>
  StyleSheet.create({
    item: {
      backgroundColor: theme.gardenCardBg,
      borderRadius: 16,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: theme.gardenCardBorder,
      marginBottom: 10,
      overflow: "hidden",
      boxShadow: isDark ? "none" : "0 4px 14px rgba(91, 194, 127, 0.12)",
    },
    itemCompleted: {
      opacity: 0.55,
    },
    itemRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 14,
      paddingHorizontal: 16,
    },
    progressBg: {
      position: "absolute",
      left: 0,
      top: 0,
      bottom: 0,
    },
    itemContent: {
      flex: 1,
      minWidth: 0,
      zIndex: 1,
    },
    itemTitle: {
      fontSize: 15,
      fontWeight: "700",
      color: theme.text,
      letterSpacing: -0.1,
    },
    itemTitleCompleted: {
      color: theme.textSecondary,
    },
    itemDate: {
      fontSize: 12,
      color: theme.heroMutedText,
      marginTop: 3,
    },
    percentBadge: {
      marginLeft: 10,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
      borderCurve: "continuous",
      backgroundColor: isDark ? "rgba(0,196,154,0.14)" : "rgba(0,196,154,0.10)",
      zIndex: 1,
    },
    percentBadgeCompleted: {
      backgroundColor: isDark
        ? "rgba(143,181,156,0.15)"
        : "rgba(103,136,113,0.15)",
    },
    percentText: {
      fontSize: 12.5,
      fontWeight: "700",
      color: theme.grassFilled,
    },
    percentTextCompleted: {
      color: theme.heroMutedText,
    },
    moreBtn: {
      padding: 6,
      marginLeft: 4,
      zIndex: 1,
    },
  });

export const GoalListItem = React.memo(function GoalListItem({
  item,
  todayStr,
  onPress,
  onMenuPress,
}: GoalListItemProps) {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const { isCompleted, progressPercent } = useGoalProgress(
    item.baseDate,
    item.targetDate,
    todayStr,
  );
  const gradientColors = isDark
    ? PROGRESS_GRADIENT_COLORS_DARK
    : PROGRESS_GRADIENT_COLORS_LIGHT;

  return (
    <Pressable
      style={[styles.item, isCompleted && styles.itemCompleted]}
      onPress={() => onPress(item)}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.progressBg,
          { width: `${Math.min(100, progressPercent)}%` },
        ]}
      />
      <View style={styles.itemRow}>
        <View style={styles.itemContent}>
          <Text
            style={[styles.itemTitle, isCompleted && styles.itemTitleCompleted]}
            numberOfLines={1}
          >
            {item.title}
          </Text>
          <Text style={styles.itemDate}>
            {formatDateRange(item.baseDate, item.targetDate)}
          </Text>
        </View>
        <View
          style={[
            styles.percentBadge,
            isCompleted && styles.percentBadgeCompleted,
          ]}
        >
          <Text
            style={[
              styles.percentText,
              isCompleted && styles.percentTextCompleted,
            ]}
          >
            {isCompleted ? "완료" : `${progressPercent}%`}
          </Text>
        </View>
        <TouchableOpacity
          onPress={(e) => {
            e.stopPropagation();
            onMenuPress(item);
          }}
          style={styles.moreBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons
            name="ellipsis-vertical"
            size={18}
            color={theme.textSecondary}
          />
        </TouchableOpacity>
      </View>
    </Pressable>
  );
});
