import {
  ClipOp,
  Skia,
  type SkFont,
  type SkPath,
} from "@shopify/react-native-skia";
import {
  CROP_COLORS,
  GRASS_RAMP,
  GRASS_SHADE_COLOR,
  GRAVEL_COLOR,
  NIGHT_COLOR,
  RED_INK_COLOR,
  SIGN_COLORS,
  SOIL_COLOR,
  TODAY_COLOR,
  mixColor,
  rampColor,
} from "../../../constants/gardenPalette";
import type { MonthSpan } from "../../../utils/yearProgress";
import {
  bake,
  createBrush,
  drawAt,
  drawLayer,
  record,
  type Brush,
  type Layer,
  type PixelGrid,
  type Point,
  type Tint,
} from "./brush";
import { MONTH_PLANTS } from "./plants";
import { clamp, seededRandom } from "./random";

/** 시안의 기준 폭. 섬의 모든 좌표는 이 폭을 기준으로 한다 */
export const FRAME_WIDTH = 360;

// 섬 좌표: 한 달은 8칸 x 4줄, 가로 석 달 x 세로 네 계절
const PLOT_COLUMNS = 8;
const PLOT_ROWS = 4;
const SLOTS_PER_MONTH = PLOT_COLUMNS * PLOT_ROWS;
const MONTHS_PER_ROW = 3;
const PATH_WIDTH = 0.75;
const EDGE = 0.6;
const ISLAND_X = PLOT_COLUMNS * 3 + 2 * PATH_WIDTH + 2 * EDGE;
const ISLAND_Y = PLOT_ROWS * 4 + 3 * PATH_WIDTH + 2 * EDGE;
const HALF_CELL_WIDTH = 346 / (ISLAND_X + ISLAND_Y);
const HALF_CELL_HEIGHT = 5.3;
const ORIGIN_X = 7 + ISLAND_Y * HALF_CELL_WIDTH;
const ORIGIN_Y = 303;

const SOIL_HEIGHT = 1.2;
const TODAY_HEIGHT = 17;
export const NIGHT_TINT: Tint = { color: NIGHT_COLOR, amount: 0.18 };
/** 땅의 그림과 이어지는 RN 뷰의 색. 밤에는 그림과 같은 만큼 어둡게 한다 */
export const tintNight = (color: string, isDark: boolean) =>
  isDark ? mixColor(color, NIGHT_TINT.color, NIGHT_TINT.amount) : color;
/** 하루가 한 칸인 밭의 작물 색. 밤에도 구분되게 땅보다 덜 어둡게 한다 */
export const tintNightCrop = (color: string, isDark: boolean) =>
  isDark ? mixColor(color, NIGHT_TINT.color, NIGHT_TINT.amount * 0.35) : color;

// 연출 시간(초): 달이 차례로 솟은 뒤 오늘 칸이 솟고 깃발이 선다
const MONTHS_STAGGER = 0.95;
const MONTH_RISE = 0.38;
const TODAY_START = 1.15;
const TODAY_RISE = 0.55;
const FLAG_START = 1.3;
const FLAG_RISE = 0.3;
const SPARKLE_START = 1.25;
const SPARKLE_DURATION = 0.9;
const MONTH_DEPTH = 24;

type Cell = {
  month: number;
  slot: number;
  /** 그해의 며칠째인지. null은 날짜가 아닌 자리(디딤돌) */
  day: number | null;
  x: number;
  y: number;
};

const iso = (x: number, y: number, z = 0): Point => [
  ORIGIN_X + (x - y) * HALF_CELL_WIDTH,
  ORIGIN_Y + (x + y) * HALF_CELL_HEIGHT - z,
];
const plotX = (month: number) =>
  EDGE + (month % MONTHS_PER_ROW) * (PLOT_COLUMNS + PATH_WIDTH);
const plotY = (month: number) =>
  EDGE + Math.floor(month / MONTHS_PER_ROW) * (PLOT_ROWS + PATH_WIDTH);

