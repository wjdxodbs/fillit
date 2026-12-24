import { Skia, TileMode } from "@shopify/react-native-skia";
import {
  GRASS_RAMP,
  GRASS_SHADE_COLOR,
  NIGHT_COLOR,
  SKY_RAMPS,
  mixColor,
  rampColor,
} from "../../../constants/gardenPalette";
import {
  bake,
  createBrush,
  drawAt,
  drawLayer,
  type Brush,
  type PixelGrid,
  type Point,
  type Shapes,
} from "./brush";
import { FRAME_WIDTH } from "./island";
import { SEASON_END, drawSeasonTree } from "./plants";
import { seededRandom } from "./random";

/** 시안 좌표로 나타낸 화면 영역. 섬은 (0, 0)~(360, 760) 안에 그려진다 */
export type Viewport = {
  left: number;
  top: number;
  width: number;
  height: number;
};

/** 기준 반지름은 27이다 */
export function drawSun(b: Shapes, x: number, y: number, hasHalo = true) {
  if (hasHalo) {
    b.circle(x, y, 56, "rgba(255,255,255,0.28)");
    b.circle(x, y, 40, "rgba(255,250,220,0.5)");
  }
  b.circle(x, y, 27, "#ffe27a");
}

/** 기준 반지름은 25다 */
export function drawMoon(
  b: Shapes,
  x: number,
  y: number,
  scale = 1,
  hasHalo = true,
) {
  if (hasHalo) b.circle(x, y, 44 * scale, "rgba(255,244,205,0.1)");
  b.circle(x, y, 25 * scale, "#fff2c8");
  b.circle(x - 7 * scale, y - 5 * scale, 4.5 * scale, "#ecd9a2");
  b.circle(x + 8 * scale, y + 6 * scale, 3 * scale, "#ecd9a2");
  b.circle(x + 6 * scale, y - 10 * scale, 2 * scale, "#ecd9a2");
}

export function drawSky(
  b: Brush,
  { left, top, width, height }: Viewport,
  progress: number,
  isDark: boolean,
) {
  const ramps = SKY_RAMPS[isDark ? "dark" : "light"];
  const paint = Skia.Paint();
  paint.setDither(true);
  paint.setShader(
    Skia.Shader.MakeLinearGradient(
      { x: 0, y: top },
      { x: 0, y: top + height * 0.84 },
      [
        Skia.Color(rampColor(ramps.top, progress)),
        Skia.Color(rampColor(ramps.bottom, progress)),
      ],
      null,
      TileMode.Clamp,
    ),
  );
  b.canvas.drawRect(Skia.XYWHRect(left, top, width, height), paint);

  if (isDark) {
    for (let i = 0; i < 70; i++) {
      const x = seededRandom(i, 50);
      const y = seededRandom(i, 51);
      // 테마 버튼이 있는 맨 위와 글자가 있는 왼쪽 위에는 별을 그리지 않는다
      if (y <= 0.2 || (x <= 0.7 && y <= 0.6)) continue;
      b.circle(
        left + x * width,
        top + y * height * 0.57,
        0.5 + seededRandom(i, 52) * 1.1,
        `rgba(255,255,255,${0.35 + seededRandom(i, 53) * 0.6})`,
      );
    }
  }

  // 해와 달은 한 해 동안 왼쪽에서 오른쪽으로 하늘을 가로지른다
  const x = 38 + 284 * progress;
  const y = 352 - 42 * Math.sin(Math.PI * progress);
  if (isDark) {
    drawMoon(b, x, y);
  } else {
    drawSun(b, x, y);
  }
}

type Cloud = {
  x: number;
  y: number;
  scale: number;
  /** 1초에 움직이는 거리 */
  speed: number;
};

const CLOUDS: Cloud[] = [
  { x: -6, y: 392, scale: 0.8, speed: 3 },
  { x: 306, y: 404, scale: 0.85, speed: -3 },
  { x: 112, y: 611, scale: 1.1, speed: 1.8 },
  { x: 252, y: 626, scale: 1, speed: -1.5 },
];

export function drawCloud(
  b: Brush,
  { x, y, scale }: Omit<Cloud, "speed">,
  color: string,
) {
  // 반투명이라 한 경로로 합쳐야 겹친 자리가 진해지지 않는다
  const path = Skia.Path.Make();
  const puffs: [number, number, number][] = [
    [0, 0, 15],
    [17, -7, 19],
    [37, -1, 15],
    [52, 4, 9],
    [-13, 4, 9],
  ];
  puffs.forEach(([dx, dy, r]) =>
    path.addCircle(x + dx * scale, y + dy * scale, r * scale),
  );
  path.addRect(Skia.XYWHRect(x - 13 * scale, y, 65 * scale, 13 * scale));
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(color));
  b.canvas.drawPath(path, paint);
}

