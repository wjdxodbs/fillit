import type { SkPicture } from "@shopify/react-native-skia";
import {
  CROP_COLORS,
  FLAG_COLOR,
  SIGN_COLORS,
  SOIL_TILE_COLOR,
  TODAY_COLOR,
  mixColor,
} from "../../../constants/gardenPalette";
import {
  createBrush,
  drawAt,
  record,
  type Brush,
  type Point,
} from "../../home/garden/brush";
import { NIGHT_TINT, tintNightCrop } from "../../home/garden/island";
import { MONTH_PLANTS } from "../../home/garden/plants";
import { seededRandom } from "../../home/garden/random";

/** 작물과 깃발이 밭 밖으로 넘치는 폭. 그림은 이만큼 더 크다 */
export const FIELD_BLEED = { top: 18, side: 12, bottom: 2 };

const SOIL_HOLE = "#5a3419";
const POLE_COLOR = "#8a5528";
const CREAM = SIGN_COLORS.face;

const COMPACT_WIDTH = 340;
const MAX_CELL_HEIGHT = 40;
/** 이보다 긴 목표는 칸이 작아 작물이 얼룩처럼 보인다 */
const MAX_PLANTED_DAYS = 120;

type FieldLayout = {
  columns: number;
  gap: number;
  cellWidth: number;
  cellHeight: number;
  height: number;
};

/** 마지막 줄이 가장 많이 차는 열 수 */
function findFullestColumns(days: number, min: number, max: number) {
  const fill = (columns: number) => (days % columns || columns) / columns;
  let best = min;
  for (let columns = min; columns <= max; columns++) {
    if (fill(columns) > fill(best)) best = columns;
  }
  return best;
}

function getColumns(days: number): { columns: number; gap: number } {
  if (days <= 14) return { columns: 7, gap: 5 };
  if (days <= 31) return { columns: 11, gap: 4 };
  if (days <= 120) return { columns: findFullestColumns(days, 22, 28), gap: 2.5 };
  if (days <= 200) return { columns: findFullestColumns(days, 28, 32), gap: 2 };
  return { columns: findFullestColumns(days, 33, 39), gap: 1.6 };
}

/** 기간이 길수록 칸이 작아진다. width는 밭의 폭이다 */
export function getFieldLayout(width: number, totalDays: number): FieldLayout {
  const { columns, gap } = getColumns(totalDays);
  const cellWidth = (width + gap) / columns - gap;
  const weekHeight = width < COMPACT_WIDTH ? 28 : 35;
  const cellHeight =
    columns === 7 ? weekHeight : Math.min(cellWidth, MAX_CELL_HEIGHT);
  const rows = Math.ceil(totalDays / columns);
  return {
    columns,
    gap,
    cellWidth,
    cellHeight,
    height: rows * (cellHeight + gap) - gap,
  };
}

/** 칸 크기마다 다른 두께와 모서리 */
function getCellStyle({ cellWidth, cellHeight }: FieldLayout) {
  if (cellWidth >= 20) {
    return {
      isLarge: true,
      depth: 4,
      radius: Math.min(8, cellHeight * 0.26),
      lift: 3,
      ring: 2,
      seed: 2,
      flagScale: cellHeight / 31,
    };
  }
  const small = { isLarge: false, seed: 1.05, flagScale: 0.8 };
  return cellWidth >= 9
    ? { ...small, depth: 2.4, radius: 3, lift: 2, ring: 1.6, seed: 1.7, flagScale: 0.92 }
    : { ...small, depth: 1.4, radius: 1.8, lift: 1, ring: 1.2 };
}

/** 깃대 밑이 원점이다 */
function drawFlag(b: Brush, cloth: string, pole: string, edge: string) {
  const corners: Point[] = [
    [1, -17.6],
    [13, -13],
    [1, -8.4],
  ];
  b.line(
    [
      [0, 0],
      [0, -17],
    ],
    pole,
    2.4,
  );
  b.poly(corners, cloth);
  b.line([...corners, corners[0]], edge, edge === cloth ? 1 : 1.5);
}

type FieldOptions = {
  /** 밭의 폭. 그림은 양옆으로 FIELD_BLEED.side만큼 더 넓다 */
  width: number;
  totalDays: number;
  /** 오늘을 넣어 센 지난 날 */
  elapsedDays: number;
  isArrived: boolean;
  /** 작물을 정하는 목표일의 달(0-indexed) */
  month: number;
  isDark: boolean;
};

