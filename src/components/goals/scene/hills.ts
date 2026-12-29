import {
  ClipOp,
  PaintStyle,
  Skia,
  StrokeCap,
  StrokeJoin,
  type SkPicture,
} from "@shopify/react-native-skia";
import {
  CROP_COLORS,
  GRASS_RAMP,
  HILL_RAMPS,
  NIGHT_COLOR,
  SKY_RAMPS,
  mixColor,
  rampColor,
} from "../../../constants/gardenPalette";
import type { GoalStatus } from "../../../utils/goalProgress";
import {
  drawCloud,
  drawMoon,
  drawParticles,
  drawSun,
} from "../../home/garden/backdrop";
import {
  FRAME_WIDTH,
  drawAt,
  fillGradient,
  record,
  type Brush,
  type Point,
  type Shapes,
} from "../../home/garden/brush";
import { drawGoalFlag, getSeasonDecor, getTurf } from "../../home/garden/ground";
import {
  MONTH_PLANTS,
  drawSeasonTree,
  getSeasonName,
} from "../../home/garden/plants";
import { seededRandom } from "../../home/garden/random";
import {
  drawFence,
  drawSeasonProp,
  drawTent,
  drawTraveler,
  drawTreePair,
} from "./figures";

/** 날짜와 테마. 하늘, 풀, 나무, 옷차림을 정한다 */
export type SceneDate = {
  /** 한 해의 진행률(0~1) */
  yearRatio: number;
  isDark: boolean;
};

export type HillColors = { top: string; bottom: string };

/** 빈 길과 들판 그림에서 능선의 기준선까지의 높이 */
export const EMPTY_RIDGE_TOP = 150;
export const MEADOW_RIDGE_TOP = 50;
/** 기준선 아래로 여행자의 빛과 밭고랑이 들어가는 높이 */
export const RIDGE_DEPTH = 46;
export const BADGE_SIZE = { width: 56, height: 52 };

const RIDGE_SEGMENTS = 48;
/** 하늘색이 다 바뀌는 높이 */
export const SKY_LENGTH = 244;

// 가로 위치는 모두 화면 폭에 대한 비율이다
const PATH_START = 0.08;
const EMPTY_PATH_END = 0.79;
const FLAG_RIDGE_X = 0.905;
const TENT_X = 0.115;
const WAITING_X = 0.2;
const LITTER_SPOTS = [0.05, 0.31, 0.47, 0.58, 0.7, 0.95];

/** 도착한 언덕에 심는 작물 수. 여행자와 깃발이 돋보이게 줄인다 */
const ARRIVED_CROP_COUNT = 9;

/** 들판 소품 한 줄의 최소 높이. 남는 높이가 이보다 작으면 그리지 않는다 */
export const SCENERY_ROW_HEIGHT = 100;
/** 밭 한 뙈기에 심는 작물의 자리 */
const SCENERY_PATCH: Point[] = [
  [-24, -9],
  [0, -11],
  [24, -9],
  [-14, 3],
  [10, 3],
  [34, 3],
];

const NIGHT_LAND = { color: NIGHT_COLOR, amount: 0.14 };
const NIGHT_TRAVELER = { color: NIGHT_COLOR, amount: 0.06 };
const NIGHT_SEED_COLOR = "#c9d6f5";
const SEED_COLOR = "#8a5528";
const CONFETTI_COLORS = ["#ff4f6b", "#ffd23f", "#6cc7ff", "#ffffff", "#b66bff"];

const PILL_GAP = 28.5;
const PILL_MARGIN = 12;
const PILL_TAIL = 5;
/** 말풍선과 해의 중심이 이보다 가까우면 서로 닿는다 */
const SUN_CLEARANCE = 44;
/** 말풍선의 크기. 그림에는 꼬리만 있고 몸통은 RN 뷰다 */
const PILL_SIZE = { width: 48, waitingWidth: 58, height: 25 };

