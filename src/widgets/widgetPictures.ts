import {
  CROP_COLORS,
  DEEP_SOIL_COLORS,
  SIGN_COLORS,
  TODAY_COLOR,
  tintNight,
  tintNightCrop,
} from "../constants/gardenPalette";
import {
  HERO_HILL,
  RIDGE_DEPTH,
  SKY_LENGTH,
  drawHeroSunOrMoon,
  drawHill,
  drawMountains,
  drawStars,
  getHillColors,
  getHillLayout,
  getSkyColor,
  type SceneDate,
} from "../components/goals/scene/hills";
import { drawParticles } from "../components/home/garden/backdrop";
import { getTurf } from "../components/home/garden/ground";
import type { GoalStatus } from "../utils/goalProgress";
import { getMonthSpans, type YearProgress } from "../utils/yearProgress";
import { createSvg, type SvgBrush } from "./svgBrush";

export type WidgetSize = { width: number; height: number };

/** 글자와 밭의 좌우 여백 */
export const WIDGET_MARGIN = 18;

// 목표 위젯. 이보다 낮으면 말풍선과 산이 들어가지 않아 한 줄 그림으로 바꾼다
const GOAL_FULL_HEIGHT = 168;
/** 능선 아래에 글자가 놓이는 높이 */
export const GOAL_TEXT_HEIGHT = 80;
/** 낮은 위젯에서 글자가 놓이는 하늘(기본 글자 크기). 별과 나무가 여기까지 올라오지 않는다 */
const LOW_TEXT_BOTTOM = 44;
/** 낮은 위젯의 그림이 제 크기일 때 땅의 높이와, 가장 큰 나무까지 더한 높이 */
const LOW_GROUND_HEIGHT = 14;
const LOW_SCENE_HEIGHT = 58;
/** 이보다 줄이면 언덕에 심을 작물이 끝없이 늘어난다. 가로 화면의 낮은 줄에서 닿을 수 있다 */
const LOW_MIN_SCALE = 0.3;
/** 해의 둘레 빛이 위 가장자리에서 잘리지 않는 높이 */
const SUN_TOP = 36;
/** 맨 위의 눈송이가 가장자리에서 잘리지 않는 높이 */
const FALLING_TOP = 12;

/** textScale은 폰의 글자 크기 설정이다 */
export function getGoalWidgetLayout({ height }: WidgetSize, textScale: number) {
  const isLow = height < GOAL_FULL_HEIGHT;
  const textBottom = isLow ? LOW_TEXT_BOTTOM * Math.max(1, textScale) : 0;
  // 한 줄이 아주 낮은 런처에서는 나무와 깃발이 글자에 닿지 않게 그림을 줄인다
  const scale = isLow
    ? Math.min(
        1,
        Math.max(LOW_MIN_SCALE, (height - textBottom) / LOW_SCENE_HEIGHT),
      )
    : 1;
  return {
    isLow,
    textBottom,
    scale,
    ridgeTop: height - (isLow ? LOW_GROUND_HEIGHT * scale : GOAL_TEXT_HEIGHT),
    // 목록의 맨 앞 언덕과 그 뒤 언덕의 크기를 그대로 쓴다
    hillIndex: isLow ? 1 : 0,
  };
}

type GoalPictureOptions = {
  size: WidgetSize;
  textScale: number;
  status: GoalStatus;
  /** 지난 기간의 비율(0~1) */
  ratio: number;
  /** 목표일의 달(0-indexed). 날짜가 깨졌으면 NaN이다 */
  month: number;
  date: SceneDate;
};

