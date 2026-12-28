import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { LIST_PRESS_DELAY, PRESSED_OPACITY } from "../../constants/press";
import { JUA_FONT } from "../../hooks/useJuaFont";
import { useTheme } from "../../stores/themeStore";
import type { Theme } from "../../theme";
import { keepWords } from "../../utils/keepWords";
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
    pressed: {
      opacity: PRESSED_OPACITY,
    },
    buttonText: {
      fontSize: 16,
      fontFamily: JUA_FONT,
      color: "#ffffff",
    },
  });

const TEXTS = {
  none: {
    title: "아직 목표가 없어요",
    subtitle: "목표일을 정하면 깃발까지 하루 한 걸음씩 걸어가요",
    button: "첫 목표 세우기",
  },
  arrived: {
    title: "모든 깃발에 도착했어요",
    subtitle: "다음 깃발을 세우고 다시 걸어 볼까요?",
    button: "새 목표 세우기",
  },
  failed: {
    title: "목표를 불러오지 못했어요",
    subtitle: "잠시 뒤에 다시 불러와 주세요",
    button: "다시 불러오기",
  },
  corrupted: {
    title: "저장된 목표를 읽을 수 없어요",
    subtitle: "새로 시작하면 다시 목표를 세울 수 있어요",
    button: "새로 시작하기",
  },
};

export type EmptyKind = keyof typeof TEXTS;

type EmptyGoalPathProps = {
  width: number;
  date: SceneDate;
  color: HillColors;
  skyColor: string;
  /** 목표가 없는지, 모두 도착했는지, 읽지 못했는지, 저장된 내용이 깨졌는지 */
  kind: EmptyKind;
  onPress: () => void;
};

/** 보여줄 진행 중인 목표가 없을 때의 빈 길과 버튼 */
export function EmptyGoalPath({
  width,
  date,
  color,
  skyColor,
  kind,
  onPress,
}: EmptyGoalPathProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { title, subtitle, button } = TEXTS[kind];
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
        <Text style={styles.title} accessibilityLabel={title}>
          {keepWords(title)}
        </Text>
        <Text
          style={styles.subtitle}
          textBreakStrategy="balanced"
          accessibilityLabel={subtitle}
        >
          {keepWords(subtitle)}
        </Text>
        <Pressable
          unstable_pressDelay={LIST_PRESS_DELAY}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          onPress={onPress}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{button}</Text>
        </Pressable>
      </LinearGradient>
    </View>
  );
}
