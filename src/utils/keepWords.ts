const WORD_JOINER = "\u2060";

/**
 * 한글을 띄어쓰기에서만 줄바꿈하게 한다. 안드로이드는 한글을 낱말 중간에서도 끊는다.
 * 보이지 않는 글자를 넣으므로 스크린 리더에는 원래 글자를 accessibilityLabel로 준다
 */
export function keepWords(text: string): string {
  return text.replace(/\S(?=[가-힣])|[가-힣](?=\S)/gu, `$&${WORD_JOINER}`);
}