/** 한 달의 32자리를 뒤에서 앞으로 그리는 순서로 만든다 */
function createMonthCells(month: number, { days, daysBefore }: MonthSpan) {
  const cells: Cell[] = Array.from({ length: SLOTS_PER_MONTH }, (_, slot) => ({
    month,
    slot,
    day: slot < days ? daysBefore + slot + 1 : null,
    x: plotX(month) + (slot % PLOT_COLUMNS),
    y: plotY(month) + Math.floor(slot / PLOT_COLUMNS),
  }));
  return cells.sort((a, b) => a.x + a.y - b.x - b.y || a.x - b.x);
}

/** 땅 위로 나온 부분만 남기는 영역. 흙 속에서 솟는 것처럼 보이게 한다 */
function createClip(
  x: number,
  y: number,
  width: number,
  height: number,
  skyHeight: number,
): SkPath {
  const outline = [
    iso(x, y + height),
    iso(x + width, y + height),
    iso(x + width, y),
    iso(x + width, y, skyHeight),
    iso(x, y, skyHeight),
    iso(x, y + height, skyHeight),
  ];
  return Skia.Path.Make().addPoly(
    outline.map(([px, py]) => ({ x: px, y: py })),
    true,
  );
}

const createPlotClip = (month: number) =>
  createClip(
    plotX(month) - 0.12,
    plotY(month) - 0.12,
    PLOT_COLUMNS + 0.24,
    PLOT_ROWS + 0.24,
    60,
  );

// 같은 달 작물이 겹치지 않게 대각선으로 띄워 심는다
const hasPlant = ({ slot }: Cell) =>
  ((slot % PLOT_COLUMNS) + Math.floor(slot / PLOT_COLUMNS) * 3) % 5 === 1;

const easeOutBack = (t: number) =>
  1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

function drawTile(
  b: Brush,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
) {
  b.poly(
    [
      iso(x, y),
      iso(x + width, y),
      iso(x + width, y + height),
      iso(x, y + height),
    ],
    color,
  );
}

function drawCube(
  b: Brush,
  { x, y }: Cell,
  height: number,
  color: string,
  size = 0.94,
) {
  const inset = (1 - size) / 2;
  const left = x + inset;
  const back = y + inset;
  const right = x + 1 - inset;
  const front = y + 1 - inset;
  b.poly(
    [
      iso(left, front),
      iso(right, front),
      iso(right, front, height),
      iso(left, front, height),
    ],
    mixColor(color, "#3a1d28", 0.22),
  );
  b.poly(
    [
      iso(right, back),
      iso(right, front),
      iso(right, front, height),
      iso(right, back, height),
    ],
    mixColor(color, "#2b1630", 0.4),
  );
  b.poly(
    [
      iso(left, back, height),
      iso(right, back, height),
      iso(right, front, height),
      iso(left, front, height),
    ],
    color,
  );
}

function drawSteppingStone(b: Brush, { x, y }: Cell) {
  const [cx, cy] = iso(x + 0.5, y + 0.5);
  drawTile(b, x - 0.14, y - 0.14, 1.28, 1.28, GRAVEL_COLOR);
  b.oval(cx, cy + 1.5, 6.1, 3.9, "#4c5561");
  b.oval(cx, cy, 6.1, 3.9, "#7a8593");
}

/** 남은 날: 흙 위에 그 달 작물 색의 씨앗 */
function drawSeed(b: Brush, cell: Cell) {
  const [x, y] = iso(cell.x + 0.5, cell.y + 0.5, SOIL_HEIGHT);
  const crop = CROP_COLORS[cell.month];
  b.oval(x, y, 1.7, 1.2, mixColor(SOIL_COLOR, crop, 0.5));
  if (hasPlant(cell)) {
    b.line(
      [
        [x, y],
        [x, y - 7],
      ],
      "#c08a52",
      1.4,
    );
    b.roundRect(x - 3, y - 12, 6, 6, 1.5, crop);
  }
}

function drawGrownCell(b: Brush, cell: Cell, day: number) {
  const height = 5 + seededRandom(day) * 4.5;
  drawCube(
    b,
    cell,
    height,
    mixColor(
      CROP_COLORS[cell.month],
      seededRandom(day, 6) < 0.5 ? "#ffffff" : "#1d5b3a",
      seededRandom(day, 7) * 0.12,
    ),
  );
  if (hasPlant(cell)) {
    const [x, y] = iso(cell.x + 0.5, cell.y + 0.55, height);
    drawAt(b, x, y, 1.08, () => MONTH_PLANTS[cell.month](b, day));
  }
}