type HillSize = {
  /** 그림에서 능선의 기준선까지의 높이. 말풍선, 여행자, 하늘이 들어간다 */
  ridgeTop: number;
  scale: number;
  turfHeight: number;
  /** 길의 끝과 깃발. 화면 폭에 대한 비율 */
  pathEnd: number;
  flagX: number;
  flagScale: number;
  /** 깃발 그림의 원점에서 왼쪽 깃대까지의 거리 */
  poleOffset: number;
  /** 말풍선이 깃대를 넘어갈 수 있는 거리 */
  pillOverhang: number;
  /** FRAME_WIDTH 폭에 심는 작물 수 */
  cropCount: number;
};

/** 맨 앞의 큰 언덕 */
export const HERO_HILL: HillSize = {
  ridgeTop: 116,
  scale: 1.42,
  turfHeight: 8.75,
  pathEnd: 0.75,
  flagX: 0.885,
  flagScale: 1.5,
  poleOffset: 5,
  pillOverhang: -5,
  cropCount: 13,
};
/** 그 뒤의 언덕 */
const ROW_HILL: HillSize = {
  ridgeTop: 78,
  scale: 1,
  turfHeight: 7,
  pathEnd: 0.79,
  flagX: 0.905,
  flagScale: 1.08,
  poleOffset: 4,
  pillOverhang: 3,
  cropCount: 17,
};
export const getHillSize = (index: number) =>
  index === 0 ? HERO_HILL : ROW_HILL;

type Ridge = (u: number) => number;

/** 이웃한 언덕끼리 모양이 다르게 번갈아 쓴다. 기준선(0)보다 아래로는 내려가지 않는다 */
const RIDGES: Ridge[] = [
  (u) => -(7 * Math.sin(u * 2.7 + 0.3) + 9 * u * u),
  (u) => -(9 * Math.sin(u * 3.3 + 0.4) + 7 * u),
];
const getRidge = (index: number) => RIDGES[index % RIDGES.length];

export const getSkyColor = (part: "top" | "bottom", date: SceneDate) =>
  rampColor(SKY_RAMPS[date.isDark ? "dark" : "light"][part], date.yearRatio);

/** 계절의 들판에 month(0-indexed)의 작물 색을 조금 섞은 언덕 색 */
export function getHillColors(
  { yearRatio, isDark }: SceneDate,
  month: number,
  index: number,
): HillColors {
  const field = mixColor(
    rampColor(GRASS_RAMP, yearRatio),
    rampColor(HILL_RAMPS.field, yearRatio),
    0.55,
  );
  // 가을 작물의 진한 주황이 푸른 들판과 섞이면 탁해지므로 먼저 밝게 한다
  const crop = mixColor(CROP_COLORS[month], "#fff3d0", 0.35);
  const planted = mixColor(field, crop, 0.28);
  const day =
    index % 2
      ? mixColor(planted, rampColor(HILL_RAMPS.accent, yearRatio), 0.12)
      : planted;
  if (isDark) {
    const night = mixColor(day, "#141c50", 0.62);
    return { top: night, bottom: mixColor(night, "#090d2c", 0.3) };
  }
  return {
    top: day,
    bottom: mixColor(day, rampColor(HILL_RAMPS.shade, yearRatio), 0.09),
  };
}

function getHillTurf({ yearRatio, isDark }: SceneDate) {
  const turf = getTurf(yearRatio, isDark);
  if (isDark) return turf;
  return {
    ...turf,
    top: mixColor(turf.top, rampColor(HILL_RAMPS.turf, yearRatio), 0.3),
  };
}

const landBrush = (b: Shapes, isDark: boolean) =>
  b.tinted(isDark ? NIGHT_LAND : undefined);

function getRidgePoints(ridge: Ridge, width: number): Point[] {
  return Array.from({ length: RIDGE_SEGMENTS + 1 }, (_, i) => {
    const u = i / RIDGE_SEGMENTS;
    return [u * width, ridge(u)];
  });
}

