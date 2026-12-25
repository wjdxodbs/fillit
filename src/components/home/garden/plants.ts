import type { Point, Shapes } from "./brush";

const TAU = Math.PI * 2;

/** 원점(칸 윗면의 중심)에 작물 하나를 그린다. seed로 같은 달 안에서 모양을 바꾼다 */
type DrawPlant = (b: Shapes, seed: number) => void;

function drawTrunk(b: Shapes, height: number) {
  b.line(
    [
      [0, 0],
      [0, -height],
    ],
    "#7b4a26",
    2.2,
  );
}

function drawBloom(
  b: Shapes,
  x: number,
  y: number,
  r: number,
  petal: string,
  eye: string,
  petals = 5,
) {
  for (let i = 0; i < petals; i++) {
    const angle = (i / petals) * TAU - Math.PI / 2;
    b.circle(
      x + Math.cos(angle) * r * 0.6,
      y + Math.sin(angle) * r * 0.6,
      r * 0.5,
      petal,
    );
  }
  b.circle(x, y, r * 0.4, eye);
}

function drawFir(b: Shapes) {
  drawTrunk(b, 5);
  const layers: [number, number, string][] = [
    [9.5, 0, "#176844"],
    [7.5, 6, "#1f7d51"],
    [5.3, 12, "#2a9260"],
  ];
  layers.forEach(([w, o, color]) => {
    b.poly(
      [
        [-w, -4 - o],
        [w, -4 - o],
        [0, -13 - o],
      ],
      color,
    );
    b.poly(
      [
        [-w * 0.5, -8.5 - o],
        [w * 0.42, -9.2 - o],
        [0, -13 - o],
      ],
      "#f3fafd",
    );
  });
}

function drawChristmasTree(b: Shapes) {
  drawFir(b);
  b.circle(-5, -6, 1.5, "#ff4d5e");
  b.circle(4, -7, 1.5, "#ffd23f");
  b.circle(-1, -11, 1.5, "#6cc7ff");
  b.circle(3, -15, 1.5, "#ff4d5e");
  drawBloom(b, 0, -26, 3.4, "#ffc933", "#fff2b8");
}

function drawRoundTree(b: Shapes, left: string, right: string, top: string) {
  drawTrunk(b, 8);
  b.circle(-5, -10, 5.6, left);
  b.circle(5, -10, 5.6, right);
  b.circle(0, -15, 6.6, top);
  b.circle(-2, -17, 2, "rgba(255,255,255,0.35)");
}

function drawSnowdrop(b: Shapes) {
  b.line(
    [
      [-3, 0],
      [-4, -6],
    ],
    "#2f8f55",
    1.6,
  );
  b.line(
    [
      [3, 0],
      [4, -8],
    ],
    "#2f8f55",
    1.6,
  );
  b.oval(-4, -7, 2.6, 3.6, "#ffffff");
  b.oval(4, -9, 2.6, 3.6, "#ffffff");
  b.circle(-4, -4.5, 1, "#7bc88f");
  b.circle(4, -6.5, 1, "#7bc88f");
}

function drawSnowman(b: Shapes) {
  b.circle(0, -4, 6, "#ffffff");
  b.circle(0, -12, 4.4, "#ffffff");
  b.poly(
    [
      [-3.5, -9.5],
      [3.5, -9.5],
      [3.5, -7.8],
      [-3.5, -7.8],
    ],
    "#ff5a6e",
  );
  b.circle(-1.5, -12.5, 0.8, "#23303a");
  b.circle(1.5, -12.5, 0.8, "#23303a");
  b.poly(
    [
      [-3.4, -15],
      [3.4, -15],
      [2.6, -19.5],
      [-2.6, -19.5],
    ],
    "#2b3a55",
  );
}

const TULIP_COLORS = ["#ff4f6b", "#ffd23f", "#b66bff", "#ff8f3d"];

function drawTulips(b: Shapes, seed: number) {
  const heads: Point[] = [
    [-5, -7],
    [4, -6],
    [0, -10.5],
  ];
  heads.forEach(([x, y], i) => {
    b.line(
      [
        [x * 0.6, 0],
        [x, y],
      ],
      "#238a42",
      1.7,
    );
    b.poly(
      [
        [x - 3, y - 5.5],
        [x - 1.3, y - 3.5],
        [x, y - 6],
        [x + 1.3, y - 3.5],
        [x + 3, y - 5.5],
        [x + 2.5, y],
        [x - 2.5, y],
      ],
      TULIP_COLORS[(seed + i) % TULIP_COLORS.length],
    );
  });
}

