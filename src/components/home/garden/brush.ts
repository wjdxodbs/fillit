import {
  FilterMode,
  MipmapMode,
  PaintStyle,
  Skia,
  StrokeCap,
  StrokeJoin,
  TileMode,
  type SkCanvas,
  type SkColor,
  type SkFont,
  type SkImage,
  type SkPicture,
  type SkRect,
} from "@shopify/react-native-skia";
import { mixColor } from "../../../constants/gardenPalette";

/** 홈 시안의 기준 폭 */
export const FRAME_WIDTH = 360;

export type Point = [number, number];

export type Tint = { color: string; amount: number };

/** 화면(Skia)과 위젯(SVG)에 함께 쓰는 그림이 기대는 함수들 */
export type Shapes = {
  canvas: Pick<SkCanvas, "save" | "restore" | "translate" | "scale">;
  circle(x: number, y: number, r: number, color: string): void;
  oval(
    x: number,
    y: number,
    rx: number,
    ry: number,
    color: string,
    radians?: number,
  ): void;
  poly(points: Point[], color: string): void;
  line(points: Point[], color: string, width: number): void;
  roundRect(
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
    color: string,
  ): void;
  glow(x: number, y: number, radius: number, from: string, to: string): void;
  /** 같은 곳에 그리되 모든 불투명 색에 tint를 섞는다 */
  tinted(tint?: Tint): Shapes;
};

const colorCache = new Map<string, SkColor>();

function parseColor(color: string): SkColor {
  // 투명도가 프레임마다 바뀌는 rgba까지 담으면 캐시가 끝없이 커진다
  if (!color.startsWith("#")) return Skia.Color(color);
  const cached = colorCache.get(color);
  if (cached) return cached;
  const parsed = Skia.Color(color);
  colorCache.set(color, parsed);
  return parsed;
}

function toPath(points: Point[], close: boolean) {
  return Skia.Path.Make().addPoly(
    points.map(([x, y]) => ({ x, y })),
    close,
  );
}

/** SkCanvas에 도형을 그리는 짧은 함수 모음. tint를 주면 모든 불투명 색에 섞는다. */
export function createBrush(canvas: SkCanvas, tint?: Tint) {
  const fill = Skia.Paint();
  fill.setAntiAlias(true);
  const stroke = Skia.Paint();
  stroke.setAntiAlias(true);
  stroke.setStyle(PaintStyle.Stroke);
  stroke.setStrokeCap(StrokeCap.Round);
  stroke.setStrokeJoin(StrokeJoin.Round);

  const resolve = (color: string) =>
    parseColor(
      tint && color.startsWith("#")
        ? mixColor(color, tint.color, tint.amount)
        : color,
    );
  const filled = (color: string) => {
    fill.setColor(resolve(color));
    return fill;
  };

  return {
    canvas,

    tinted: (nextTint?: Tint): Shapes => createBrush(canvas, nextTint),

    circle(x: number, y: number, r: number, color: string) {
      canvas.drawCircle(x, y, r, filled(color));
    },

    oval(
      x: number,
      y: number,
      rx: number,
      ry: number,
      color: string,
      radians = 0,
    ) {
      const rect = Skia.XYWHRect(x - rx, y - ry, rx * 2, ry * 2);
      if (!radians) {
        canvas.drawOval(rect, filled(color));
        return;
      }
      canvas.save();
      canvas.rotate((radians * 180) / Math.PI, x, y);
      canvas.drawOval(rect, filled(color));
      canvas.restore();
    },

    poly(points: Point[], color: string) {
      canvas.drawPath(toPath(points, true), filled(color));
    },

    line(points: Point[], color: string, width: number) {
      stroke.setColor(resolve(color));
      stroke.setStrokeWidth(width);
      canvas.drawPath(toPath(points, false), stroke);
    },

    roundRect(
      x: number,
      y: number,
      width: number,
      height: number,
      radius: number,
      color: string,
    ) {
      canvas.drawRRect(
        Skia.RRectXY(Skia.XYWHRect(x, y, width, height), radius, radius),
        filled(color),
      );
    },

    glow(x: number, y: number, radius: number, from: string, to: string) {
      const paint = Skia.Paint();
      paint.setShader(
        Skia.Shader.MakeRadialGradient(
          { x, y },
          radius,
          [parseColor(from), parseColor(to)],
          null,
          TileMode.Clamp,
        ),
      );
      canvas.drawCircle(x, y, radius, paint);
    },

    /** 글자의 실제 모양을 기준으로 (x, y)에 가운데 맞춘다 */
    text(value: string, x: number, y: number, color: string, font: SkFont) {
      const bounds = font.measureText(value);
      canvas.drawText(
        value,
        x - bounds.x - bounds.width / 2,
        y - bounds.y - bounds.height / 2,
        filled(color),
        font,
      );
    },
  };
}