type SlopeOptions = {
  width: number;
  bottom: number;
  color: string;
  turfHeight: number;
  date: SceneDate;
};

/** 언덕의 몸통. furrowColor를 주면 밭고랑을 한 줄 긋는다. 더 아래는 글자 자리다 */
function drawSlope(
  b: Shapes,
  ridge: Ridge,
  { width, bottom, color, turfHeight, date }: SlopeOptions,
  furrowColor?: string,
) {
  const points = getRidgePoints(ridge, width);
  const { top, edge } = getHillTurf(date);
  b.poly([...points, [width, bottom], [0, bottom]], color);
  if (furrowColor) {
    b.line(
      points.map(([x, y]): Point => [x, y + 19.4]),
      mixColor(color, furrowColor, 0.5),
      1.3,
    );
  }
  const hem = points
    .map(([x, y], i): Point => [
      x,
      y + turfHeight + 3.2 * Math.abs(Math.sin(i * 0.82)),
    ])
    .reverse();
  b.poly([...points, ...hem], top);
  b.line(points, edge, 1.3);
}

/** 하늘의 바탕과 별. 별은 starTop보다 아래에만 그린다 */
function drawSky(
  b: Brush,
  width: number,
  ridgeTop: number,
  date: SceneDate,
  starTop = 0,
) {
  fillGradient(
    b,
    Skia.XYWHRect(0, 0, width, ridgeTop),
    getSkyColor("top", date),
    getSkyColor("bottom", date),
    SKY_LENGTH,
  );

  if (date.isDark) drawStars(b, width, starTop);
}

export function drawStars(b: Shapes, width: number, starTop = 0) {
  for (let i = 0; i < 34; i++) {
    const y = seededRandom(i, 51) * 110;
    if (y < starTop) continue;
    b.circle(
      seededRandom(i, 50) * width,
      y,
      0.5 + seededRandom(i, 52) * 1.1,
      `rgba(255,255,255,${0.3 + seededRandom(i, 53) * 0.55})`,
    );
  }
}

/** 하늘 끝에 흐리게 보이는 먼 산과 그 앞의 언덕 */
function getFarColors(date: SceneDate) {
  const { yearRatio, isDark } = date;
  const far = mixColor(
    getSkyColor("bottom", date),
    isDark ? "#1a2350" : "#7fa3c4",
    0.42,
  );
  const near = mixColor(
    far,
    isDark ? "#1c2c5c" : rampColor(HILL_RAMPS.farHill, yearRatio),
    0.4,
  );
  return { far, near };
}

export function drawSunOrMoon(b: Shapes, x: number, y: number, isDark: boolean) {
  drawAt(b, x, y, 0.62, () => (isDark ? drawMoon(b, 0, 0) : drawSun(b, 0, 0)));
}

/** 목표를 쓰는 창의 하늘. 위쪽에 제목과 남은 날이 놓이므로 구름과 산, 높은 별을 뺀다 */
function drawFormSky(
  b: Brush,
  width: number,
  ridgeTop: number,
  date: SceneDate,
  hasSunOrMoon: boolean,
) {
  drawSky(b, width, ridgeTop, date, 62);
  b.poly(
    [
      ...Array.from({ length: 37 }, (_, i): Point => [
        (i / 36) * width,
        98 - 9 * Math.sin(i * 0.2 + 0.6),
      ]),
      [width, ridgeTop],
      [0, ridgeTop],
    ],
    getFarColors(date).near,
  );
  if (hasSunOrMoon) drawSunOrMoon(b, width * 0.42, 46, date.isDark);
}

