import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { SkiaPictureView } from "@shopify/react-native-skia";
import { HOME_SIDE_MARGIN } from "../../hooks/useHomeLayout";
import { JUA_FONT } from "../../hooks/useJuaFont";
import { useTheme } from "../../stores/themeStore";
import type { Theme } from "../../theme";
import type { SavedDate } from "../../types";
import { formatNearDate, parseDateStr } from "../../utils/dateUtils";
import { BADGE_SIZE, createBadgePicture, type SceneDate } from "./scene/hills";

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      marginHorizontal: HOME_SIDE_MARGIN,
      marginBottom: 8,
      borderRadius: 16,
      borderCurve: "continuous",
      backgroundColor: theme.goalCardBg,
    },
    row: {
      minHeight: BADGE_SIZE.height,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingLeft: 2,
      paddingRight: 48,
      paddingVertical: 6,
    },
    badge: {
      ...BADGE_SIZE,
      marginVertical: -6,
    },
    texts: {
      flex: 1,
    },
    title: {
      fontSize: 16,
      fontFamily: JUA_FONT,
      color: theme.goalInk,
    },
    date: {
      marginTop: 1,
      fontSize: 14,
      fontWeight: "500",
      color: theme.goalSubInk,
    },
    menuIcon: {
      position: "absolute",
      right: 0,
      top: 0,
      bottom: 0,
      width: 48,
      alignItems: "center",
      justifyContent: "center",
    },
  });

type ArrivedGoalItemProps = {
  item: SavedDate;
  todayStr: string;
  date: SceneDate;
  onPress: (item: SavedDate) => void;
};

/** 목표일이 지난 목표. 들판에 깃발로 남는다. */
export const ArrivedGoalItem = React.memo(function ArrivedGoalItem({
  item,
  todayStr,
  date,
  onPress,
}: ArrivedGoalItemProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const month = parseDateStr(item.targetDate).month;
  const picture = useMemo(() => createBadgePicture(month, date), [month, date]);
  const dateLabel = `${formatNearDate(item.targetDate, todayStr)} 완료`;

  return (
    <View style={styles.card}>
      <Pressable
        style={styles.row}
        onPress={() => onPress(item)}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${dateLabel}`}
        accessibilityHint="기간 보기, 삭제"
      >
        <View style={styles.badge} pointerEvents="none">
          <SkiaPictureView style={StyleSheet.absoluteFill} picture={picture} />
        </View>
        <View style={styles.texts}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.date}>{dateLabel}</Text>
        </View>
        <View style={styles.menuIcon}>
          <Ionicons name="ellipsis-vertical" size={18} color={theme.goalInk} />
        </View>
      </Pressable>
    </View>
  );
});
