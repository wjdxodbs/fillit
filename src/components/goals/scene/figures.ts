import { TODAY_COLOR } from "../../../constants/gardenPalette";
import { drawAt, type Point, type Shapes } from "../../home/garden/brush";
import type { SeasonName } from "../../home/garden/ground";
import { MONTH_PLANTS, drawSeasonTree } from "../../home/garden/plants";

const COAT_SHADE = "#d32e50";
const BOOT_COLOR = "#4a2810";
const LEAF_COLORS = ["#db6636", "#c8452e", "#ef9833"];

const HATS: Record<SeasonName, (b: Shapes) => void> = {
  spring(b) {
    b.poly(
      [
        [-3.9, -18.6],
        [4.3, -18.6],
        [3.4, -21.4],
        [0.4, -22.4],
        [-2.8, -21.4],
      ],
      "#4fae62",
    );
    b.line(
      [
        [2, -18.7],
        [7.4, -18.3],
      ],
      "#2f8a48",
      1.8,
    );
    b.circle(0.4, -22.3, 0.8, "#2f8a48");
  },
  summer(b) {
    b.oval(0.4, -19.6, 7, 1.8, "#e3b55b");
    b.oval(0.4, -21.2, 3.8, 2.7, "#f2cf7d");
    b.line(
      [
        [-3, -20],
        [3.8, -20],
      ],
      COAT_SHADE,
      1.2,
    );
  },
  autumn(b) {
    b.oval(-0.4, -20.4, 5.4, 2.5, "#8a4b2a", -0.14);
    b.line(
      [
        [-0.4, -22.4],
        [0, -23.8],
      ],
      "#8a4b2a",
      1.4,
    );
    b.line(
      [
        [-3, -13.7],
        [3.2, -13.7],
      ],
      "#f5a53a",
      2.8,
    );
    b.line(
      [
        [-2.8, -13.2],
        [-6.2, -10.4],
        [-7.2, -9.6],
      ],
      "#f5a53a",
      2.4,
    );
  },
  winter(b) {
    b.poly(
      [
        [-3.9, -18.4],
        [4.5, -18.4],
        [3.2, -22],
        [-2.4, -22.2],
      ],
      "#ffc933",
    );
    b.line(
      [
        [-3.6, -18.4],
        [4.2, -18.4],
      ],
      "#fff2b8",
      2,
    );
    b.circle(0.4, -23, 1.8, "#fff2b8");
    b.line(
      [
        [-2.6, -13.8],
        [3, -13.8],
      ],
      "#ffc933",
      2,
    );
  },
};

/** 목표를 향해 걷는 사람. 원점은 두 발 사이이고 키는 약 24다 */
export function drawTraveler(
  b: Shapes,
  season: SeasonName,
  isWalking: boolean,
) {
  const legs: Point[][] = isWalking
    ? [
        [
          [-0.5, -6],
          [-4, -0.6],
        ],
        [
          [0.8, -6],
          [3.8, 0],
        ],
      ]
    : [
        [
          [-2, -6],
          [-2, 0],
        ],
        [
          [2.2, -6],
          [2.2, 0],
        ],
      ];
  legs.forEach((leg) => b.line(leg, BOOT_COLOR, 2.6));

  // 배낭
  b.oval(-4.6, -10, 3, 4.2, "#8a5528");
  b.oval(-4.9, -10.6, 1.8, 2.4, "#b87a3d");

  b.poly(
    [
      [-3.6, -14],
      [3, -14],
      [4.4, -5],
      [-4.4, -5],
    ],
    TODAY_COLOR,
  );
  b.poly(
    [
      [-4.1, -7],
      [4.1, -7],
      [4.4, -5],
      [-4.4, -5],
    ],
    COAT_SHADE,
  );
  // 서 있을 때는 손을 흔든다
  const arm: Point[] = isWalking
    ? [
        [1.4, -12],
        [3.6, -8.6],
      ]
    : [
        [2.6, -12.4],
        [6.4, -17],
      ];
  b.line(arm, COAT_SHADE, 2.2);

  b.circle(0.4, -17.4, 4.1, "#ffdcbd");
  b.circle(2.6, -17.4, 0.65, "#23303a");
  b.circle(3.2, -16, 0.75, "#ff9fa6");
  HATS[season](b);
}

/** 아직 시작하지 않은 목표의 출발점 */
export function drawTent(b: Shapes, isDark: boolean) {
  b.poly(
    [
      [-13, 0],
      [0, -19],
      [13, 0],
    ],
    "#fff6df",
  );
  b.poly(
    [
      [0, -19],
      [13, 0],
      [5, 0],
    ],
    "#d3b47c",
  );
  b.poly(
    [
      [-5, 0],
      [0, -13],
      [4, 0],
    ],
    isDark ? "#ffd46b" : "#8a5528",
  );
  b.line(
    [
      [0, -19],
      [0, -22.5],
    ],
    "#8a5528",
    1.6,
  );
  if (isDark) b.glow(0, -6, 24, "rgba(255,204,100,0.45)", "rgba(255,204,100,0)");
}

export function drawFence(b: Shapes, isDark: boolean) {
  const front = isDark ? "#8c82a8" : "#f7efdd";
  const back = isDark ? "#6b6390" : "#cdb98f";
  for (let i = 0; i < 4; i++) {
    b.line(
      [
        [i * 9, 1],
        [i * 9, -10],
      ],
      i % 2 ? back : front,
      2.8,
    );
  }
  [-7.4, -3.4].forEach((y) =>
    b.line(
      [
        [-3, y],
        [30, y],
      ],
      front,
      2,
    ),
  );
}

export function drawTreePair(b: Shapes, yearRatio: number) {
  drawAt(b, 0, 2, 1.15, () => drawSeasonTree(b, yearRatio));
  drawAt(b, 17, 3, 0.85, () => drawSeasonTree(b, yearRatio));
}

const SEASON_PROPS: Record<SeasonName, (b: Shapes) => void> = {
  spring(b) {
    [1, 1.1, 0.95].forEach((scale, i) =>
      drawAt(b, i * 11, 2, scale, () => MONTH_PLANTS[3](b, i)),
    );
  },
  summer(b) {
    b.oval(0, -4, 8, 6, "#e3b55b");
    b.oval(0, -4, 4.6, 3.4, "#c9963d");
    b.oval(16, -3, 6.4, 4.8, "#f2cf7d");
    b.oval(16, -3, 3.6, 2.6, "#d3a24a");
  },
  autumn(b) {
    b.oval(4, -1.5, 12, 4.6, "#c8452e");
    b.oval(1, -3.6, 8, 4, "#e4602a");
    b.oval(6, -5, 5, 2.8, "#f5a53a");
    const fallen: Point[] = [
      [-6, 0.6],
      [15, 0.8],
      [19, -0.2],
    ];
    fallen.forEach(([x, y], i) => b.oval(x, y, 2.4, 1.3, LEAF_COLORS[i], i));
    drawAt(b, 27, 2, 0.85, () => MONTH_PLANTS[9](b, 0));
  },
  winter(b) {
    drawAt(b, 8, 2, 1.1, () => MONTH_PLANTS[1](b, 3));
    drawAt(b, 24, 2, 0.95, () => MONTH_PLANTS[1](b, 1));
  },
};

/** 봄은 튤립, 여름은 밀짚 더미, 가을은 낙엽 더미, 겨울은 눈사람이다 */
export const drawSeasonProp = (b: Shapes, season: SeasonName) =>
  SEASON_PROPS[season](b);
