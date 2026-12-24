import { ClipOp, Skia, type SkPicture } from "@shopify/react-native-skia";
import {
  FLAG_COLOR,
  PEBBLE_COLOR,
  GRASS_RAMP,
  GRASS_SHADE_COLOR,
  SNOW_TIMES,
  SOIL_COLOR,
  mixColor,
  rampColor,
} from "../../../constants/gardenPalette";
import { drawHouse, drawHouseWindow } from "./backdrop";
import {
  createBrush,
  drawAt,
  record,
  type Brush,
  type Point,
  type Shapes,
} from "./brush";
import { NIGHT_TINT, tintNight } from "./island";
import { MONTH_PLANTS, SEASON_END } from "./plants";
import { clamp } from "./random";

/** 시스템 영역 위로 보이는 땅의 높이 */
export const GROUND_HEIGHT = 52;
/** 땅 위에 서는 집과 깃발의 높이 */
export const LANDMARK_HEIGHT = 28;
/** 밤에 켜지는 불빛까지 들어가는 땅 위의 높이 */
export const GROUND_HEADROOM = 44;

export const HILL_HEIGHT = 4;
const HILL_SEGMENTS = 48;
const TURF_HEIGHT = 8;
const SCALLOP_WIDTH = 27;
const UNSELECTED_SIZE = 0.8;

// 밤의 눈은 달빛을 받은 청회색이라 흰색을 어둡게 하는 것만으로는 너무 밝다
const NIGHT_SNOW = { top: "#8291b4", side: "#6a79a0", edge: "#97a5c5" };
const SNOW_EDGE = "#7fb0c8";

// [가로 위치 비율, 땅 윗면에서의 깊이]. 이름이 놓이는 1/4과 3/4 자리는 비워 둔다
const PEBBLES: Point[] = [
  [0.05, 30],
  [0.13, 42],
  [0.4, 27],
  [0.47, 40],
  [0.56, 31],
  [0.64, 43],
  [0.9, 29],
  [0.96, 41],
  [0.27, 62],
  [0.71, 61],
  [0.08, 63],
];

export type SeasonName = "spring" | "summer" | "autumn" | "winter";

type Season = {
  name: SeasonName;
  /** 이 진행률까지 이어지는 계절 */
  until: number;
  /** 장식으로 심는 작물의 달(0-indexed) */
  plant: number;
  plantScale: number;
  /** 바닥에 떨어진 꽃잎이나 낙엽 */
  litter: string[];
  /** 테마 창의 땅 위에 세우는 장식. right는 오른쪽 끝에서의 거리 */
  sheetPlants: { month: number; seed: number; right: number; size: number }[];
};

const WINTER = {
  name: "winter" as const,
  plant: 0,
  plantScale: 0.5,
  litter: [],
  sheetPlants: [{ month: 1, seed: 0, right: 74, size: 1.55 }],
};
const SEASONS: Season[] = [
  { until: SEASON_END.winter, ...WINTER },
  {
    name: "spring",
    until: SEASON_END.spring,
    plant: 3,
    plantScale: 0.75,
    litter: ["#ff9fc0", "#ffd0df"],
    sheetPlants: [
      { month: 3, seed: 0, right: 84, size: 1.5 },
      { month: 3, seed: 2, right: 62, size: 1.2 },
    ],
  },
  {
    name: "summer",
    until: SEASON_END.summer,
    plant: 4,
    plantScale: 0.72,
    litter: [],
    sheetPlants: [
      { month: 7, seed: 0, right: 84, size: 1.3 },
      { month: 7, seed: 0, right: 62, size: 1 },
    ],
  },
  {
    name: "autumn",
    until: SEASON_END.autumn,
    plant: 9,
    plantScale: 0.72,
    litter: ["#db6636", "#c8452e", "#ef9833"],
    sheetPlants: [
      { month: 9, seed: 0, right: 84, size: 1.5 },
      { month: 9, seed: 0, right: 60, size: 1.1 },
    ],
  },
  { until: 1, ...WINTER },
];

const PLANT_SPOTS = [0.045, 0.09, 0.47, 0.95];
const LITTER_SPOTS = [0.13, 0.39, 0.55, 0.61, 0.9];

/** 땅 윗면의 y좌표. 집과 깃발이 서는 1/4과 3/4 자리가 가장 높다 */
export const hillY = (u: number) => HILL_HEIGHT * Math.cos(2 * Math.PI * u) ** 2;

export const createHill = (width: number): Point[] =>
  Array.from({ length: HILL_SEGMENTS + 1 }, (_, i) => {
    const u = i / HILL_SEGMENTS;
    return [u * width, hillY(u)];
  });

export const getSeason = (progress: number): Season =>
  SEASONS.find(({ until }) => progress <= until) ?? SEASONS[SEASONS.length - 1];

type TurfColors = { top: string; side: string; edge: string };

/** 날짜와 테마에 맞는 잔디나 눈의 색 */
export function getTurf(progress: number, isDark: boolean): TurfColors {
  const snowAmount = clamp(
    Math.max(
      1 - progress / SNOW_TIMES.melted,
      (progress - SNOW_TIMES.start) / (SNOW_TIMES.full - SNOW_TIMES.start),
    ),
  );
  const grass = rampColor(GRASS_RAMP, progress);
  const grassTurf = {
    top: grass,
    side: mixColor(grass, GRASS_SHADE_COLOR, 0.25),
    edge: mixColor(grass, GRASS_SHADE_COLOR, 0.45),
  };
  const snowTurf = isDark ? NIGHT_SNOW : { ...grassTurf, edge: SNOW_EDGE };
  const turfColor = (part: keyof TurfColors) =>
    mixColor(
      tintNight(grassTurf[part], isDark),
      snowTurf[part],
      snowAmount,
    );
  return {
    top: turfColor("top"),
    side: turfColor("side"),
    edge: turfColor("edge"),
  };
}

