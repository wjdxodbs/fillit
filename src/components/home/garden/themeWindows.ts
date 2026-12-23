import { ClipOp, Skia, TileMode, type SkPicture } from "@shopify/react-native-skia";
import {
  GRASS_RAMP,
  SIGN_COLORS,
  SKY_RAMPS,
  mixColor,
  rampColor,
} from "../../../constants/gardenPalette";
import type { ThemeMode } from "../../../stores/themeStore";
import {
  NIGHT_ISLET_TINT,
  drawCloud,
  drawHouseIslet,
  drawMoon,
  drawSun,
  getParticleKind,
} from "./backdrop";
import { createBrush, drawAt, record, type Brush, type Point } from "./brush";
import {
  HILL_HEIGHT,
  createHill,
  drawLitter,
  drawTurf,
  getSeason,
  getTurf,
  hillY,
} from "./ground";
import { NIGHT_TINT } from "./island";
import { MONTH_PLANTS, drawSeasonTree } from "./plants";
import { seededRandom } from "./random";

// 시안을 그린 폭. 이보다 좁은 화면에서는 창문과 간격만 줄인다
const DESIGN_WIDTH = 411;
const WINDOW_WIDTH = 114;
const WINDOW_HEIGHT = 150;
const WINDOW_GAP = 17;
const WINDOW_RADIUS = 15;
/** 왼쪽부터 창문의 순서. 그림과 버튼이 함께 쓴다 */
export const WINDOW_MODES: ThemeMode[] = ["light", "system", "dark"];
/** 고른 창문을 위로 올려 그리는 높이 */
export const SELECTED_WINDOW_LIFT = 2;
/** 땅 위에 나무와 장식이 서는 높이 */
const HEADROOM = 42;

const SELECTED_FRAME = { width: 6, color: SIGN_COLORS.face, shade: SIGN_COLORS.shade };
const FRAME = { width: 3.5, color: "#c08a4e", shade: "#8a5528" };
const FRAME_DEPTH = 4;

const ROOT_COLOR = "#a8764a";
// 언덕과 그 아래 흙이 맞닿는 색
const SOIL_TOP_COLOR = "#5e3517";

/** 화면 폭, 시스템 바 높이, 글자 배율로 정한 테마 창의 자리 */
export function getThemeSheetLayout(
  width: number,
  bottomInset: number,
  fontScale: number,
) {
  const scale = Math.min(1, width / DESIGN_WIDTH);
  const windowWidth = WINDOW_WIDTH * scale;
  const windowHeight = WINDOW_HEIGHT * scale;
  const gap = WINDOW_GAP * scale;
  const titleHeight = 24 * fontScale;
  const labelHeight = 25 * fontScale;
  const captionHeight = 18 * fontScale;
  const titleTop = HEADROOM + 24;
  const windowTop = titleTop + titleHeight + 16;
  const labelTop = windowTop + windowHeight + 15;
  const captionTop = labelTop + labelHeight + 6;
  const left =
    (width -
      WINDOW_MODES.length * windowWidth -
      (WINDOW_MODES.length - 1) * gap) /
    2;
  return {
    width,
    height: captionTop + captionHeight + 10 + bottomInset,
    scale,
    gap,
    groundTop: HEADROOM,
    titleTop,
    titleHeight,
    windowTop,
    windowWidth,
    windowHeight,
    windowRadius: WINDOW_RADIUS * scale,
    windowLefts: WINDOW_MODES.map((_, i) => left + i * (windowWidth + gap)),
    labelTop,
    labelHeight,
    captionTop,
    captionHeight,
  };
}

type ThemeSheetLayout = ReturnType<typeof getThemeSheetLayout>;

function fillGradient(
  b: Brush,
  top: number,
  width: number,
  height: number,
  from: string,
  to: string,
) {
  const paint = Skia.Paint();
  paint.setDither(true);
  paint.setShader(
    Skia.Shader.MakeLinearGradient(
      { x: 0, y: top },
      { x: 0, y: top + height },
      [Skia.Color(from), Skia.Color(to)],
      null,
      TileMode.Clamp,
    ),
  );
  b.canvas.drawRect(Skia.XYWHRect(0, top, width, height), paint);
}

function drawRoots(b: Brush, x: number, y: number) {
  const roots: Point[][] = [
    [[0, 0], [1.5, 8], [-3, 18], [-4, 26], [0, 35]],
    [[0, 6], [8, 10], [13, 19], [17, 28]],
    [[-1, 10], [-8, 13], [-13, 23]],
  ];
  roots.forEach((points) =>
    b.line(
      points.map(([dx, dy]): Point => [x + dx, y + dy]),
      ROOT_COLOR,
      2,
    ),
  );
}

