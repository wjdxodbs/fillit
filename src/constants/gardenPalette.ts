/** 달마다 다른 작물 색. 홈의 텃밭과 월 막대, 목표의 언덕이 함께 쓴다 */
export const CROP_COLORS = [
  "#e6f1f8",
  "#cde8da",
  "#c0e58e",
  "#98d862",
  "#6fcb58",
  "#4cbb57",
  "#35aa50",
  "#62ad3e",
  "#e0ba43",
  "#ef9833",
  "#db6636",
  "#f7fbfd",
];

export const SOIL_COLOR = "#4a2810";
/** 탭 바보다 깊은 땅속. 테마 창과 목표 메뉴가 함께 쓴다 */
export const DEEP_SOIL_COLORS = { top: "#5e3517", bottom: "#371c0a" };
/** 흙과 같은 색의 버튼. 크림색 버튼 옆에 두는 덜 중요한 일에 쓴다 */
export const SOIL_BUTTON_COLORS = { face: "#80502e", shade: "#653c20" };
/** 땅속에 쓰는 글자 */
export const SOIL_INK_COLORS = { main: "#fff6df", sub: "#ecd6b8" };
/** 하루가 한 칸인 밭의 흙. 달력과 목표 메뉴의 밭이 함께 쓴다 */
export const SOIL_TILE_COLOR = "#73472a";
export const PEBBLE_COLOR = "#8a6a4c";
export const GRAVEL_COLOR = "#bda688";
export const TODAY_COLOR = "#ff4668";
/** 흰 말풍선과 도장의 붉은 글자 */
export const RED_INK_COLOR = "#b8143a";
/** 목표 깃발의 진한 쪽. 목표 창의 깃발 아이콘도 이 색이다 */
export const FLAG_COLOR = "#d32e50";
export const NIGHT_COLOR = "#12164a";
/** 크림색 팻말. 섬의 달 팻말, 탭 바의 이름, 테마 창의 고른 창문, 목표 창의 버튼이 함께 쓴다 */
export const SIGN_COLORS = {
  face: "#fff6df",
  shade: "#d3b47c",
  ink: "#3b1f0a",
};

/** 눈이 다 녹는 때, 다시 쌓이기 시작하는 때, 다 쌓인 때(연간 진행률 0~1) */
export const SNOW_TIMES = { melted: 0.12, start: 0.9, full: 0.95 };
/** 잔디의 그늘을 만들 때 섞는 색 */
export const GRASS_SHADE_COLOR = "#1d5b3a";

/** [연간 진행률 0~1, 색] 목록. 사이 값은 섞어서 쓴다 */
type ColorRamp = [number, string][];

export const GRASS_RAMP: ColorRamp = [
  [0, "#dcecf0"],
  [SNOW_TIMES.melted, "#c5e2c4"],
  [0.22, "#97d768"],
  [0.5, "#63c053"],
  [0.68, "#86bf4c"],
  [0.8, "#c9ae4a"],
  [SNOW_TIMES.start, "#c79a62"],
  [SNOW_TIMES.full, "#dfe9ec"],
  [1, "#e8f2f6"],
];

/** 목표 언덕의 색. 눈과 잔디처럼 날마다 조금씩 변하게 한 해의 진행률로 정한다 */
export const HILL_RAMPS: Record<
  "field" | "accent" | "shade" | "turf" | "farHill",
  ColorRamp