/** 가장 앞의 언덕 뒤로 보이는 하늘과 먼 산. ridgeTop은 능선 기준선의 y좌표다 */
function drawHeroSky(
  b: Brush,
  width: number,
  ridgeTop: number,
  date: SceneDate,
  pillX = Infinity,
) {
  const { yearRatio, isDark } = date;
  drawSky(b, width, ridgeTop, date);
  drawMountains(b, width, ridgeTop, date);
  drawHeroSunOrMoon(b, width, 40, isDark, pillX);
  const cloudColor = isDark
    ? "rgba(150,170,235,0.2)"
    : "rgba(255,255,255,0.72)";
  drawCloud(b, { x: width * 0.06, y: 26, scale: 0.62 }, cloudColor);
  drawCloud(b, { x: width * 0.695, y: 20, scale: 0.5 }, cloudColor);

  b.canvas.save();
  b.canvas.clipRect(
    Skia.XYWHRect(0, 0, width, ridgeTop),
    ClipOp.Intersect,
    true,
  );
  // 제목줄 아래의 흐려지는 곳은 비운다
  drawParticles(b, { left: 0, top: 12, width }, yearRatio, 0, isDark);
  b.canvas.restore();
}

/** 가장 앞의 언덕 뒤로 보이는 먼 산과 언덕. 가장 높은 봉우리가 y 38이다 */
export function drawMountains(
  b: Shapes,
  width: number,
  ridgeTop: number,
  date: SceneDate,
) {
  const { yearRatio, isDark } = date;
  const { far, near } = getFarColors(date);
  const stretch = width / FRAME_WIDTH;
  const mountains: Point[] = [
    [0, 90],
    [42, 54],
    [86, 88],
    [132, 38],
    [182, 86],
    [222, 60],
    [268, 90],
    [316, 46],
    [360, 80],
  ];
  b.poly(
    [
      ...mountains.map(([x, y]): Point => [x * stretch, y]),
      [width, ridgeTop],
      [0, ridgeTop],
    ],
    far,
  );
  if (getSeasonName(yearRatio) === "winter") {
    [mountains[1], mountains[3], mountains[7]].forEach(([peak, y]) => {
      const x = peak * stretch;
      b.poly(
        [
          [x, y],
          [x + 13, y + 13],
          [x + 4, y + 10],
          [x - 3, y + 15],
          [x - 12, y + 12],
        ],
        isDark ? "#a9b7dd" : "#ffffff",
      );
    });
  }
  b.poly(
    [
      ...Array.from({ length: 37 }, (_, i): Point => [
        (i / 36) * width,
        100 - 10 * Math.sin(i * 0.33 + 1.2),
      ]),
      [width, ridgeTop],
      [0, ridgeTop],
    ],
    near,
  );
}

/** 해와 달은 가운데에 뜨고, 말풍선(pillX)에 가려질 때만 왼쪽 골짜기 위로 비킨다 */
export function drawHeroSunOrMoon(
  b: Shapes,
  width: number,
  y: number,
  isDark: boolean,
  pillX = Infinity,
) {
  const centerX = width * 0.49;
  const isCovered = Math.abs(pillX - centerX) < SUN_CLEARANCE;
  drawSunOrMoon(b, isCovered ? width * 0.23 : centerX, y, isDark);
}

type HillOptions = {
  width: number;
  index: number;
  status: GoalStatus;
  /** 지난 기간의 비율(0~1) */
  ratio: number;
};

/** 여행자, 깃발, 말풍선의 자리. y는 능선의 기준선에서 잰다 */
export function getHillLayout({ width, index, status, ratio }: HillOptions) {
  const size = getHillSize(index);
  const { scale, pathEnd } = size;
  const ridge = getRidge(index);
  const flagX = width * size.flagX;
  const poleX = flagX - size.poleOffset;
  const besideFlag = (poleX - 15 * scale) / width;
  const u = {
    waiting: WAITING_X,
    walking: PATH_START + (pathEnd - PATH_START) * ratio,
    today: besideFlag,
    arrived: besideFlag,
  }[status];
  const travelerX = u * width;
  const travelerY = ridge(u) + 2;

  const pillWidth =
    status === "waiting" ? PILL_SIZE.waitingWidth : PILL_SIZE.width;
  const pillTip = travelerY - PILL_GAP * scale;
  const pillCenter = Math.min(
    Math.max(travelerX, pillWidth / 2 + PILL_MARGIN),
    poleX - pillWidth / 2 + size.pillOverhang,
  );
  return {
    ridge,
    flagX,
    travelerX,
    travelerY,
    pillTip,
    pill: {
      left: pillCenter - pillWidth / 2,
      top: pillTip - PILL_TAIL - PILL_SIZE.height,
      width: pillWidth,
      height: PILL_SIZE.height,
    },
  };
}