/** 구름을 구워 두고, 프레임마다 옆으로 흘려보내는 함수를 돌려준다. */
export function createClouds(isDark: boolean, grid: PixelGrid) {
  const color = isDark ? "rgba(150,170,235,0.2)" : "rgba(255,255,255,0.75)";
  const layers = CLOUDS.map((cloud) => ({
    speed: cloud.speed,
    layer: bake(
      (b) => drawCloud(b, cloud, color),
      Skia.XYWHRect(
        cloud.x - 24 * cloud.scale,
        cloud.y - 28 * cloud.scale,
        88 * cloud.scale,
        46 * cloud.scale,
      ),
      grid,
    ),
  }));
  return (b: Brush, seconds: number) =>
    layers.forEach(({ speed, layer }) => {
      b.canvas.save();
      b.canvas.translate(speed * seconds, 0);
      drawLayer(b, layer);
      b.canvas.restore();
    });
}

/** 열기구를 구워 두고, 프레임마다 위아래로 띄우는 함수를 돌려준다. */
export function createBalloon(
  progress: number,
  isDark: boolean,
  grid: PixelGrid,
) {
  // 해와 달이 없는 쪽에 띄운다. 7월과 10월 초의 오늘 이름표에도 가리지 않는 자리다
  const x = progress < 0.74 ? 324 : 36;
  const y = 289;
  const layer = bake(
    (b) => drawBalloon(b, x, y),
    Skia.XYWHRect(x - 18, y - 21, 36, 60),
    grid,
    isDark ? { color: NIGHT_COLOR, amount: 0.2 } : undefined,
  );
  return (b: Brush, seconds: number) => {
    b.canvas.save();
    b.canvas.translate(0, Math.sin(seconds) * 2);
    drawLayer(b, layer);
    b.canvas.restore();
  };
}

function drawBalloon(b: Brush, x: number, y: number) {
  b.oval(x, y, 17, 20, "#ff5a6e");
  b.oval(x, y, 11.5, 20, "#ffd23f");
  b.oval(x, y, 5, 20, "#ff5a6e");
  b.poly(
    [
      [x - 10, y + 15],
      [x + 10, y + 15],
      [x + 4, y + 24],
      [x - 4, y + 24],
    ],
    "#d93f55",
  );
  [-1, 1].forEach((side) =>
    b.line(
      [
        [x + 4 * side, y + 24],
        [x + 3 * side, y + 31],
      ],
      "#6b4022",
      1,
    ),
  );
  b.roundRect(x - 5, y + 30, 10, 8, 2, "#9a5f30");
}

function drawIsletGround(
  b: Brush,
  x: number,
  y: number,
  size: number,
  grass: string,
) {
  const rightRock: Point[] = [
    [x + size, y],
    [x + size * 0.6, y + size * 0.5],
    [x + size * 0.2, y + size * 0.95],
  ];
  b.poly(
    [
      [x - size, y],
      ...rightRock,
      [x - size * 0.15, y + size * 0.72],
      [x - size * 0.65, y + size * 0.42],
    ],
    "#8a5029",
  );
  b.poly([[x + size * 0.1, y], ...rightRock], "#633515");
  b.oval(x, y, size, size * 0.36, mixColor(grass, GRASS_SHADE_COLOR, 0.25));
  b.oval(x, y - 2, size, size * 0.34, grass);
}

export function drawHouse(b: Brush, x: number, y: number) {
  b.poly(
    [
      [x - 13, y - 19],
      [x + 3, y - 15],
      [x + 3, y + 2],
      [x - 13, y - 3],
    ],
    "#fff1d6",
  );
  b.poly(
    [
      [x + 3, y - 15],
      [x + 14, y - 20],
      [x + 14, y - 4],
      [x + 3, y + 2],
    ],
    "#e3c9a0",
  );
  b.poly(
    [
      [x - 16, y - 18],
      [x - 7, y - 32],
      [x + 9, y - 35],
      [x + 3, y - 13],
    ],
    "#ee5a4a",
  );
  b.poly(
    [
      [x + 9, y - 35],
      [x + 17, y - 19],
      [x + 3, y - 13],
    ],
    "#bf3b36",
  );
}

