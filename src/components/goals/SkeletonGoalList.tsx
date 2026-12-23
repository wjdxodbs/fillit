import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { HOME_SIDE_MARGIN } from "../../hooks/useHomeLayout";
import { useTheme } from "../../stores/themeStore";
import { HERO_HILL } from "./scene/hills";

/** 저장된 목표를 읽는 동안 가장 앞 언덕의 글자 자리를 보여준다 */
export function SkeletonGoalList({ skyColor }: { skyColor: string }) {
  const { theme } = useTheme();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.3, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  const bar = { backgroundColor: theme.goalCardBg };
  return (
    <View>
      <View style={{ height: HERO_HILL.ridgeTop, backgroundColor: skyColor }} />
      <Animated.View style={[styles.bars, { opacity }]}>
        <View style={[styles.titleBar, bar]} />
        <View style={[styles.dateBar, bar]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  bars: {
    padding: HOME_SIDE_MARGIN,
    gap: 12,
  },
  titleBar: {
    width: "60%",
    height: 20,
    borderRadius: 8,
  },
  dateBar: {
    width: "40%",
    height: 14,
    borderRadius: 7,
  },
});