/** 언덕 하나의 능선과 그 위의 길. 능선 위쪽은 비워 두어 앞 언덕이 비친다 */
export function createHillPicture({
  month,
  color,
  date,
  form,
  ...options
}: HillOptions & {
  /** 작물을 정하는 목표일의 달(0-indexed). 날짜가 깨진 목표는 NaN이고 작물이 없다 */
  month: number;
  color: HillColors;
  date: SceneDate;
  /** 목표를 쓰는 창의 큰 언덕. 말풍선이 없고, 목표일을 고르기 전에는 깃발이 점선이다 */
  form?: { hasTarget: boolean; hasSunOrMoon: boolean };
}): SkPicture {
  const { width, index, status } = options;
  const { ridgeTop } = getHillSize(index);

  return record((b) => {
    if (form) drawFormSky(b, width, ridgeTop, date, form.hasSunOrMoon);
    else if (index === 0) {
      const { pill } = getHillLayout(options);
      const pillX = status === "arrived" ? undefined : pill.left + pill.width / 2;
      drawHeroSky(b, width, ridgeTop, date, pillX);
    }
    b.canvas.translate(0, ridgeTop);
    drawHill(b, {
      ...options,
      month,
      color,
      date,
      hasPill: !form,
      drawFlag:
        form && !form.hasTarget
          ? () => drawPlannedFlag(b, date.isDark)
          : undefined,
    });
  });
}