function drawBulb(b: Brush, x: number, y: number) {
  [-2, 0, 2].forEach((dx) =>
    b.line(
      [
        [x + dx, y + 6],
        [x + dx * 2, y + 12],
      ],
      ROOT_COLOR,
      1.2,
    ),
  );
  b.poly(
    [
      [x, y - 11],
      [x + 5, y - 2],
      [x - 5, y - 2],
    ],
    "#c98a5a",
  );
  b.oval(x, y + 1, 7, 6, "#c98a5a");
  b.line(
    [
      [x, y - 8],
      [x - 2.4, y],
      [x, y + 6],
    ],
    "#a3683d",
    1.2,
  );
}

/** 왼쪽은 해, 오른쪽은 달 */
function drawSunAndMoon(b: Brush, x: number, y: number) {
  b.circle(x, y, 54, "rgba(255,248,220,0.24)");
  const drawHalf = (left: number, draw: () => void) => {
    b.canvas.save();
    b.canvas.clipRect(
      Skia.XYWHRect(left, y - 27, 27, 54),
      ClipOp.Intersect,
      true,
    );
    draw();
    b.canvas.restore();
  };
  drawHalf(x - 27, () => drawSun(b, x, y, false));
  drawHalf(x, () => drawMoon(b, x, y, 27 / 25, false));
}

/** 창문 안의 낮이나 밤 */
function drawView(
  b: Brush,
  mode: ThemeMode,
  isNight: boolean,
  progress: number,
  isSnowing: boolean,
) {
  const sky = SKY_RAMPS[isNight ? "dark" : "light"];
  fillGradient(
    b,
    0,
    WINDOW_WIDTH,
    WINDOW_HEIGHT,
    rampColor(sky.top, progress),
    rampColor(sky.bottom, progress),
  );
  if (isNight) {
    for (let i = 0; i < 20; i++) {
      b.circle(
        4 + seededRandom(i, 60) * 106,
        4 + seededRandom(i, 61) * 76,
        0.6 + seededRandom(i, 62) * 1.1,
        `rgba(255,255,255,${0.4 + seededRandom(i, 63) * 0.6})`,
      );
    }
  }
  if (mode === "system") {
    drawAt(b, WINDOW_WIDTH / 2, 34, 0.66, () => drawSunAndMoon(b, 0, 0));
  } else {
    drawAt(b, 84, 36, 0.66, () =>
      isNight ? drawMoon(b, 0, 0) : drawSun(b, 0, 0),
    );
  }
  if (!isNight) {
    drawCloud(b, { x: 16, y: 46, scale: 0.55 }, "rgba(255,255,255,0.8)");
  }
  drawCloud(
    b,
    { x: 64, y: 130, scale: 0.8 },
    isNight ? "rgba(150,170,235,0.22)" : "rgba(255,255,255,0.7)",
  );
  if (isSnowing) {
    for (let i = 0; i < 8; i++) {
      b.circle(
        4 + seededRandom(i, 64) * 106,
        8 + seededRandom(i, 65) * 134,
        1.1 + seededRandom(i, 66) * 1.3,
        "#ffffff",
      );
    }
  }

  const land = createBrush(b.canvas, isNight ? NIGHT_ISLET_TINT : undefined);
  drawAt(b, WINDOW_WIDTH / 2, 104, 1.36, () => {
    drawHouseIslet(b, land, 0, 0, rampColor(GRASS_RAMP, progress), isNight);
    drawAt(land, 19, 1, 0.72, () => drawSeasonTree(land, progress));
  });
}

function drawWindow(
  b: Brush,
  frameBrush: Brush,
  mode: ThemeMode,
  isSelected: boolean,
  progress: number,
  isSnowing: boolean,
) {
  const frame = isSelected ? SELECTED_FRAME : FRAME;
  // 고른 창문의 틀은 불빛을 받은 것처럼 밤에도 어둡게 하지 않는다
  const brush = isSelected ? b : frameBrush;
  [
    { y: FRAME_DEPTH, color: frame.shade },
    { y: 0, color: frame.color },
  ].forEach(({ y, color }) =>
    brush.roundRect(
      -frame.width,
      y - frame.width,
      WINDOW_WIDTH + frame.width * 2,
      WINDOW_HEIGHT + frame.width * 2,
      WINDOW_RADIUS + frame.width,
      color,
    ),
  );

  b.canvas.save();
  b.canvas.clipRRect(
    Skia.RRectXY(
      Skia.XYWHRect(0, 0, WINDOW_WIDTH, WINDOW_HEIGHT),
      WINDOW_RADIUS,
      WINDOW_RADIUS,
    ),
    ClipOp.Intersect,
    true,
  );
  drawView(b, mode, mode === "dark", progress, isSnowing);
  if (mode === "system") {
    b.canvas.clipRect(
      Skia.XYWHRect(WINDOW_WIDTH / 2, 0, WINDOW_WIDTH / 2, WINDOW_HEIGHT),
      ClipOp.Intersect,
      true,
    );
    drawView(b, mode, true, progress, isSnowing);
  }
  b.canvas.restore();
}

