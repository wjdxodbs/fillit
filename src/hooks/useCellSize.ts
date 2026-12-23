import { useMemo } from "react";
import { useWindowDimensions } from "react-native";
import {
  COLUMNS,
  CELL_GAP,
  GRID_HORIZONTAL_PADDING,
} from "../constants/gridConstants";

export function useCellSize(extraPadding: number): number {
  const { width } = useWindowDimensions();
  return useMemo(() => {
    const available = width - GRID_HORIZONTAL_PADDING - extraPadding;
    return Math.max(
      1,
      Math.floor((available - (COLUMNS - 1) * CELL_GAP) / COLUMNS),
    );
  }, [width, extraPadding]);
}