/** 섬의 옆면 하나: 잔디 처마, 겉흙, 점토, 바위 */
function drawCliff(
  b: Brush,
  from: Point,
  to: Point,
  isShaded: boolean,
  grass: string,
) {
  const segments = 26;
  const side = isShaded ? 1 : 0;
  const at = (u: number): Point => [
    from[0] + (to[0] - from[0]) * u,
    from[1] + (to[1] - from[1]) * u,
  ];
  const nearness = (u: number) => (isShaded ? 1 - u : u);
  const depth = (i: number) =>
    13 +
    Math.pow(nearness(i / segments), 1.25) * 46 +
    (i % 2 ? 5 : 0) +
    seededRandom(i, side + 60) * 7;

  const drawBand = (end: number, color: string) => {
    const top: Point[] = [];
    const bottom: Point[] = [];
    for (let i = 0; i <= segments; i++) {
      const [x, y] = at(i / segments);
      top.push([x, y - 1]);
      bottom.unshift([x, y + depth(i) * end]);
    }
    b.poly(
      [...top, ...bottom],
      isShaded ? mixColor(color, "#1d1030", 0.3) : color,
    );
  };
  drawBand(1, "#8d7f8c");
  drawBand(0.78, "#a86a3d");
  drawBand(0.5, "#8a5029");
  drawBand(0.26, "#633515");

  for (let i = 1; i < segments; i++) {
    const [x, y] = at(i / segments);
    const d = depth(i);
    if (i % 3 === 0) {
      b.oval(x, y + d * 0.4, 3.4, 2.3, isShaded ? "#6d5a63" : "#c9b7a6");
    }
    if (i % 4 === 1) {
      b.poly(
        [
          [x - 4, y + d * 0.7],
          [x + 3, y + d * 0.66],
          [x + 5, y + d * 0.82],
          [x - 2, y + d * 0.88],
        ],
        isShaded ? "#5b5064" : "#b3a5b0",
      );
    }
    if (nearness(i / segments) > 0.35 && i % 4 === 2) {
      b.line(
        [
          [x, y + d * 0.85],
          [x + (seededRandom(i, 3) - 0.5) * 7, y + d + 5],
          [
            x + (seededRandom(i, 4) - 0.5) * 11,
            y + d + 9 + seededRandom(i, 5) * 7,
          ],
        ],
        "#6b4022",
        1.5,
      );
    }
  }

  const tuftWidth = (Math.abs(to[0] - from[0]) / segments) * 0.62;
  const tuftColor = isShaded
    ? mixColor(grass, "#173a3a", 0.4)
    : mixColor(grass, GRASS_SHADE_COLOR, 0.2);
  for (let i = 0; i < segments; i++) {
    const [x, y] = at((i + 0.5) / segments);
    const length = 5 + seededRandom(i, side + 70) * 8;
    b.roundRect(
      x - tuftWidth,
      y - 4,
      tuftWidth * 2,
      length + 3,
      Math.min(tuftWidth, (length + 3) / 2),
      tuftColor,
    );
  }
}

function drawCrystal(b: Brush, x: number, y: number, size: number) {
  b.poly(
    [
      [x - 6 * size, y + 4],
      [x - 3 * size, y - 8 * size],
      [x, y + 3],
    ],
    "#8fe9f2",
  );
  b.poly(
    [
      [x - 1, y + 5],
      [x + 4 * size, y - 11 * size],
      [x + 7 * size, y + 4],
    ],
    "#5fcfe6",
  );
}

