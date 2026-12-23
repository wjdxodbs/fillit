/** 진행률(0~100)에 맞는 성장 단계 이모지 */
export function getGrowthEmoji(progress: number): string {
  if (progress < 5) return "🌰";
  if (progress < 25) return "🌱";
  if (progress < 50) return "🌿";
  if (progress < 75) return "🪴";
  if (progress < 95) return "🌳";
  return "🌸";
}