/** 언덕의 몸통과 그 위의 길, 여행자, 깃발. 능선의 기준선이 y 0이다. 목록, 창, 위젯이 함께 쓴다 */
export function drawHill(
  b: Shapes,
  {
    month,
    color,
    date,
    hasPill,
    drawFlag = () => drawGoalFlag(b, date.isDark),
    ...options
  }: HillOptions & {
    /** 날짜가 깨진 목표는 NaN이고 작물도 여행자도 없다 */
    month: number;
    color: HillColors;
    date: SceneDate;
    /** 말풍선의 꼬리를 그릴지. 몸통은 글자와 함께 따로 놓는다 */
    hasPill: boolean;
    drawFlag?: () => void;
  },
) {
  const { width, index, status, ratio } = options;
  const { yearRatio, isDark } = date;
  const { scale, turfHeight, pathEnd, flagScale, cropCount } =
    getHillSize(index);
  const { litter } = getSeasonDecor(yearRatio);
  const layout = getHillLayout(options);
  const { ridge } = layout;
  const isAtFlag = status === "today" || status === "arrived";
  const land = landBrush(b, isDark);

  // 소품은 아직 비어 있는 길 뒤에만 둔다
  if (!isAtFlag && ratio < 0.62) {
    const u = ratio < 0.3 ? 0.5 : 0.66;
    const kind = (index + (ratio < 0.3 ? 1 : 0)) % 3;
    drawAt(land, u * width, ridge(u) + 3, scale, () => {
      if (kind === 0) drawTreePair(land, yearRatio);
      else if (kind === 1) drawFence(land, isDark);
      else drawSeasonProp(land, getSeasonName(yearRatio));
    });
  }

  drawSlope(
    b,
    ridge,
    {
      width,
      bottom: RIDGE_DEPTH,
      color: color.top,
      turfHeight,
      date,
    },
    color.bottom,
  );
  if (litter.length > 0) {
    LITTER_SPOTS.forEach((u, i) =>
      land.oval(
        u * width,
        ridge(u) + 4 + (i % 3) * 2.4,
        3,
        1.5,
        litter[(i + index) % litter.length],
        i % 2 ? 0.4 : -0.4,
      ),
    );
  }

  const { travelerX: x, travelerY: y, pillTip } = layout;
  // 날짜가 깨진 목표에는 여행자가 없다
  const hasTraveler = !Number.isNaN(month);
  // 작물 위에 그리면 뒤의 작물이 바랜 것처럼 보인다
  if (hasTraveler) drawTravelerGlow(b, x, y, scale);

  // 지나온 길에는 작물, 남은 길에는 씨앗. 넓은 화면에서도 간격을 지킨다
  const crops = status === "arrived" ? ARRIVED_CROP_COUNT : cropCount;
  const count = Math.round((crops * width) / FRAME_WIDTH);
  for (let i = 0; i < count; i++) {
    const u = PATH_START + ((pathEnd - PATH_START) * (i + 0.35)) / count;
    const cropX = u * width;
    const cropY = ridge(u) + 2;
    const gap = ((cropX - x) * 100) / FRAME_WIDTH;
    if (isAtFlag || (status === "walking" && gap < -3.5 * scale)) {
      const size = scale * (0.88 + seededRandom(i, index) * 0.3);
      drawAt(land, cropX, cropY + (i % 2) * 2, size, () =>
        MONTH_PLANTS[month]?.(land, i),
      );
    } else if (gap > 3 * scale) {
      const size = Math.sqrt(scale);
      b.oval(
        cropX,
        cropY + 3.4,
        3 * size,
        1.5 * size,
        isDark ? NIGHT_SEED_COLOR : SEED_COLOR,
      );
    }
  }
  if (status === "waiting") {
    drawAt(land, TENT_X * width, ridge(TENT_X) + 3, scale * 1.05, () =>
      drawTent(land, isDark),
    );
  }

  if (status === "today") {
    drawCelebration(b, layout.flagX, pathEnd * width, scale);
  }
  drawAt(
    b,
    layout.flagX + 4 * scale,
    ridge(FLAG_RIDGE_X) + 3,
    flagScale,
    drawFlag,
  );

  if (hasTraveler) {
    drawTravelerAt(b, x, y, scale, date, status === "walking");
  }
  if (!hasPill || status === "arrived") return;
  b.poly(
    [
      [x - PILL_TAIL, pillTip - PILL_TAIL - 1],
      [x + PILL_TAIL, pillTip - PILL_TAIL - 1],
      [x, pillTip],
    ],
    "#ffffff",
  );
}

/** 깃발을 세울 자리. drawGoalFlag와 같은 모양의 점선이다 */
function drawPlannedFlag(b: Brush, isDark: boolean) {
  const path = Skia.PathBuilder.Make()
    .moveTo(-7, 1)
    .lineTo(-7, -30)
    .lineTo(17, -22)
    .lineTo(-6, -13)
    .detach();
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setStyle(PaintStyle.Stroke);
  paint.setStrokeWidth(1.7);
  paint.setStrokeCap(StrokeCap.Round);
  paint.setStrokeJoin(StrokeJoin.Round);
  paint.setPathEffect(Skia.PathEffect.MakeDash([3, 2.6]));
  paint.setColor(Skia.Color(isDark ? "#cdd8ff" : SEED_COLOR));
  b.canvas.drawPath(path, paint);
}

export const TRAVELER_BADGE_SIZE = { width: 20, height: 27 };

/** 달력의 시작일 칸에 세우는 작은 여행자 */
export const createTravelerPicture = ({ yearRatio }: SceneDate): SkPicture =>
  record((b) =>
    drawAt(b, 11, TRAVELER_BADGE_SIZE.height - 1, 0.8, () =>
      drawTraveler(b, getSeasonName(yearRatio), false),
    ),
  );

