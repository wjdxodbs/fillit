import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { DayCell } from "./DayCell";
import type { CellState } from "./DayCell";
import { CELL_GAP } from "../../constants/gridConstants";
import { useTheme } from "../../stores/themeStore";

interface GrassGridProps {
  rows: CellState[][];
  cellSize: number;
}

export const GrassGrid = React.memo(function GrassGrid({
  rows,
  cellSize,
}: GrassGridProps) {
  const { theme, isDark } = useTheme();
  const cellStyles = useMemo(() => {
    const base = {
      width: cellSize,
      height: cellSize,
      borderRadius: cellSize * 0.25,
    };
    const todayShadow = isDark
      ? [
          `0 0 0 1.5px ${theme.gardenCardBg}`,
          `0 0 0 2.5px #ffffff`,
          `0 0 8px rgba(0,196,154,0.7)`,
        ].join(", ")
      : [`0 0 0 1.5px ${theme.gardenCardBg}`, `0 0 0 2.5px #00C49A`].join(", ");
    return {
      empty: { ...base, backgroundColor: theme.grassEmpty },
      filled: { ...base, backgroundColor: theme.grassFilled },
      today: {
        ...base,
        backgroundColor: theme.grassFilled,
        boxShadow: todayShadow,
      },
    };
  }, [cellSize, theme, isDark]);

  return (
    <View>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((state, colIndex) => (
            <DayCell key={colIndex} style={cellStyles[state]} />
          ))}
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    marginBottom: CELL_GAP,
    gap: CELL_GAP,
  },
});
