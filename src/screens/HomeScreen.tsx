import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { HOME_SIDE_MARGIN, useHomeLayout } from "../hooks/useHomeLayout";
import { useJuaFont } from "../hooks/useJuaFont";
import { useTodayStr } from "../hooks/useTodayStr";
import { useTheme } from "../stores/themeStore";
import { GardenScene } from "../components/home/garden/GardenScene";
import { FRAME_WIDTH } from "../components/home/garden/island";
import { MONTH_BAR_HEIGHT, MonthBar } from "../components/home/MonthBar";
import { YearSummary } from "../components/home/YearSummary";
import { SKY_RAMPS, rampColor } from "../constants/gardenPalette";
import { WEEKDAYS } from "../constants/gridConstants";
import { fromDateStr } from "../utils/dateUtils";
import { getYearProgress } from "../utils/yearProgress";

// 날짜 줄의 위에 놓이는 섬 그림의 y좌표. 1월 1일의 오늘 이름표가 버튼에 닿지 않아야 한다
const FRAME_TOP = 30;
const MONTH_BAR_BOTTOM_GAP = 14;

export function HomeScreen() {
  const { insets, frame, scale, tabBarTop, frameTop } = useHomeLayout();
  const { isDark } = useTheme();
  const { fontFamily, isReady } = useJuaFont();
  const todayStr = useTodayStr();
  const { progress, dateLabel } = useMemo(() => {
    const today = fromDateStr(todayStr);
    return {
      progress: getYearProgress(today),
      dateLabel: `${today.getMonth() + 1}월 ${today.getDate()}일 ${WEEKDAYS[today.getDay()]}요일`,
    };
  }, [todayStr]);

  const frameWidth = FRAME_WIDTH * scale;
  // 앱을 켤 때 텃밭이 그려지기 전에도 하늘로 보이게 한다
  const skyColor = rampColor(
    SKY_RAMPS[isDark ? "dark" : "light"].top,
    progress.ratio,
  );

  return (
    <View style={[styles.container, { backgroundColor: skyColor }]}>
      <GardenScene
        progress={progress}
        isDark={isDark}
        scale={scale}
        viewport={{
          left: (frameWidth - frame.width) / 2 / scale,
          top: FRAME_TOP - frameTop / scale,
          width: frame.width / scale,
          height: frame.height / scale,
        }}
      />
      {isReady && (
        <>
          <View
            style={[styles.overlay, { top: insets.top, width: frameWidth }]}
            pointerEvents="box-none"
          >
            <YearSummary
              progress={progress}
              dateLabel={dateLabel}
              scale={scale}
              fontFamily={fontFamily}
            />
          </View>
          <View
            style={[
              styles.overlay,
              {
                top:
                  tabBarTop - (MONTH_BAR_BOTTOM_GAP + MONTH_BAR_HEIGHT) * scale,
                width: frameWidth - HOME_SIDE_MARGIN * 2 * scale,
              },
            ]}
            pointerEvents="none"
          >
            <MonthBar
              progress={progress}
              scale={scale}
              fontFamily={fontFamily}
            />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    position: "absolute",
    alignSelf: "center",
  },
});
