import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { FRAME_WIDTH } from "../components/home/garden/island";

/** 탭 바를 위해 시스템 영역 위에 비워 두는 높이 */
export const TAB_BAR_SPACE = 76;
/** 시안 좌표로 나타낸 홈의 좌우 여백 */
export const HOME_SIDE_MARGIN = 20;
// 날짜 줄의 위부터 탭 바의 위까지의 높이
const FRAME_HEIGHT = 656;

/** 폭 360 시안을 화면에 맞춘 배율과 자리. 홈 화면과 탭 바의 그림이 함께 쓴다 */
export function useHomeLayout() {
  const insets = useSafeAreaInsets();
  // 창 크기(useWindowDimensions)는 안드로이드 버전에 따라 시스템 바를 빼고 준다
  const frame = useSafeAreaFrame();
  const tabBarTop = frame.height - insets.bottom - TAB_BAR_SPACE;
  const availableHeight = tabBarTop - insets.top;
  const scale = Math.min(
    frame.width / FRAME_WIDTH,
    availableHeight / FRAME_HEIGHT,
  );
  return {
    insets,
    frame,
    scale,
    tabBarTop,
    // 남는 세로 공간은 섬의 위아래로 나눈다
    frameTop: insets.top + (availableHeight - FRAME_HEIGHT * scale) / 2,
  };
}
