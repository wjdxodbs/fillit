import { useFonts } from "expo-font";

/** 숫자용 Jua 글꼴. 준비되기 전이거나 실패하면 fontFamily가 없어 기본 글꼴로 그려진다 */
export function useJuaFont() {
  const [isLoaded, error] = useFonts({
    Jua: require("../../assets/fonts/Jua-Subset.ttf"),
  });
  return {
    fontFamily: isLoaded ? "Jua" : undefined,
    isReady: isLoaded || error !== null,
  };
}
