import { PixelRatio } from "react-native";
import type { SkFont, SkPicture } from "@shopify/react-native-skia";
import { getMonthSpans, type YearProgress } from "../../../utils/yearProgress";
import {
  createBalloon,
  createClouds,
  drawIslets,
  drawParticles,
  drawSky,
  type Viewport,
} from "./backdrop";
import { record, type PixelGrid } from "./brush";
import { createIsland } from "./island";

/** 눈이나 꽃잎이 흩날리기 시작하는 높이. 그 위에는 글자가 있다 */
const PARTICLES_TOP = 270;
/** 하늘의 움직임까지 모두 멈추는 시각(초). 저절로 5초 넘게 움직이면 멈추는 버튼이 있어야 한다(WCAG 2.2.2) */
export const SCENE_DURATION = 4.5;

type SceneOptions = {
  progress: YearProgress;
  isDark: boolean;
  /** 시안 좌표 1이 화면에서 차지하는 크기 */
  scale: number;
  viewport: Viewport;
  font: SkFont | null;
};

/** 연출이 시작된 뒤 지난 시간(초)을 받아 그 순간의 화면을 그리는 함수를 만든다. */
export function createGardenScene({
  progress: { year, month, day, ratio: progress },
  isDark,
  scale,
  viewport,
  font,
}: SceneOptions): (seconds: number) => SkPicture {
  const grid: PixelGrid = {
    left: viewport.left,
    top: viewport.top,
    pixelsPerUnit: scale * PixelRatio.get(),
  };
  // 도형이 적어 이미지로 굽지 않는다. 화면 크기의 이미지는 메모리를 많이 쓴다
  const sky = record((b) => drawSky(b, viewport, progress, isDark));
  const drawClouds = createClouds(isDark, grid);
  const drawBalloon = createBalloon(progress, isDark, grid);
  const drawIsland = createIsland({
    months: getMonthSpans(year),
    month,
    day,
    progress,
    isDark,
    font,
    grid,
    drawForeground: (b) => drawIslets(b, progress, isDark),
  });

  return (seconds) =>
    record((b) => {
      b.canvas.scale(scale, scale);
      b.canvas.translate(-viewport.left, -viewport.top);
      b.canvas.drawPicture(sky);
      drawClouds(b, seconds);
      drawBalloon(b, seconds);
      drawIsland(b, seconds);
      drawParticles(
        b,
        { left: viewport.left, top: PARTICLES_TOP, width: viewport.width },
        progress,
        seconds,
        isDark,
      );
    });
}
