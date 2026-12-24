import { mixColor } from "../constants/gardenPalette";
import type { Point, Shapes, Tint } from "../components/home/garden/brush";

export type SvgBrush = Shapes & {
  /** 위에서 아래로 바뀌는 색으로 채운 띠. 색은 length에 걸쳐 바뀐다 */
  gradient(
    y: number,
    height: number,
    from: string,
    to: string,
    length?: number,
  ): void;
};

const round = (value: number) => String(Math.round(value * 100) / 100);

/** androidsvg가 읽는 색. 투명도는 색과 나눠 적는다 */
function toPaint(attribute: "fill" | "stroke" | "stop", color: string) {
  const name = attribute === "stop" ? "stop-color" : attribute;
  if (!color.startsWith("rgba")) return `${name}="${color}"`;
  const [red, green, blue, alpha] = color
    .slice("rgba(".length, -1)
    .split(",")
    .map(Number);
  const hex = [red, green, blue]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
  return `${name}="#${hex}" ${attribute}-opacity="${round(alpha)}"`;
}

const toPoints = (points: Point[]) =>
  points.map(([x, y]) => `${round(x)},${round(y)}`).join(" ");

/**
 * 앱의 그림 함수로 SVG를 만든다. 위젯은 Skia를 쓸 수 없고 SVG만 그린다.
 * 글자는 글꼴을 고를 수 없어 TextWidget으로 따로 올린다.
 */
export function createSvg(
  { width, height }: { width: number; height: number },
  draw: (b: SvgBrush) => void,
): string {
  const parts: string[] = [];
  let gradientCount = 0;
  // save마다 그 뒤에 연 <g>의 수. restore에서 그만큼 닫는다
  const groups = [0];

  const open = (transform: string) => {
    parts.push(`<g transform="${transform}">`);
    groups[groups.length - 1]++;
  };
  const canvas = {
    save: () => {
      groups.push(0);
      return groups.length;
    },
    restore: () => {
      parts.push("</g>".repeat(groups.pop() ?? 0));
    },
    translate: (x: number, y: number) =>
      open(`translate(${round(x)} ${round(y)})`),
    scale: (x: number, y: number) => open(`scale(${round(x)} ${round(y)})`),
  };
  const stops = (from: string, to: string) =>
    `<stop offset="0" ${toPaint("stop", from)}/><stop offset="1" ${toPaint("stop", to)}/>`;

  const createBrush = (tint?: Tint): SvgBrush => {
    const tintColor = (color: string) =>
      tint && color.startsWith("#")
        ? mixColor(color, tint.color, tint.amount)
        : color;
    const fill = (color: string) => toPaint("fill", tintColor(color));
    return {
      canvas,
      tinted: createBrush,

      circle(x, y, r, color) {
        parts.push(
          `<circle cx="${round(x)}" cy="${round(y)}" r="${round(r)}" ${fill(color)}/>`,
        );
      },

      oval(x, y, rx, ry, color, radians = 0) {
        const turn = radians
          ? ` transform="rotate(${round((radians * 180) / Math.PI)} ${round(x)} ${round(y)})"`
          : "";
        parts.push(
          `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(rx)}" ry="${round(ry)}" ${fill(color)}${turn}/>`,
        );
      },

      poly(points, color) {
        parts.push(`<polygon points="${toPoints(points)}" ${fill(color)}/>`);
      },

      line(points, color, lineWidth) {
        parts.push(
          `<polyline points="${toPoints(points)}" fill="none" ${toPaint("stroke", tintColor(color))} stroke-width="${round(lineWidth)}" stroke-linecap="round" stroke-linejoin="round"/>`,
        );
      },

      roundRect(x, y, rectWidth, rectHeight, radius, color) {
        parts.push(
          `<rect x="${round(x)}" y="${round(y)}" width="${round(rectWidth)}" height="${round(rectHeight)}" rx="${round(radius)}" ${fill(color)}/>`,
        );
      },

      glow(x, y, radius, from, to) {
        const id = `g${gradientCount++}`;
        const circle = `cx="${round(x)}" cy="${round(y)}" r="${round(radius)}"`;
        parts.push(
          `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" ${circle}>${stops(from, to)}</radialGradient><circle ${circle} fill="url(#${id})"/>`,
        );
      },

      gradient(y, rectHeight, from, to, length = rectHeight) {
        const id = `g${gradientCount++}`;
        parts.push(
          `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${round(y)}" x2="0" y2="${round(y + length)}">${stops(from, to)}</linearGradient><rect x="0" y="${round(y)}" width="${round(width)}" height="${round(rectHeight)}" fill="url(#${id})"/>`,
        );
      },
    };
  };

  draw(createBrush());
  parts.push("</g>".repeat(groups[0]));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${parts.join("")}</svg>`;
}
