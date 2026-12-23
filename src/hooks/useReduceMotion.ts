import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/** 기기의 '동작 줄이기' 설정. 아직 확인하지 못했으면 null */
export function useReduceMotion(): boolean | null {
  const [isReduced, setIsReduced] = useState<boolean | null>(null);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setIsReduced)
      // 설정을 읽지 못하면 움직임이 없는 쪽이 안전하다
      .catch(() => setIsReduced(true));
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setIsReduced,
    );
    return () => subscription.remove();
  }, []);

  return isReduced;
}