function drawGround(b: Brush, grass: string) {
  const left = iso(0, ISLAND_Y);
  const front = iso(ISLAND_X, ISLAND_Y);
  const right = iso(ISLAND_X, 0);
  drawCliff(b, left, front, false, grass);
  drawCliff(b, front, right, true, grass);
  drawCrystal(b, front[0] - 34, front[1] + 30, 1);
  drawCrystal(b, front[0] + 30, front[1] + 22, 0.8);

  // 섬 가장자리만 풀로 두고 안쪽 길은 모두 자갈이다
  const rim = 0.42;
  const innerX = ISLAND_X - 2 * rim;
  const innerY = ISLAND_Y - 2 * rim;
  drawTile(b, 0, 0, ISLAND_X, ISLAND_Y, grass);
  drawTile(b, rim, rim, innerX, innerY, GRAVEL_COLOR);
  for (let i = 0; i < 260; i++) {
    const [x, y] = iso(
      rim + seededRandom(i, 90) * innerX,
      rim + seededRandom(i, 91) * innerY,
    );
    b.oval(x, y, 1, 0.7, seededRandom(i, 92) < 0.5 ? "#d6c4aa" : "#94806a");
  }
  for (let month = 0; month < 12; month++) {
    drawTile(
      b,
      plotX(month) - 0.12,
      plotY(month) - 0.12,
      PLOT_COLUMNS + 0.24,
      PLOT_ROWS + 0.24,
      "#351b0a",
    );
  }
}

function drawMonthSigns(
  b: Brush,
  currentMonth: number,
  isDark: boolean,
  font: SkFont | null,
) {
  for (let month = 0; month < 12; month++) {
    const [x, y] = iso(plotX(month) - 0.1, plotY(month) + PLOT_ROWS + 0.1);
    const isCurrent = month === currentMonth;
    const width = isCurrent ? 23 : 19;
    const height = isCurrent ? 18 : 15;
    const top = y - (isCurrent ? 26 : 20);
    if (isDark) {
      b.glow(
        x,
        top + 8,
        isCurrent ? 30 : 20,
        isCurrent ? "rgba(255,120,140,0.4)" : "rgba(255,214,120,0.5)",
        isCurrent ? "rgba(255,120,140,0)" : "rgba(255,214,120,0)",
      );
    }
    b.line(
      [
        [x, y],
        [x, top + height - 2],
      ],
      "#5b3315",
      2.4,
    );
    b.roundRect(
      x - width / 2,
      top,
      width,
      height,
      4.5,
      isCurrent ? TODAY_COLOR : isDark ? "#ffe3a1" : SIGN_COLORS.face,
    );
    if (font) {
      font.setSize(isCurrent ? 15 : 14);
      b.text(
        String(month + 1),
        x,
        top + height / 2,
        isCurrent ? "#2b0410" : SIGN_COLORS.ink,
        font,
      );
    }
  }
}

/** 원점에 깃대가 꽂히는 오늘 깃발. x는 가장자리에서 이름표가 잘리지 않게 하는 데 쓴다 */
function drawFlag(b: Brush, x: number, font: SkFont | null) {
  b.line(
    [
      [0, 0],
      [0, -22],
    ],
    "#ffffff",
    2.6,
  );
  const labelX = clamp(x, 30, FRAME_WIDTH - 30) - x;
  b.roundRect(labelX - 23, -44, 46, 25, 12.5, "#ffffff");
  if (font) {
    font.setSize(15);
    b.text("오늘", labelX, -31.5, RED_INK_COLOR, font);
  }
}

function drawSparkles(b: Brush, x: number, y: number, spread: number) {
  const radius = 10 + 44 * (1 - Math.pow(1 - spread, 3));
  const alpha = 1 - spread;
  const colors = [
    `rgba(255,210,63,${alpha})`,
    `rgba(255,70,104,${alpha})`,
    `rgba(255,255,255,${alpha})`,
  ];
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    b.circle(
      x + Math.cos(angle) * radius,
      y + Math.sin(angle) * radius * 0.75 - 6,
      3.2 * (1 - spread * 0.6),
      colors[i % colors.length],
    );
  }
}

type IslandOptions = {
  /** 12개월의 일수 */
  months: MonthSpan[];
  month: number;
  day: number;
  /** 한 해의 진행률(0~1) */
  progress: number;
  isDark: boolean;
  font: SkFont | null;
  grid: PixelGrid;
  /** 섬 앞에 함께 구워 둘 그림 */
  drawForeground: (b: Brush) => void;
};

/** 섬과 작물, 팻말의 빛이 모두 들어가는 자리. 빛은 시안 폭 밖으로 조금 나간다 */
const ISLAND_BOUNDS = Skia.XYWHRect(-20, 250, FRAME_WIDTH + 40, 390);

