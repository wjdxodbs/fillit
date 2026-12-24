import { useFonts } from "expo-font";

/** 강조하는 글자의 글꼴. 굵기가 하나라 fontWeight와 함께 쓰면 안드로이드에서 기본 글꼴로 바뀐다 */
export const JUA_FONT = "Jua";

/** 글꼴을 쓸 수 있으면 true. 불러오지 못해도 true가 되고 그때는 기본 글꼴로 그려진다 */
export function useJuaFont() {
  const [isLoaded, error] = useFonts({
    [JUA_FONT]: require("../../assets/fonts/Jua-Regular.ttf"),
  });
  return isLoaded || error !== null;
}