/** 여행자가 어디 있는지 눈에 띄게 하는 둘레의 붉은 빛 */
function drawTravelerGlow(b: Shapes, x: number, y: number, scale: number) {
  b.glow(
    x,
    y - 9 * scale,
    34 * scale,
    "rgba(255,96,124,0.4)",
    "rgba(255,96,124,0)",
  );
}

function drawTravelerAt(
  b: Shapes,
  x: number,
  y: number,
  scale: number,
  { yearRatio, isDark }: SceneDate,
  isWalking: boolean,
) {
  b.oval(x, y + 0.8, 6 * scale, 1.8 * scale, "rgba(20,30,50,0.22)");
  const figure = b.tinted(isDark ? NIGHT_TRAVELER : undefined);
  drawAt(figure, x, y, scale * 1.08, () =>
    drawTraveler(figure, getSeasonName(yearRatio), isWalking),
  );
}

/** 목표일에 깃발 둘레에서 빛나는 빛과 색종이 */
function drawCelebration(
  b: Shapes,
  flagX: number,
  pathEnd: number,
  scale: number,
) {
  b.glow(
    flagX,
    -32,
    44 * scale,
    "rgba(255,214,110,0.6)",
    "rgba(255,214,110,0)",
  );
  for (let i = 0; i < 26; i++) {
    const angle = seededRandom(i, 3) * Math.PI * 2;
    const radius = (18 + seededRandom(i, 4) * 31) * scale;
    const x = flagX - 6 + Math.cos(angle) * radius;
    const y = -38 + Math.sin(angle) * radius * 0.62;
    // 깃발 아래의 언덕과 말풍선 자리에는 뿌리지 않는다
    if (y > -20 || x < pathEnd + 34) continue;
    b.oval(x, y, 2.6, 1.5, CONFETTI_COLORS[i % 5], angle);
  }
}

/** 진행 중인 목표가 없을 때의 빈 길 */
export function createEmptyHillPicture(
  width: number,
  color: HillColors,
  date: SceneDate,
): SkPicture {
  const ridge = getRidge(0);
  return record((b) => {
    drawHeroSky(b, width, EMPTY_RIDGE_TOP, date);
    b.canvas.translate(0, EMPTY_RIDGE_TOP);
    drawSlope(b, ridge, {
      width,
      bottom: RIDGE_DEPTH,
      color: color.top,
      turfHeight: HERO_HILL.turfHeight,
      date,
    });
    for (let i = 2; i < HERO_HILL.cropCount; i++) {
      const u =
        PATH_START +
        ((EMPTY_PATH_END - PATH_START) * (i + 0.35)) / HERO_HILL.cropCount;
      b.oval(
        u * width,
        ridge(u) + 5.4,
        3.6,
        1.8,
        date.isDark ? NIGHT_SEED_COLOR : SEED_COLOR,
      );
    }
    drawAt(
      b,
      width * HERO_HILL.flagX + 6,
      ridge(FLAG_RIDGE_X) + 3,
      HERO_HILL.flagScale,
      () => drawGoalFlag(b, date.isDark),
    );
    const x = width * 0.12;
    const y = ridge(0.12) + 2;
    drawTravelerGlow(b, x, y, HERO_HILL.scale);
    drawTravelerAt(b, x, y, HERO_HILL.scale, date, false);
  });
}

/** 마지막 언덕 다음에 이어지는 들판의 능선 */
export function createMeadowPicture(
  width: number,
  color: string,
  date: SceneDate,
): SkPicture {
  const ridge = getRidge(1);
  return record((b) => {
    const land = landBrush(b, date.isDark);
    b.canvas.translate(0, MEADOW_RIDGE_TOP);
    const trees: [number, number][] = [
      [0.1, 1.15],
      [0.17, 0.85],
      [0.74, 0.95],
      [0.82, 1.25],
      [0.9, 0.9],
    ];
    trees.forEach(([u, scale]) =>
      drawAt(land, u * width, ridge(u) + 3, scale, () =>
        drawSeasonTree(land, date.yearRatio),
      ),
    );
    drawSlope(b, ridge, {
      width,
      bottom: RIDGE_DEPTH,
      color,
      turfHeight: ROW_HILL.turfHeight,
      date,
    });
  });
}