/** 목표의 하루가 한 칸인 밭. 지난 날에는 작물이 자라고 마지막 날에는 깃발이 선다 */
export function createFieldPicture({
  width,
  totalDays,
  elapsedDays,
  isArrived,
  month,
  isDark,
}: FieldOptions): SkPicture {
  const layout = getFieldLayout(width, totalDays);
  const { columns, gap, cellWidth: w, cellHeight: h } = layout;
  const { isLarge, depth, radius, lift, ring, seed, flagScale } =
    getCellStyle(layout);

  const crop = tintNightCrop(CROP_COLORS[month], isDark);
  // 5월부터 11월의 작물 색은 흙 위에서 어두워 씨앗이 보이지 않는다
  const seedColor =
    month >= 4 && month <= 10 ? mixColor(crop, CREAM, 0.35) : crop;
  const plantRate = isLarge ? 0.34 : totalDays <= MAX_PLANTED_DAYS ? 0.13 : 0;
  const plantScale = isLarge ? Math.min(1.05, h / 27) : 0.62;

  const todayIndex = isArrived ? -1 : elapsedDays - 1;
  const lastIndex = totalDays - 1;
  const place = (index: number) => ({
    x: (index % columns) * (w + gap),
    y: Math.floor(index / columns) * (h + gap),
  });

  return record((b) => {
    const land = createBrush(b.canvas, isDark ? NIGHT_TINT : undefined);
    b.canvas.translate(FIELD_BLEED.side, FIELD_BLEED.top);

    /** 앞면이 보이는 도톰한 칸 */
    const drawBlock = (x: number, y: number, height: number, color: string) => {
      b.roundRect(x, y, w, height, radius, mixColor(color, "#3a1d28", 0.3));
      b.roundRect(x, y, w, height - depth, radius, color);
    };
    /** 둘레를 두르고 조금 솟은 칸 */
    const drawRaisedBlock = (
      { x, y }: { x: number; y: number },
      color: string,
      ringColor: string,
    ) => {
      const top = y - lift;
      const face = h - depth;
      const half = ring / 2;
      drawBlock(x, top, h + lift, color);
      b.roundRect(
        x - half,
        top - half,
        w + ring,
        face + ring,
        radius + half,
        ringColor,
      );
      b.roundRect(
        x + half,
        top + half,
        w - ring,
        face - ring,
        Math.max(0, radius - half),
        color,
      );
    };

    for (let i = 0; i < totalDays; i++) {
      if (i === todayIndex || i === lastIndex) continue;
      const { x, y } = place(i);
      if (i < elapsedDays) {
        const day = i + 1;
        drawBlock(
          x,
          y,
          h,
          mixColor(
            crop,
            seededRandom(day, 6) < 0.5 ? "#ffffff" : "#1d5b3a",
            seededRandom(day, 7) * 0.12,
          ),
        );
        continue;
      }
      const rim = isLarge ? 2 : 1;
      land.roundRect(x, y, w, h, radius, SOIL_HOLE);
      land.roundRect(x, y + rim, w, h - rim, radius, SOIL_TILE_COLOR);
      (isLarge ? [-0.22, 0, 0.22] : [0]).forEach((offset) =>
        b.oval(
          x + w * (0.5 + offset),
          y + h * 0.55,
          seed,
          isLarge ? 1.5 : seed,
          seedColor,
        ),
      );
    }

    // 작물은 윗줄의 칸 위로 솟으므로 칸을 모두 그린 뒤에 심는다
    for (let i = 0; i < elapsedDays; i++) {
      if (i === todayIndex || i === lastIndex) continue;
      if (seededRandom(i + 1, 3) >= plantRate) continue;
      const { x, y } = place(i);
      drawAt(land, x + w / 2, y + h * 0.61, plantScale, () =>
        MONTH_PLANTS[month](land, i),
      );
    }

    if (todayIndex >= 0) {
      drawRaisedBlock(place(todayIndex), TODAY_COLOR, CREAM);
    }

    const last = place(lastIndex);
    const isTodayLast = todayIndex === lastIndex;
    const poleX = last.x + w / 2 - (isLarge ? 4 : 2.5);
    if (isLarge) {
      if (!isTodayLast) drawRaisedBlock(last, CREAM, FLAG_COLOR);
      const cloth = isTodayLast ? CREAM : FLAG_COLOR;
      drawAt(b, poleX, last.y + h * 0.7 - lift, flagScale, () =>
        drawFlag(b, cloth, isTodayLast ? CREAM : POLE_COLOR, cloth),
      );
      return;
    }
    // 작은 칸에서는 흙을 비우고 깃발만 칸 위로 솟게 세운다
    if (!isTodayLast) {
      land.roundRect(last.x, last.y, w, h, radius, SOIL_HOLE);
    }
    const poleY = isTodayLast ? last.y + 1 : last.y + h * 0.8 - lift;
    drawAt(b, poleX, poleY, flagScale, () =>
      drawFlag(b, FLAG_COLOR, CREAM, CREAM),
    );
  });
}
