import type { SkPicture } from "@shopify/react-native-skia";
import {
  CROP_COLORS,
  SOIL_TILE_COLOR,
  TODAY_COLOR,
} from "../constants/gardenPalette";
import {
  drawSunOrMoon,
  getSkyColor,
  type SceneDate,
} from "../components/goals/scene/hills";
import {
  drawHouse,
  drawHouseWindow,
  drawParticles,
} from "../components/home/garden/backdrop";
import { createBrush, drawAt, record } from "../components/home/garden/brush";
import {
  createHill,
  drawTurf,
  getTurf,
  hillY,
} from "../components/home/garden/ground";
import { NIGHT_TINT } from "../components/home/garden/island";
import { drawSeasonTree } from "../components/home/garden/plants";

/** 땅 위에 나무와 집이 서는 높이 */
export const SETUP_HEADROOM = 40;
/** 흙 위로 덮이는 풀의 높이 */
export const SETUP_TURF_HEIGHT = 18;

/** 제목 뒤의 해나 달, 날리는 눈이나 꽃잎 */
export const createSetupSkyPicture = (
  width: number,
  date: SceneDate,
): SkPicture =>
  record((b) => {
    drawSunOrMoon(b, 0.84 * width, 46, date.isDark);
    // 홈에서 흩날리는 높이(270부터)를 옮긴다
    b.canvas.translate(0, -270);
    drawParticles(b, { left: 0, width }, date.yearRatio, 0, date.isDark);
  });

/** 고르는 화면의 하늘과 흙 사이에 놓이는 땅. 흙은 비어 있다 */
export const createSetupGroundPicture = (
  width: number,
  date: SceneDate,
): SkPicture =>
  record((b) => {
    const { yearRatio, isDark } = date;
    const land = createBrush(b.canvas, isDark ? NIGHT_TINT : undefined);
    b.canvas.translate(0, SETUP_HEADROOM);
    // 능선이 낮아지는 곳에 뒤의 흙이 비치지 않게 하늘색을 깐다
    b.roundRect(0, -1, width, hillY(0) + 1, 0, getSkyColor("bottom", date));
    drawTurf(b, createHill(width), width, getTurf(yearRatio, isDark));
    [
      { u: 0.11, scale: 1 },
      { u: 0.17, scale: 0.75 },
    ].forEach(({ u, scale }) =>
      drawAt(land, u * width, hillY(u) + 2, scale, () =>
        drawSeasonTree(land, yearRatio),
      ),
    );
    drawAt(b, 0.86 * width, hillY(0.86) + 1, 0.8, () => {
      drawHouse(land, 0, 0);
      drawHouseWindow(b, 0, 0, isDark);
    });
  });

export const YEAR_BADGE_SIZE = 44;

/** 올해를 나타내는 작은 밭. 마지막 칸이 오늘이다 */
export const createYearBadgePicture = (): SkPicture =>
  record((b) => {
    b.roundRect(0, 0, YEAR_BADGE_SIZE, YEAR_BADGE_SIZE, 11, SOIL_TILE_COLOR);
    for (let i = 0; i < 16; i++) {
      b.roundRect(
        5 + (i % 4) * 8.8,
        5 + Math.floor(i / 4) * 8.8,
        7.4,
        7.4,
        1.8,
        i === 15 ? TODAY_COLOR : CROP_COLORS[Math.floor(i * 0.75)],
      );
    }
  });
