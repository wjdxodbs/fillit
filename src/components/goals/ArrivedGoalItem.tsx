import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@react-native-vector-icons/ionicons";
import { SkiaPictureView } from "@shopify/react-native-skia";
import { LIST_PRESS_DELAY, PRESSED_OPACITY } from "../../constants/press";
import { HOME_SIDE_MARGIN } from "../../hooks/useHomeLayout";
import { JUA_FONT } from "../../hooks/useJuaFont";
import { useTheme } from "../../stores/themeStore";
import type { Theme } from "../../theme";
import type { SavedDate } from "../../types";
import { formatNearDate, parseDateStr } from "../../utils/dateUtils";
import { hasBrokenDates } from "../../utils/goalProgress";
import { keepWords } from "../../utils/keepWords";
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
    pressed: {
      opacity: PRESSED_OPACITY,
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

/** 목표일이 지난 목표. 들판에 깃발로 남는다. 날짜가 깨진 목표도 지울 수 있게 여기에 둔다 */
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
  const dateLabel = hasBrokenDates(item)
    ? "날짜를 확인할 수 없어요"
    : `${formatNearDate(item.targetDate, todayStr)} 도착`;

  return (
    <View style={styles.card}>
      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        onPress={() => onPress(item)}
        unstable_pressDelay={LIST_PRESS_DELAY}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${dateLabel}`}
        accessibilityHint="기간을 보고 삭제해요"
      >
        <View style={styles.badge} pointerEvents="none">
          <SkiaPictureView style={StyleSheet.absoluteFill} picture={picture} />
        </View>
        <View style={styles.texts}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.date}>{keepWords(dateLabel)}</Text>
        </View>
        <View style={styles.menuIcon}>
          <Ionicons name="ellipsis-vertical" size={18} color={theme.goalInk} />
        </View>
      </Pressable>
    </View>
  );
});
