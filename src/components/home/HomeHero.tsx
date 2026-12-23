import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../../stores/themeStore";
import { type Theme } from "../../theme";
import { getGrowthEmoji } from "../../utils/growthStage";

interface HomeHeroProps {
  progress: number;
  elapsed: number;
  remaining: number;
  title: string;
  subtitle: string;
}

const createStyles = (theme: Theme, isDark: boolean) =>
  StyleSheet.create({
    card: {
      borderRadius: 28,
      borderCurve: "continuous",
      padding: 24,
      marginBottom: 20,
      borderWidth: isDark ? 1 : 0,
      borderColor: theme.heroBorder,
      overflow: "hidden",
    },
    emoji: {
      fontSize: 48,
      lineHeight: 56,
      marginBottom: 8,
    },
    title: {
      fontSize: 20,
      fontWeight: "700",
      color: theme.text,
      letterSpacing: -0.2,
      lineHeight: 26,
    },
    sub: {
      fontSize: 13,
      color: theme.heroMutedText,
      marginTop: 6,
    },
    barTrack: {
      marginTop: 18,
      backgroundColor: theme.heroBarTrack,
      borderRadius: 999,
      height: 16,
      overflow: "hidden",
      position: "relative",
      justifyContent: "center",
    },
    barFill: {
      position: "absolute",
      left: 0,
      top: 0,
      bottom: 0,
      borderRadius: 999,
    },
    barText: {
      position: "absolute",
      right: 10,
      fontSize: 10,
      fontWeight: "700",
      color: isDark ? "#ffffff" : "#1f2922",
    },
    chipRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 16,
    },
    chip: {
      flex: 1,
      backgroundColor: theme.heroChipBg,
      borderRadius: 14,
      borderCurve: "continuous",
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: theme.heroChipBorder,
    },
    chipValue: {
      fontSize: 18,
      fontWeight: "800",
      color: theme.text,
      lineHeight: 20,
    },
    chipUnit: {
      fontSize: 11,
      fontWeight: "500",
      color: theme.heroMutedText,
    },
    chipLabel: {
      fontSize: 11,
      color: theme.heroMutedText,
      marginTop: 3,
    },
  });

export function HomeHero({
  progress,
  elapsed,
  remaining,
  title,
  subtitle,
}: HomeHeroProps) {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

  return (
    <LinearGradient
      colors={[theme.heroGradientStart, theme.heroGradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <Text style={styles.emoji}>{getGrowthEmoji(progress)}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.sub}>{subtitle}</Text>

      <View style={styles.barTrack}>
        <LinearGradient
          colors={["#00C49A", "#5BC27F"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.barFill, { width: `${progress}%` }]}
        />
        <Text style={styles.barText}>{progress}%</Text>
      </View>

      <View style={styles.chipRow}>
        <View style={styles.chip}>
          <Text style={styles.chipValue}>{elapsed}</Text>
          <Text style={styles.chipLabel}>경과</Text>
        </View>
        <View style={styles.chip}>
          <Text style={styles.chipValue}>{remaining}</Text>
          <Text style={styles.chipLabel}>남음</Text>
        </View>
        <View style={styles.chip}>
          <Text style={styles.chipValue}>
            {progress}
            <Text style={styles.chipUnit}>%</Text>
          </Text>
          <Text style={styles.chipLabel}>완료</Text>
        </View>
      </View>
    </LinearGradient>
  );
}