function drawRoseBush(b: Shapes, seed: number) {
  b.circle(-4, -4, 5, "#2a9344");
  b.circle(4, -4, 5, "#238239");
  b.circle(0, -8, 5.5, "#36a552");
  const roses: Point[] = [
    [-4, -6],
    [3, -4],
    [1, -10],
  ];
  roses.forEach(([x, y], i) =>
    drawBloom(b, x, y, 3.3, (seed + i) % 2 ? "#ff5b7f" : "#ffffff", "#ffcf3f"),
  );
}

function drawStrawberry(b: Shapes) {
  const leaves: Point[] = [
    [-4, -3],
    [4, -3],
    [0, -6],
  ];
  leaves.forEach(([x, y]) => {
    b.oval(x, y, 5, 3.8, "#1f8a42");
    b.oval(x, y - 1, 3.3, 2.5, "#8be07a");
  });
  b.circle(-2, -3, 1.8, "#e8304a");
  b.circle(3, -6, 1.8, "#e8304a");
  b.circle(1, -1.5, 1.8, "#e8304a");
}

function drawWatermelon(b: Shapes) {
  b.oval(0, -5.5, 8, 6.3, "#178040");
  [-4.5, 0, 4.5].forEach((x) =>
    b.line(
      [
        [x * 0.7, -11],
        [x * 1.2, -5.5],
        [x * 0.7, -0.3],
      ],
      "#0c5429",
      1.5,
    ),
  );
  b.line(
    [
      [0, -11.5],
      [2.5, -14],
    ],
    "#6cc04f",
    1.6,
  );
  b.oval(-3, -8, 1.5, 1, "rgba(255,255,255,0.6)");
}

function drawSunflower(b: Shapes) {
  b.line(
    [
      [0, 0],
      [0, -15],
    ],
    "#237d39",
    2.2,
  );
  b.oval(-3.5, -5.5, 3.8, 1.9, "#2f9a49", 0.5);
  b.oval(3.5, -7.5, 3.8, 1.9, "#2f9a49", -0.5);
  drawBloom(b, 0, -17, 8, "#ffc81f", "#5a2c0c", 9);
}

function drawWheat(b: Shapes) {
  [-4, 0, 4].forEach((x, i) => {
    const lift = (i % 2) * 3;
    b.line(
      [
        [x * 0.5, 0],
        [x, -12 - lift],
      ],
      "#a87c14",
      1.6,
    );
    b.oval(x, -13 - lift, 2.5, 6, "#ffd95a", x * 0.05);
    b.line(
      [
        [x - 1, -16 - lift],
        [x + 1, -13 - lift],
      ],
      "#d69a1c",
      1,
    );
  });
}

function drawPumpkin(b: Shapes) {
  b.oval(-4.5, -5, 4.6, 5.2, "#f07818");
  b.oval(4.5, -5, 4.6, 5.2, "#e0670f");
  b.oval(0, -5, 4.6, 5.2, "#ff9630");
  b.line(
    [
      [0, -10],
      [1.5, -13.5],
    ],
    "#2f7d3a",
    2.4,
  );
  b.oval(4.5, -12, 3.5, 1.8, "#3f9c4b", -0.3);
}

const drawCherryTree: DrawPlant = (b) =>
  drawRoundTree(b, "#ff9fc0", "#ff86ae", "#ffc3d7");
const drawMapleTree: DrawPlant = (b) =>
  drawRoundTree(b, "#c5371c", "#e4602a", "#f5923a");
const drawGreenTree: DrawPlant = (b) =>
  drawRoundTree(b, "#23914a", "#1b7a3c", "#35a858");

/** 1월부터 12월까지의 작물 */
export const MONTH_PLANTS: DrawPlant[] = [
  drawFir,
  (b, seed) => (seed % 3 ? drawSnowdrop(b) : drawSnowman(b)),
  drawCherryTree,
  drawTulips,
  drawRoseBush,
  drawStrawberry,
  drawWatermelon,
  drawSunflower,
  drawWheat,
  drawPumpkin,
  drawMapleTree,
  drawChristmasTree,
];

export type SeasonName = "spring" | "summer" | "autumn" | "winter";

/** 한 해의 진행률(0~1)로 정하는 계절 */
export function getSeasonName(progress: number): SeasonName {
  if (progress <= 0.14 || progress > 0.935) return "winter";
  if (progress <= 0.36) return "spring";
  if (progress <= 0.7) return "summer";
  return "autumn";
}

const SEASON_TREES: Record<SeasonName, DrawPlant> = {
  winter: drawFir,
  spring: drawCherryTree,
  summer: drawGreenTree,
  autumn: drawMapleTree,
};

/** 곁섬에 서 있는 나무. 한 해의 진행률(0~1)에 따라 바뀐다 */
export const drawSeasonTree = (b: Shapes, progress: number) =>
  SEASON_TREES[getSeasonName(progress)](b, 0);