/** drawHouse로 그린 집의 창문. 밤에도 어두워지지 않게 따로 그린다 */
export function drawHouseWindow(b: Brush, x: number, y: number, isLit: boolean) {
  b.poly(
    [
      [x - 10, y - 14],
      [x - 3, y - 12.3],
      [x - 3, y - 5.5],
      [x - 10, y - 7.5],
    ],
    isLit ? "#ffd76a" : "#6fbfe6",
  );
}

/** 밤의 작은 섬은 창문의 불빛이 돋보이게 큰 섬보다 옅게 어둡게 한다 */
export const NIGHT_ISLET_TINT = { color: NIGHT_COLOR, amount: 0.28 };

/**
 * 집이 선 작은 섬. 테마 창의 창문에도 같은 그림이 들어간다. ground는 땅과 집을 그리는
 * 붓이고, 창문의 불빛은 어두워지지 않게 b로 그린다.
 */
export function drawHouseIslet(
  b: Brush,
  ground: Brush,
  x: number,
  y: number,
  grass: string,
  isDark: boolean,
) {
  drawIsletGround(ground, x, y, 29, grass);
  drawHouse(ground, x, y);
  drawHouseWindow(b, x, y, isDark);
  if (isDark) {
    b.glow(x - 6, y - 10, 26, "rgba(255,215,106,0.55)", "rgba(255,215,106,0)");
  }
}

const HOUSE: Point = [46, 560];
const TREE: Point = [326, 566];

/** 섬 앞의 집과 나무. 밤에는 어둡게 하고 창문의 불빛만 그대로 둔다 */
export function drawIslets(b: Brush, progress: number, isDark: boolean) {
  const ground = createBrush(b.canvas, isDark ? NIGHT_ISLET_TINT : undefined);
  const grass = rampColor(GRASS_RAMP, progress);
  const [houseX, houseY] = HOUSE;
  drawHouseIslet(b, ground, houseX, houseY, grass, isDark);

  const [treeX, treeY] = TREE;
  drawIsletGround(ground, treeX, treeY, 20, grass);
  drawAt(ground, treeX, treeY, 1.15, () => drawSeasonTree(ground, progress));
}

type ParticleKind = "snow" | "petal" | "firefly" | "leaf";

export function getParticleKind(
  progress: number,
  isDark: boolean,
): ParticleKind | null {
  if (progress <= SEASON_END.winter || progress > SEASON_END.autumn) {
    return "snow";
  }
  if (progress <= SEASON_END.spring) return "petal";
  if (progress <= SEASON_END.summer) return isDark ? "firefly" : null;
  if (progress < 0.915) return "leaf";
  return null;
}

const PETAL_COLORS = ["#ff9fc0", "#ffd0df"];
const LEAF_COLORS = ["#e4602a", "#f5a53a", "#b8341a"];

export function drawParticles(
  b: Shapes,
  viewport: Pick<Viewport, "left" | "width">,
  progress: number,
  seconds: number,
  isDark: boolean,
) {
  const kind = getParticleKind(progress, isDark);
  if (!kind) return;
  // 넓은 화면에서도 같은 간격으로 흩날리게 한다
  const count = Math.round((22 * viewport.width) / FRAME_WIDTH);
  for (let i = 0; i < count; i++) {
    const speed = kind === "firefly" ? 0 : 9 + seededRandom(i, 3) * 12;
    const x =
      viewport.left +
      ((seededRandom(i, 1) * viewport.width +
        Math.sin(seconds * 0.9 + i) * 9 +
        viewport.width) %
        viewport.width);
    const y = 270 + ((seededRandom(i, 2) * 350 + seconds * speed) % 350);
    if (kind === "snow") {
      b.circle(x, y, 1.4 + seededRandom(i, 4) * 1.8, "#ffffff");
    } else if (kind === "firefly") {
      const pulse = Math.abs(0.45 + 0.55 * Math.sin(seconds * 2 + i * 2));
      b.circle(x, y, 5, `rgba(255,236,130,${0.22 * pulse})`);
      b.circle(x, y, 1.7, "#fff0a0");
    } else {
      const colors = kind === "petal" ? PETAL_COLORS : LEAF_COLORS;
      b.oval(x, y, 3.6, 2, colors[i % colors.length], seconds * 1.2 + i);
    }
  }
}