type ThemeSheetOptions = {
  layout: ThemeSheetLayout;
  /** 한 해의 진행률(0~1) */
  progress: number;
  isDark: boolean;
  selected: ThemeMode;
};

/** 테마 창의 배경. 탭 바의 땅이 올라오고 흙 속에 창문 세 개가 있다 */
export function createThemeSheetPicture({
  layout,
  progress,
  isDark,
  selected,
}: ThemeSheetOptions): SkPicture {
  const { width, height, scale, windowTop, captionTop } = layout;
  const isSnowing = getParticleKind(progress, isDark) === "snow";
  // 둥근 나무는 전나무보다 낮아 조금 키운다
  const treeScale = isSnowing ? 1 : 1.2;
  const { sheetPlants, litter } = getSeason(progress);
  const hill = createHill(width);
  const soilTop = HEADROOM + HILL_HEIGHT;
  const night = (color: string) =>
    isDark ? mixColor(color, NIGHT_TINT.color, NIGHT_TINT.amount) : color;

  return record((b) => {
    const land = createBrush(b.canvas, isDark ? NIGHT_TINT : undefined);

    drawAt(land, 0, HEADROOM, 1, () =>
      land.poly(
        [
          ...hill.map(([x, y]): Point => [x, y + HILL_HEIGHT]),
          [width, HILL_HEIGHT * 2],
          [0, HILL_HEIGHT * 2],
        ],
        SOIL_TOP_COLOR,
      ),
    );
    // 시스템 버튼 자리까지 경계 없이 잇고, 높이가 픽셀 중간에 걸려도 비치지 않게 1을 더한다
    fillGradient(
      b,
      soilTop + HILL_HEIGHT,
      width,
      height - soilTop - HILL_HEIGHT + 1,
      night(SOIL_TOP_COLOR),
      night("#371c0a"),
    );

    drawRoots(land, 48 * scale, HEADROOM + 10);
    drawBulb(land, width - 104 * scale, HEADROOM + 34);
    drawBulb(land, width - 84 * scale, HEADROOM + 40);
    const pebbles: Point[] = [
      [14, HEADROOM + 30],
      [width - 14, HEADROOM + 58],
      [120 * scale, HEADROOM + 52],
      [20 * scale, captionTop + 9],
      [116 * scale, captionTop + 15],
      [width - 22 * scale, captionTop + 13],
      [width - 124 * scale, captionTop + 18],
    ];
    pebbles.forEach(([x, y], i) =>
      land.oval(x, y, 3 + (i % 3), 2.2, "#8a6a4c"),
    );

    drawAt(b, 0, HEADROOM, 1, () => {
      drawTurf(b, hill, width, getTurf(progress, isDark));
      drawLitter(land, width, litter);
      const plantAt = (x: number, size: number, draw: () => void) =>
        drawAt(land, x, hillY(x / width) + 2, size, draw);
      [
        [48 * scale, 1.2],
        [76 * scale, 0.85],
        [width - 28 * scale, 0.9],
      ].forEach(([x, size]) =>
        plantAt(x, size * treeScale, () => drawSeasonTree(land, progress)),
      );
      sheetPlants.forEach(({ month, seed, right, size }) =>
        plantAt(width - right * scale, size, () =>
          MONTH_PLANTS[month](land, seed),
        ),
      );
    });

    WINDOW_MODES.forEach((mode, i) => {
      const left = layout.windowLefts[i];
      const isSelected = mode === selected;
      if (isSelected && isDark) {
        b.glow(
          left + layout.windowWidth / 2,
          windowTop + layout.windowHeight / 2,
          108 * scale,
          "rgba(255,215,106,0.34)",
          "rgba(255,215,106,0)",
        );
      }
      const top = windowTop - (isSelected ? SELECTED_WINDOW_LIFT : 0);
      drawAt(b, left, top, scale, () =>
        drawWindow(b, land, mode, isSelected, progress, isSnowing),
      );
    });
  });
}
