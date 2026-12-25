import { useEffect } from "react";
import { Platform, useColorScheme } from "react-native";
import { setButtonStyleAsync } from "expo-navigation-bar";

// 안드로이드 9까지는 시스템 바가 투명하지 않아 버튼 색을 시스템에 맡긴다
const MIN_TRANSPARENT_NAV_API = 29;

/** 흙은 테마와 상관없이 어두워 폰 아래의 버튼을 밝게 한다. 시스템 테마가 바뀌면 안드로이드가 버튼 색을 되돌리므로 그때도 다시 정한다 */
export function useLightSystemButtons() {
  const systemScheme = useColorScheme();

  useEffect(() => {
    if (
      Platform.OS === "android" &&
      Platform.Version >= MIN_TRANSPARENT_NAV_API
    ) {
      setButtonStyleAsync("light").catch(() => {
        // 실패하면 시스템이 정한 버튼 색으로 남는다
      });
    }
  }, [systemScheme]);
}