/** 남는 들판을 채우는 나무, 작물, 소품. 아래에서 위로 갈수록 멀어져 작아진다. 바탕은 비어 있다 */
export function createSceneryPicture(
  { width, height }: { width: number; height: number },
  month: number,
  { yearRatio, isDark }: SceneDate,
): SkPicture {
  return record((b) => {
    const land = landBrush(b, isDark);
    b.canvas.translate(0, height);
    const tree = (x: number, y: number, scale: number) => {
      b.oval(
        x,
        y + 1,
        11 * scale,
        3 * scale,
        isDark ? "rgba(8,12,40,0.25)" : "rgba(30,80,60,0.13)",
      );
      drawAt(land, x, y, scale, () => drawSeasonTree(land, yearRatio));
    };
    const patch = (x: number, y: number, scale: number) =>
      SCENERY_PATCH.forEach(([dx, dy], i) =>
        drawAt(land, x + dx * scale, y + dy * scale, scale, () =>
          MONTH_PLANTS[month](land, i),
        ),
      );
    const fence = (x: number, y: number, scale: number) =>
      drawAt(land, x, y, scale, () => drawFence(land, isDark));
    const prop = (x: number, y: number, scale: number) =>
      drawAt(land, x, y, scale, () =>
        drawSeasonProp(land, getSeasonName(yearRatio)),
      );

    const rows = Math.floor(height / SCENERY_ROW_HEIGHT);
    const gap = height / rows;
    // 먼 줄부터 그려야 가까운 것이 앞에 온다
    for (let row = rows - 1; row >= 0; row--) {
      const y = -row * gap;
      const s = Math.max(1 - row * 0.13, 0.6);
      if (row % 3 === 0) {
        tree(width - 38 * s, y - 66 * s, 1.25 * s);
        tree(34 * s, y - 54 * s, 1.5 * s);
        tree(width - 64 * s, y - 46 * s, 1.7 * s);
        fence(width * 0.42, y - 44 * s, 1.3 * s);
        tree(66 * s, y - 40 * s, 1.15 * s);
        tree(width - 22 * s, y - 34 * s, 1.35 * s);
        prop(width * 0.3, y - 24 * s, 1.2 * s);
      } else if (row % 3 === 1) {
        tree(width * 0.13, y - 34 * s, 1.35 * s);
        patch(width * 0.68, y - 30 * s, 1.15 * s);
      } else {
        patch(width * 0.2, y - 34 * s, 1.15 * s);
        fence(width * 0.55, y - 46 * s, 1.3 * s);
        tree(width * 0.84, y - 40 * s, 1.5 * s);
        tree(width * 0.92, y - 28 * s, 1.15 * s);
      }
    }
  });
}

/** 도착한 목표의 깃발. 양옆에 목표일이 있던 달의 작물이 자란다 */
export function createBadgePicture(month: number, date: SceneDate): SkPicture {
  const { top, edge } = getHillTurf(date);
  const { width, height } = BADGE_SIZE;
  const x = width / 2;
  const y = height - 12;
  return record((b) => {
    const land = landBrush(b, date.isDark);
    b.oval(x, y, 22, 4.6, edge);
    b.oval(x, y - 1, 22, 4.4, top);
    [-14, 14].forEach((offset, i) =>
      // 저장된 날짜가 깨진 목표는 달이 NaN이다. 목록에서 지울 수 있게 깃발만 그린다
      drawAt(land, x + offset, y, 0.72, () => MONTH_PLANTS[month]?.(land, i)),
    );
    drawAt(b, x + 3, y - 1, 0.82, () => drawGoalFlag(b, date.isDark));
  });
}