/** 목표까지 걸어가는 언덕 */
export function createGoalSvg({
  size,
  textScale,
  status,
  ratio,
  month,
  date,
}: GoalPictureOptions): string {
  const { width, height } = size;
  const {
    isLow,
    textBottom,
    scale,
    ridgeTop,
    hillIndex: index,
  } = getGoalWidgetLayout(size, textScale);
  // 깨진 날짜에는 심을 작물이 없으므로 풀색에 가까운 5월로 칠한다
  const color = getHillColors(date, Number.isNaN(month) ? 4 : month, index);

  return createSvg(size, (b) => {
    drawSky(b, height, date);
    if (date.isDark) drawStars(b, width, textBottom);
    if (!isLow) {
      const { pill } = getHillLayout({ width, index, status, ratio });
      const pillX =
        status === "arrived" ? undefined : pill.left + pill.width / 2;
      b.canvas.save();
      b.canvas.translate(0, ridgeTop - HERO_HILL.ridgeTop);
      drawMountains(b, width, HERO_HILL.ridgeTop, date);
      b.canvas.restore();
      drawHeroSunOrMoon(b, width, SUN_TOP, date.isDark, pillX);
    }
    // 능선 아래로 내려간 것은 언덕이 덮는다
    drawParticles(
      b,
      { left: 0, top: isLow ? textBottom : FALLING_TOP, width },
      date.yearRatio,
      0,
      date.isDark,
    );
    const slopeTop = ridgeTop + RIDGE_DEPTH * scale;
    if (slopeTop < height) {
      b.gradient(slopeTop, height - slopeTop, color.top, color.bottom);
    }
    b.canvas.translate(0, ridgeTop);
    b.canvas.scale(scale, scale);
    drawHill(b, {
      width: width / scale,
      index,
      status,
      ratio,
      month,
      color,
      date,
      hasPill: !isLow,
    });
  });
}

const drawSky = (b: SvgBrush, height: number, date: SceneDate) =>
  b.gradient(
    0,
    height,
    getSkyColor("top", date),
    getSkyColor("bottom", date),
    SKY_LENGTH,
  );

// 올해 위젯. 이보다 낮으면 달 숫자가 들어가지 않는다
const YEAR_FULL_HEIGHT = 160;
const FIELD_COLUMNS = 4;
const FIELD_ROWS = 8;
const CELL_GAP = 0.8;
const MONTH_GAP = 3.4;
/** 위젯이 높으면 칸을 늘인다. 이보다 길면 칸이 막대처럼 보인다 */
const MAX_CELL_STRETCH = 1.6;
/** 글자와 날리는 눈 사이의 틈 */
const SKY_GAP_MARGIN = 8;
const TURF_HEIGHT = 7;
const SCALLOP_WIDTH = 18;
/** 달 숫자 한 줄의 높이 */
export const MONTH_LABEL_HEIGHT = 18;
/** 아직 오지 않은 날. 흙과 구분되게 달력의 흙보다 밝다 */
const FUTURE_CELL_COLOR = "#875a38";

/** 밭과 달 숫자의 자리 */
export function getYearWidgetLayout({ width, height }: WidgetSize) {
  const isLow = height < YEAR_FULL_HEIGHT;
  const soilTop = isLow ? 35 : 66;
  const top = soilTop + (isLow ? 15 : 21);
  const bottom = height - (isLow ? 6 : 10 + MONTH_LABEL_HEIGHT + 4);

  const monthWidth = (width - WIDGET_MARGIN * 2 + MONTH_GAP) / 12;
  const cellWidth =
    (monthWidth - MONTH_GAP - CELL_GAP * (FIELD_COLUMNS - 1)) / FIELD_COLUMNS;
  // 폰이 가로일 때처럼 아주 낮으면 음수가 되고, 그러면 그림 전체가 그려지지 않는다
  const cellHeight = Math.max(
    0,
    Math.min(
      (bottom - top - CELL_GAP * (FIELD_ROWS - 1)) / FIELD_ROWS,
      cellWidth * MAX_CELL_STRETCH,
    ),
  );
  const fieldHeight = FIELD_ROWS * (cellHeight + CELL_GAP) - CELL_GAP;
  const fieldTop = top + (bottom - top - fieldHeight) / 2;
  return {
    isLow,
    soilTop,
    /** 다음 달까지의 간격. 달 숫자도 이 폭에 가운데 맞춘다 */
    monthWidth,
    labelLeft: WIDGET_MARGIN - MONTH_GAP / 2,
    labelTop: fieldTop + fieldHeight + 4,
    cellWidth,
    cellHeight,
    fieldTop,
  };
}

/**
 * 왼쪽의 연도, 남은 날과 오른쪽의 숫자 사이에 빈 하늘. 눈이나 꽃잎은 여기에만 날린다.
 * 글자에 닿으면 98.3이 98:3처럼 보일 수 있다
 */
