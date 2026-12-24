import React, { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { JUA_FONT } from "../../hooks/useJuaFont";
import { useTheme } from "../../stores/themeStore";
import type { Theme } from "../../theme";
import { StaticPicture } from "../common/StaticPicture";
import {
  EMPTY_RIDGE_TOP,
  RIDGE_DEPTH,
  createEmptyHillPicture,
  type HillColors,
  type SceneDate,
} from "./scene/hills";

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    sky: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: EMPTY_RIDGE_TOP,
    },
    strip: {
      height: EMPTY_RIDGE_TOP + RIDGE_DEPTH,
    },
    content: {
      alignItems: "center",
      paddingHorizontal: 24,
      paddingTop: 20,
      paddingBottom: 26,
    },
    title: {
      fontSize: 20,
      fontFamily: JUA_FONT,
      textAlign: "center",
      color: theme.goalInk,
    },
    subtitle: {
      marginTop: 6,
      fontSize: 14,
      fontWeight: "500",
      textAlign: "center",
      color: theme.goalSubInk,
    },
    button: {
      minHeight: 50,
      marginTop: 20,
      paddingHorizontal: 34,
      paddingVertical: 10,
      justifyContent: "center",
      borderRadius: 25,
      backgroundColor: "#c41f45",
    },
    buttonText: {
      fontSize: 16,
      fontFamily: JUA_FONT,
      color: "#ffffff",
    },
  });

type EmptyGoalPathProps = {
  width: number;
  date: SceneDate;
  color: HillColors;
  skyColor: string;
  /** 도착한 목표는 있는지 */
  hasArrived: boolean;
  onAdd: () => void;
};

/** 진행 중인 목표가 없을 때의 빈 길과 목표 추가 버튼 */
export function EmptyGoalPath({
  width,
  date,
  color,
  skyColor,
  hasArrived,
  onAdd,
}: EmptyGoalPathProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const picture = useMemo(
    () => createEmptyHillPicture(width, color, date),
    [width, color, date],
  );

  return (
    <View style={{ backgroundColor: color.top }}>
      <View style={[styles.sky, { backgroundColor: skyColor }]} />
      <View style={styles.strip} pointerEvents="none">
        <StaticPicture style={StyleSheet.absoluteFill} picture={picture} />
      </View>
      <LinearGradient colors={[color.top, color.bottom]} style={styles.content}>
        <Text style={styles.title}>
          {hasArrived ? "모든 깃발에 도착했어요" : "아직 목표가 없어요"}
        </Text>
        <Text style={styles.subtitle} textBreakStrategy="balanced">
          {hasArrived
            ? "다음 깃발을 세우고 다시 걸어 볼까요?"
            : "깃발을 세우면 하루에 한 걸음씩 걸어가요"}
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={onAdd}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            {hasArrived ? "새 목표 세우기" : "첫 목표 세우기"}
          </Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
}
