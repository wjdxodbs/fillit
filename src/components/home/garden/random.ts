/** 날짜마다 항상 같은 모양이 나오도록 쓰는 고정된 난수(0~1) */
export function seededRandom(seed: number, channel = 0): number {
  const value = Math.sin(seed * 127.1 + channel * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}