export type Brush = ReturnType<typeof createBrush>;

/** 위에서 아래로 색이 바뀌는 네모. 색은 length만큼 내려가는 동안 다 바뀐다 */
export function fillGradient(
  { canvas }: Brush,
  rect: SkRect,
  from: string,
  to: string,
  length = rect.height,
) {
  const paint = Skia.Paint();
  paint.setDither(true);
  paint.setShader(
    Skia.Shader.MakeLinearGradient(
      { x: 0, y: rect.y },
      { x: 0, y: rect.y + length },
      [Skia.Color(from), Skia.Color(to)],
      null,
      TileMode.Clamp,
    ),
  );
  canvas.drawRect(rect, paint);
}

export function record(
  draw: (brush: Brush) => void,
  tint?: Tint,
): SkPicture {
  const recorder = Skia.PictureRecorder();
  draw(createBrush(recorder.beginRecording(), tint));
  return recorder.finishRecordingAsPicture();
}

/** 원점에 그리는 그림을 (x, y)로 옮기고 크기를 바꿔 그린다 */
export function drawAt(
  b: Shapes,
  x: number,
  y: number,
  scale: number,
  draw: () => void,
) {
  b.canvas.save();
  b.canvas.translate(x, y);
  b.canvas.scale(scale, scale);
  draw();
  b.canvas.restore();
}

/** 시안 좌표를 실제 픽셀로 바꾸는 기준 */
export type PixelGrid = { left: number; top: number; pixelsPerUnit: number };

/** 미리 구워 둔 그림과 그 자리(시안 좌표) */
export type Layer = { image: SkImage; bounds: SkRect };

/**
 * 도형 수천 개를 매 프레임 다시 그리면 화면이 끊기므로 한 번만 그려 이미지로 만든다.
 * 다시 그릴 때 흐려지지 않도록 자리를 픽셀 경계에 맞춘다.
 */
export function bake(
  draw: (brush: Brush) => void,
  bounds: SkRect,
  { left, top, pixelsPerUnit }: PixelGrid,
  tint?: Tint,
): Layer {
  const x = left + Math.floor((bounds.x - left) * pixelsPerUnit) / pixelsPerUnit;
  const y = top + Math.floor((bounds.y - top) * pixelsPerUnit) / pixelsPerUnit;
  const pixelWidth = Math.ceil(bounds.width * pixelsPerUnit) + 1;
  const pixelHeight = Math.ceil(bounds.height * pixelsPerUnit) + 1;
  const surface = Skia.Surface.Make(pixelWidth, pixelHeight);
  if (!surface) {
    throw new Error(`텃밭 이미지를 만들지 못했습니다 (${pixelWidth}x${pixelHeight})`);
  }
  const canvas = surface.getCanvas();
  canvas.scale(pixelsPerUnit, pixelsPerUnit);
  canvas.translate(-x, -y);
  draw(createBrush(canvas, tint));
  return {
    image: surface.makeImageSnapshot(),
    bounds: Skia.XYWHRect(
      x,
      y,
      pixelWidth / pixelsPerUnit,
      pixelHeight / pixelsPerUnit,
    ),
  };
}

export function drawLayer({ canvas }: Brush, { image, bounds }: Layer) {
  canvas.drawImageRectOptions(
    image,
    Skia.XYWHRect(0, 0, image.width(), image.height()),
    bounds,
    FilterMode.Linear,
    MipmapMode.None,
  );
}
