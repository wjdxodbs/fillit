import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../../stores/themeStore";
import { type Theme } from "../../theme";

export const HOME_CARD_PADDING = 18;

interface HomeCardProps {
  title: string;
  children: React.ReactNode;
}

const createStyles = (theme: Theme, isDark: boolean) =>
  StyleSheet.create({
    card: {
      backgroundColor: theme.gardenCardBg,
      borderRadius: 24,
      borderCurve: "continuous",
      padding: HOME_CARD_PADDING,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: theme.gardenCardBorder,
      boxShadow: isDark ? "none" : "0 4px 14px rgba(91, 194, 127, 0.12)",
    },
    title: {
      fontSize: 14,
      fontWeight: "700",
      color: theme.text,
      marginBottom: 14,
    },
  });

export function HomeCard({ title, children }: HomeCardProps) {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      {children}
    </View>
  );
}
