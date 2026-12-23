/** 달마다 다른 작물 색. 홈의 텃밭과 월 막대가 함께 쓴다 */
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
export const GRAVEL_COLOR = "#bda688";
export const TODAY_COLOR = "#ff4668";
export const NIGHT_COLOR = "#12164a";
/** 크림색 팻말. 섬의 달 팻말, 탭 바의 이름, 테마 창의 고른 창문이 함께 쓴다 */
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