/** 언덕 윗면부터 물결 모양 아랫단까지의 한 겹 */
function drawTurfLayer(
  b: Brush,
  hill: Point[],
  width: number,
  bottom: number,
  color: string,
) {
  b.poly([...hill, [width, bottom], [0, bottom]], color);
  const count = Math.round(width / SCALLOP_WIDTH);
  const radius = width / count / 2;
  // 물결의 둥근 위쪽이 언덕의 낮은 곳 위로 튀어나오지 않게 한다
  b.canvas.save();
  b.canvas.clipRect(
    Skia.XYWHRect(0, HILL_HEIGHT, width, GROUND_HEIGHT),
    ClipOp.Intersect,
    true,
  );
  for (let i = 0; i < count; i++) {
    b.oval(radius * (2 * i + 1), bottom, radius, 6, color);
  }
  b.canvas.restore();
}

/** 잔디나 눈으로 덮인 땅 윗면 */
export function drawTurf(
  b: Brush,
  hill: Point[],
  width: number,
  { top, side, edge }: TurfColors,
) {
  drawTurfLayer(b, hill, width, TURF_HEIGHT + 3, side);
  drawTurfLayer(b, hill, width, TURF_HEIGHT, top);
  b.line(hill, edge, 1.5);
}

export function drawLitter(b: Brush, width: number, litter: string[]) {
  LITTER_SPOTS.forEach((u, i) => {
    if (litter.length === 0) return;
    const color = litter[i % litter.length];
    b.oval(u * width, hillY(u) + 1.5, 3.6, 1.7, color, i % 2 ? 0.3 : -0.3);
  });
}

// 어두운 색은 밤하늘에 묻히므로 밤에는 더 밝게 그린다
const GOAL_FLAG_COLORS = {
  light: { pole: "#8a5528", top: "#ff4668", bottom: FLAG_COLOR },
  dark: { pole: "#e8b57a", top: "#ff8a9f", bottom: "#e8637f" },
};

export function drawGoalFlag(b: Shapes, isDark: boolean) {
  const { pole, top, bottom } = GOAL_FLAG_COLORS[isDark ? "dark" : "light"];
  b.line(
    [
      [-7, 1],
      [-7, -29],
    ],
    pole,
    3.2,
  );
  b.poly(
    [
      [-6, -30],
      [17, -22],
      [-6, -13],
    ],
    top,
  );
  b.poly(
    [
      [-6, -21.5],
      [17, -22],
      [-6, -13],
    ],
    bottom,
  );
}

type GroundOptions = {
  width: number;
  bottomInset: number;
  /** 집, 깃발, 장식의 크기 비율 */
  landmarkScale: number;
  /** 한 해의 진행률(0~1) */
  progress: number;
  isDark: boolean;
  /** 0은 집, 1은 깃발 */
  selected: number;
};

/** 탭 바가 되는 화면 맨 아래의 땅. 그림의 위쪽 GROUND_HEADROOM만큼은 비어 있다 */
export function createGroundPicture({
  width,
  bottomInset,
  landmarkScale,
  progress,
  isDark,
  selected,
}: GroundOptions): SkPicture {
  const { plant, plantScale, litter } = getSeason(progress);
  const hill = createHill(width);
  const soilBottom = GROUND_HEIGHT + bottomInset;

  return record((b) => {
    // 밤에는 불빛, 창문, 깃발만 빼고 섬과 같은 정도로 어둡게 한다
    const land = createBrush(b.canvas, isDark ? NIGHT_TINT : undefined);
    b.canvas.translate(0, GROUND_HEADROOM);

    if (isDark) {
      drawAt(b, width * (selected ? 0.75 : 0.25), -10, landmarkScale, () => {
        b.canvas.scale(1.5, 1);
        b.glow(0, 0, 32, "rgba(255,214,120,0.5)", "rgba(255,214,120,0)");
      });
    }

    land.poly(
      [
        ...hill.map(([x, y]): Point => [x, y + HILL_HEIGHT]),
        [width, soilBottom],
        [0, soilBottom],
      ],
      SOIL_COLOR,
    );
    PEBBLES.filter(([, y]) => y < soilBottom).forEach(([u, y], i) =>
      land.oval(u * width, y, 3 + (i % 3), 2.2, PEBBLE_COLOR),
    );

    drawTurf(b, hill, width, getTurf(progress, isDark));
    drawLitter(land, width, litter);
    PLANT_SPOTS.forEach((u, i) => {
      const scale = plantScale * landmarkScale * (i % 2 ? 0.8 : 1);
      drawAt(land, u * width, hillY(u) + 1.5, scale, () =>
        MONTH_PLANTS[plant](land, i),
      );
    });

    const size = (index: number) =>
      landmarkScale * (selected === index ? 1 : UNSELECTED_SIZE);
    // 집은 지붕 끝이 35, 깃발은 30 높이로 그려져 있어 LANDMARK_HEIGHT에 맞춘다
    drawAt(b, width * 0.25, 1, size(0) * (LANDMARK_HEIGHT / 35), () => {
      drawHouse(land, 0, 0);
      drawHouseWindow(b, 0, 0, isDark && selected === 0);
    });
    drawAt(b, width * 0.75, 1, size(1) * (LANDMARK_HEIGHT / 30), () =>
      drawGoalFlag(b, isDark),
    );
  });
}