/**
 * 섬을 달 단위 이미지로 구워 두고, 프레임마다 이미지만 옮겨 그리는 함수를 돌려준다.
 */
export function createIsland({
  months,
  month: currentMonth,
  day: today,
  progress,
  isDark,
  font,
  grid,
  drawForeground,
}: IslandOptions) {
  const tint = isDark ? NIGHT_TINT : undefined;
  const allCells = months.map((span, month) => createMonthCells(month, span));
  const currentCells = allCells[currentMonth];
  const todayIndex = currentCells.findIndex((cell) => cell.day === today);
  const todayCell = currentCells[todayIndex];

  // 아무것도 자라지 않은 흙밭은 열두 달이 똑같아 하나만 만들어 옮겨 찍는다
  const [originX, originY] = iso(plotX(0), plotY(0));
  const soilPlot = record((b) => {
    createMonthCells(0, { days: SLOTS_PER_MONTH, daysBefore: 0 }).forEach(
      (cell) => drawCube(b, cell, SOIL_HEIGHT, SOIL_COLOR, 0.88),
    );
  }, tint);
  const ground = bake(
    (b) => {
      drawGround(b, rampColor(GRASS_RAMP, progress));
      allCells.forEach((cells, month) => {
        const [x, y] = iso(plotX(month), plotY(month));
        b.canvas.save();
        b.canvas.translate(x - originX, y - originY);
        b.canvas.drawPicture(soilPlot);
        b.canvas.restore();
        cells
          .filter((cell) => cell.day === null)
          .forEach((cell) => drawSteppingStone(b, cell));
      });
    },
    ISLAND_BOUNDS,
    grid,
    tint,
  );

  const bakeRising = (
    clip: SkPath,
    draw: (b: Brush) => void,
  ): { clip: SkPath; layer: Layer } => ({
    clip,
    layer: bake(draw, clip.getBounds(), grid, tint),
  });
  const drawCells = (b: Brush, cells: Cell[]) =>
    cells.forEach((cell) => {
      if (cell.day === null) return;
      if (cell.day > today) drawSeed(b, cell);
      else drawGrownCell(b, cell, cell.day);
    });

  const pastMonths = allCells
    .slice(0, currentMonth)
    .map((cells, month) =>
      bakeRising(createPlotClip(month), (b) => drawCells(b, cells)),
    );
  // 오늘 칸은 따로 움직이므로 그 달을 오늘의 뒤쪽과 앞쪽으로 나눈다
  const currentClip = createPlotClip(currentMonth);
  const behindToday = bakeRising(currentClip, (b) =>
    drawCells(b, currentCells.slice(0, todayIndex)),
  );
  const beforeToday = bakeRising(currentClip, (b) =>
    drawCells(b, currentCells.slice(todayIndex + 1)),
  );
  const [todayX, todayY] = iso(todayCell.x + 0.5, todayCell.y + 0.5);
  const todayClip = createClip(
    todayCell.x,
    todayCell.y,
    1,
    1,
    TODAY_HEIGHT * 2,
  );
  const todayShape = createClip(todayCell.x, todayCell.y, 1, 1, TODAY_HEIGHT);
  // 밤에도 오늘 칸은 어둡게 하지 않는다
  const todayColumn = {
    clip: todayClip,
    layer: bake(
      (b) => {
        drawCube(b, todayCell, TODAY_HEIGHT, TODAY_COLOR, 0.98);
        // 윗면에서 켜진 빛이 옆면 위쪽까지 흘러내린다
        b.canvas.clipPath(todayShape, ClipOp.Intersect, true);
        b.glow(
          todayX,
          todayY - TODAY_HEIGHT,
          TODAY_HEIGHT * 1.15,
          "rgba(255,240,205,0.9)",
          "rgba(255,170,140,0)",
        );
      },
      todayClip.getBounds(),
      grid,
    ),
  };
  const foreground = bake(
    (b) => {
      const tinted = createBrush(b.canvas, tint);
      allCells
        .slice(currentMonth + 1)
        .forEach((cells) => drawCells(tinted, cells));
      drawMonthSigns(b, currentMonth, isDark, font);
      drawForeground(b);
    },
    ISLAND_BOUNDS,
    grid,
  );

  const flag = bake(
    (b) => {
      b.canvas.translate(todayX, todayY - TODAY_HEIGHT);
      drawFlag(b, todayX, font);
    },
    Skia.XYWHRect(todayX - 60, todayY - TODAY_HEIGHT - 50, 120, 54),
    grid,
  );
  const bakeGlow = (y: number, radius: number, alpha: number) =>
    bake(
      (b) =>
        b.glow(
          todayX,
          y,
          radius,
          `rgba(255,96,124,${alpha})`,
          "rgba(255,96,124,0)",
        ),
      Skia.XYWHRect(todayX - radius, y - radius, radius * 2, radius * 2),
      grid,
    );
  // 뒤로 퍼지는 빛과, 앞쪽 이웃 칸에 비치는 빛
  const halo = bakeGlow(todayY - TODAY_HEIGHT, 44, isDark ? 0.58 : 0.45);
  const spill = bakeGlow(todayY - 4, 24, isDark ? 0.5 : 0.45);

  /** 흙 속 depth만큼 아래에서 제자리로 솟아오르게 그린다 */
  const drawRising = (
    b: Brush,
    { clip, layer }: ReturnType<typeof bakeRising>,
    rise: number,
    depth: number,
  ) => {
    if (rise === 0) return;
    if (rise === 1) {
      drawLayer(b, layer);
      return;
    }
    b.canvas.save();
    b.canvas.clipPath(clip, ClipOp.Intersect, false);
    b.canvas.translate(0, (1 - easeOutBack(rise)) * depth);
    drawLayer(b, layer);
    b.canvas.restore();
  };

  return (b: Brush, seconds: number) => {
    const monthProgress = (month: number) =>
      clamp(
        (seconds - (month / (currentMonth + 1)) * MONTHS_STAGGER) / MONTH_RISE,
      );
    const todayProgress = clamp((seconds - TODAY_START) / TODAY_RISE);
    const lift = (1 - easeOutBack(todayProgress)) * TODAY_HEIGHT;
    // 빛은 솟아오르는 칸을 따라 올라간다
    const drawTodayLight = (light: Layer) => {
      if (todayProgress === 0) return;
      b.canvas.save();
      b.canvas.translate(0, lift);
      drawLayer(b, light);
      b.canvas.restore();
    };

    drawLayer(b, ground);
    pastMonths.forEach((past, month) =>
      drawRising(b, past, monthProgress(month), MONTH_DEPTH),
    );
    drawRising(b, behindToday, monthProgress(currentMonth), MONTH_DEPTH);
    // 오늘 칸의 빛이 오늘 칸과 팻말을 흐리지 않도록 먼저 그린다
    drawTodayLight(halo);
    drawRising(b, todayColumn, todayProgress, TODAY_HEIGHT);
    drawRising(b, beforeToday, monthProgress(currentMonth), MONTH_DEPTH);
    // 칸의 모서리가 빛에 묻히지 않게 지금 솟아 있는 만큼의 칸은 빼고 비춘다
    b.canvas.save();
    b.canvas.clipPath(
      createClip(todayCell.x, todayCell.y, 1, 1, TODAY_HEIGHT - lift),
      ClipOp.Difference,
      true,
    );
    drawTodayLight(spill);
    b.canvas.restore();
    drawLayer(b, foreground);
    if (todayProgress === 0) return;

    // 깃발은 솟아오르는 칸의 윗면을 따라 올라가며 커진다
    const flagScale = clamp((seconds - FLAG_START) / FLAG_RISE);
    b.canvas.save();
    b.canvas.translate(0, lift);
    if (flagScale > 0) {
      b.canvas.translate(todayX, todayY - TODAY_HEIGHT);
      b.canvas.scale(flagScale, flagScale);
      b.canvas.translate(-todayX, TODAY_HEIGHT - todayY);
      drawLayer(b, flag);
    }
    b.canvas.restore();

    const spread = clamp((seconds - SPARKLE_START) / SPARKLE_DURATION);
    if (spread > 0 && spread < 1) {
      drawSparkles(b, todayX, todayY - TODAY_HEIGHT + lift, spread);
    }
  };
}