> = {
  // 계절의 잔디색에 섞는 밝은색
  field: [
    [0, "#86bf9d"],
    [SNOW_TIMES.melted, "#86bf9d"],
    [0.22, "#cdeea8"],
    [0.34, "#cdeea8"],
    [0.42, "#a5dd92"],
    [0.66, "#a5dd92"],
    [0.76, "#efd48c"],
    [SNOW_TIMES.start, "#efd48c"],
    [SNOW_TIMES.full, "#86bf9d"],
    [1, "#86bf9d"],
  ],
  // 이웃한 언덕을 구별하려고 한 칸씩 걸러 섞는 색
  accent: [
    [0, "#3f9c78"],
    [0.66, "#3f9c78"],
    [0.76, "#c4702f"],
    [SNOW_TIMES.start, "#c4702f"],
    [SNOW_TIMES.full, "#3f9c78"],
    [1, "#3f9c78"],
  ],
  // 언덕 아래쪽의 그늘
  shade: [
    [0, GRASS_SHADE_COLOR],
    [0.66, GRASS_SHADE_COLOR],
    [0.76, "#7a3f1a"],
    [SNOW_TIMES.start, "#7a3f1a"],
    [SNOW_TIMES.full, GRASS_SHADE_COLOR],
    [1, GRASS_SHADE_COLOR],
  ],
  // 능선의 잔디가 언덕에 묻히지 않게 섞는 진한색
  turf: [
    [0, "#e8f2f6"],
    [SNOW_TIMES.melted, "#e8f2f6"],
    [0.22, "#3f9c3c"],
    [0.34, "#3f9c3c"],
    [0.42, "#1f8a45"],
    [0.66, "#1f8a45"],
    [0.76, "#96641f"],
    [SNOW_TIMES.start, "#96641f"],
    [SNOW_TIMES.full, "#e8f2f6"],
    [1, "#e8f2f6"],
  ],
  farHill: [
    [0, "#6fa98f"],
    [SNOW_TIMES.melted, "#6fa98f"],
    [0.22, "#8cc58a"],
    [0.34, "#8cc58a"],
    [0.42, "#6fa98f"],
    [0.66, "#6fa98f"],
    [0.76, "#cf9a5c"],
    [SNOW_TIMES.start, "#cf9a5c"],
    [SNOW_TIMES.full, "#6fa98f"],
    [1, "#6fa98f"],
  ],
};

export const SKY_RAMPS: Record<
  "light" | "dark",
  { top: ColorRamp; bottom: ColorRamp }
> = {
  light: {
    top: [
      [0, "#8db4ea"],
      [0.2, "#a3daf6"],
      [0.5, "#47b5f2"],
      [0.68, "#69bdea"],
      [0.79, "#f6a15c"],
      [0.89, "#e39a8c"],
      [0.96, "#89a8e4"],
      [1, "#8db4ea"],
    ],
    bottom: [
      [0, "#f6ecf7"],
      [0.2, "#ffe3ec"],
      [0.5, "#d9f7ee"],
      [0.68, "#fff3d2"],
      [0.79, "#ffe9bd"],
      [0.89, "#fde0d3"],
      [0.96, "#f8e8f4"],
      [1, "#f6ecf7"],
    ],
  },
  dark: {
    top: [
      [0, "#0e1740"],
      [0.2, "#191a4c"],
      [0.5, "#0a2247"],
      [0.75, "#241845"],
      [1, "#0e1740"],
    ],
    bottom: [
      [0, "#34508c"],
      [0.2, "#6a4583"],
      [0.5, "#1f6480"],
      [0.78, "#87455a"],
      [1, "#34508c"],
    ],
  },
};

function toRgb(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

export function mixColor(from: string, to: string, amount: number): string {
  const target = toRgb(to);
  return (
    "#" +
    toRgb(from)
      .map((value, i) =>
        Math.round(value + (target[i] - value) * amount)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

export function rampColor(ramp: ColorRamp, progress: number): string {
  const next = ramp.findIndex(([stop]) => progress <= stop);
  if (next <= 0) return ramp[next === 0 ? 0 : ramp.length - 1][1];
  const [from, fromColor] = ramp[next - 1];
  const [to, toColor] = ramp[next];
  return mixColor(fromColor, toColor, (progress - from) / (to - from));
}

/** 밤에 땅과 그 위의 그림에 섞는 색 */
export const NIGHT_TINT = { color: NIGHT_COLOR, amount: 0.18 };
/** 땅의 그림과 이어지는 RN 뷰의 색. 밤에는 그림과 같은 만큼 어둡게 한다 */
export const tintNight = (color: string, isDark: boolean) =>
  isDark ? mixColor(color, NIGHT_TINT.color, NIGHT_TINT.amount) : color;
/** 하루가 한 칸인 밭의 작물 색. 밤에도 구분되게 땅보다 덜 어둡게 한다 */
export const tintNightCrop = (color: string, isDark: boolean) =>
  isDark ? mixColor(color, NIGHT_TINT.color, NIGHT_TINT.amount * 0.35) : color;