function getYearSkyGap(
  { width }: WidgetSize,
  { isLow, soilTop }: { isLow: boolean; soilTop: number },
  textScale: number,
) {
  // 세 자리 남은 날과 두 자리 퍼센트일 때의 폭. 숫자는 글자 크기 설정을 따르지 않는다
  const left = WIDGET_MARGIN + (isLow ? 128 : 62) * textScale + SKY_GAP_MARGIN;
  const right = WIDGET_MARGIN + (isLow ? 110 : 132) + SKY_GAP_MARGIN;
  const top = isLow ? 6 : FALLING_TOP;
  return { left, top, width: width - left - right, height: soilTop - top - 4 };
}

/** 하루가 한 칸인 올해의 밭 */
export function createYearSvg(
  size: WidgetSize,
  textScale: number,
  progress: YearProgress,
  isDark: boolean,
): string {
  const { width, height } = size;
  const layout = getYearWidgetLayout(size);
  const { soilTop, monthWidth, cellWidth, cellHeight } = layout;
  const date = { yearRatio: progress.ratio, isDark };

  return createSvg(size, (b) => {
    drawSky(b, height, date);
    const gap = getYearSkyGap(size, layout, textScale);
    if (gap.width > 0) drawParticles(b, gap, progress.ratio, 0, isDark);
    b.gradient(
      soilTop,
      height - soilTop,
      tintNight(DEEP_SOIL_COLORS.top, isDark),
      tintNight(DEEP_SOIL_COLORS.bottom, isDark),
    );
    const { top, side } = getTurf(progress.ratio, isDark);
    drawFlatTurf(b, width, soilTop + 2, side);
    drawFlatTurf(b, width, soilTop, top);

    if (!layout.isLow) {
      // 이번 달 숫자의 팻말
      b.roundRect(
        layout.labelLeft + (progress.month + 0.5) * monthWidth - 11,
        layout.labelTop + 1,
        22,
        MONTH_LABEL_HEIGHT - 2,
        8,
        SIGN_COLORS.face,
      );
    }

    const cellAt = (month: number, index: number) => ({
      x:
        WIDGET_MARGIN +
        month * monthWidth +
        (index % FIELD_COLUMNS) * (cellWidth + CELL_GAP),
      y:
        layout.fieldTop +
        Math.floor(index / FIELD_COLUMNS) * (cellHeight + CELL_GAP),
    });
    let today = cellAt(0, 0);
    getMonthSpans(progress.year).forEach(({ days, daysBefore }, month) => {
      const crop = tintNightCrop(CROP_COLORS[month], isDark);
      for (let i = 0; i < days; i++) {
        const { x, y } = cellAt(month, i);
        const day = daysBefore + i + 1;
        if (day === progress.day) today = { x, y };
        b.roundRect(
          x,
          y,
          cellWidth,
          cellHeight,
          1.4,
          day < progress.day ? crop : tintNight(FUTURE_CELL_COLOR, isDark),
        );
      }
    });
    // 밝기가 오늘 칸과 같은 달이 있어 크림색 테두리로 구별한다. 이웃한 칸 위로 나오므로 마지막에 그린다
    const ring = (outset: number, radius: number, color: string) =>
      b.roundRect(
        today.x - outset,
        today.y - outset,
        cellWidth + outset * 2,
        cellHeight + outset * 2,
        radius,
        color,
      );
    ring(2, 2.6, SIGN_COLORS.face);
    ring(0.4, 1.6, TODAY_COLOR);
  });
}

/** 아랫단이 물결 모양인 평평한 풀이나 눈 */
function drawFlatTurf(b: SvgBrush, width: number, y: number, color: string) {
  b.poly(
    [
      [0, y],
      [width, y],
      [width, y + TURF_HEIGHT],
      [0, y + TURF_HEIGHT],
    ],
    color,
  );
  const count = Math.round(width / SCALLOP_WIDTH);
  const radius = width / count / 2;
  for (let i = 0; i < count; i++) {
    b.oval(radius * (2 * i + 1), y + TURF_HEIGHT, radius, 5, color);
  }
}
