import { useCallback, useRef } from "react";
import {
  AccessibilityInfo,
  Animated,
  useWindowDimensions,
  type LayoutChangeEvent,
  type TextInstance,
} from "react-native";

// Skia 화면은 글자보다 늦게 준비된다. 바로 올리면 글자만 먼저 올라온다
const OPEN_DELAY = 120;

/** 열려 있는 동안만 화면에 두는 시트의 움직임. 다 열리면 onOpened, 다 닫히면 onClosed를 부른다 */
export function useBottomSheet(onClosed: () => void, onOpened?: () => void) {
  // 시트의 높이를 재기 전까지 화면 밖에 둔다
  const hiddenOffset = useRef(useWindowDimensions().height);
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(hiddenOffset.current)).current;
  const sheetOpacity = useRef(new Animated.Value(1)).current;
  /** 동작 줄이기를 켰으면 미끄러지는 대신 제자리에서 흐려졌다 나타난다 */
  const isMotionReduced = useRef(false);
  /** 창의 제목 글자에 단다 */
  const headingRef = useRef<TextInstance>(null);
  const isOpened = useRef(false);
  /** 다 올라왔는지 */
  const isShown = useRef(false);
  const isClosing = useRef(false);

  const handleLayout = useCallback(
    async ({ nativeEvent }: LayoutChangeEvent) => {
      hiddenOffset.current = nativeEvent.layout.height;
      if (isOpened.current || isClosing.current) return;
      isOpened.current = true;
      // 설정을 읽지 못하면 움직임이 없는 쪽이 안전하다
      isMotionReduced.current =
        await AccessibilityInfo.isReduceMotionEnabled().catch(() => true);
      // 읽는 동안 닫았으면 올리지 않는다
      if (isClosing.current) return;
      if (isMotionReduced.current) sheetOpacity.setValue(0);
      translateY.setValue(isMotionReduced.current ? 0 : hiddenOffset.current);
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 280,
          delay: OPEN_DELAY,
          useNativeDriver: true,
        }),
        Animated.timing(sheetOpacity, {
          toValue: 1,
          duration: 200,
          delay: OPEN_DELAY,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (!finished) return;
        isShown.current = true;
        // 스크린 리더는 창이 올라온 것을 모르고 가려진 버튼에 머문다. 제목으로 옮겨 읽게 한다
        if (headingRef.current) {
          AccessibilityInfo.sendAccessibilityEvent(headingRef.current, "focus");
        }
        onOpened?.();
      });
    },
    [backdropOpacity, translateY, sheetOpacity, onOpened],
  );

  /** 시트를 닫고, 다 닫히면 callback을 부른다. 이미 닫히는 중이면 false를 돌려준다 */
  const close = useCallback(
    (callback?: () => void): boolean => {
      // 닫히는 동안 또 누르면 두 동작이 모두 실행되므로 첫 번째만 받는다
      if (isClosing.current) return false;
      isClosing.current = true;
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: isMotionReduced.current ? 0 : hiddenOffset.current,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(sheetOpacity, {
          toValue: isMotionReduced.current ? 0 : 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        onClosed();
        // 닫히는 중에 다른 화면으로 넘어가면 그 위에 삭제 확인을 띄우지 않는다
        if (finished) callback?.();
      });
      return true;
    },
    [backdropOpacity, translateY, sheetOpacity, onClosed],
  );

  return {
    backdropOpacity,
    translateY,
    sheetOpacity,
    isShown,
    handleLayout,
    close,
    headingRef,
  };
}
