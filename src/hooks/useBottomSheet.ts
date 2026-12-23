import { useCallback, useEffect, useRef, useState } from "react";
import { Animated } from "react-native";

// 시트를 화면 밖으로 내리는 거리. 시스템 바 높이를 더한 시트보다 커야 한다
const HIDDEN_OFFSET = 360;

export function useBottomSheet() {
  const [visible, setVisible] = useState(false);
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(HIDDEN_OFFSET)).current;

  // 닫히는 동안 또 누르면 두 동작이 모두 실행되므로 첫 번째만 받는다
  const isClosing = useRef(false);

  useEffect(() => {
    if (visible) {
      isClosing.current = false;
      Animated.parallel([
        Animated.timing(backdropOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(sheetTranslateY, { toValue: 0, duration: 280, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  const close = useCallback((callback?: () => void) => {
    if (isClosing.current) return;
    isClosing.current = true;
    Animated.parallel([
      Animated.timing(backdropOpacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(sheetTranslateY, { toValue: HIDDEN_OFFSET, duration: 220, useNativeDriver: true }),
    ]).start(() => {
      setVisible(false);
      callback?.();
    });
  }, []);

  return { visible, setVisible, close, backdropOpacity, sheetTranslateY };
}
