import React, { useEffect } from "react";
import {
  Animated,
  BackHandler,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";

type BottomSheetProps = {
  backdropOpacity: Animated.Value;
  translateY: Animated.Value;
  sheetOpacity: Animated.Value;
  isShown: React.RefObject<boolean>;
  handleLayout: (event: LayoutChangeEvent) => void;
  close: () => void;
  /** 뒤로 가기와 배경 누르기. 주지 않으면 바로 닫는다 */
  onBack?: () => void;
  onBackdropPress?: () => void;
  backdropColor?: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

/**
 * 아래에서 올라오는 창의 틀. useBottomSheet의 값을 그대로 받는다. 시스템 버튼 자리까지 창의
 * 색으로 이어지도록 Modal을 쓰지 않으므로 앱 화면 맨 위(AppContent의 SheetHost)에 그린다.
 * Modal은 그 자리의 색을 폰 설정에 따라 스스로 정한다.
 */
export function BottomSheet({
  backdropOpacity,
  translateY,
  sheetOpacity,
  isShown,
  handleLayout,
  close,
  onBack = close,
  onBackdropPress = close,
  backdropColor = "rgba(8,12,36,0.5)",
  style,
  children,
}: BottomSheetProps) {
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        onBack();
        return true;
      },
    );
    return () => subscription.remove();
  }, [onBack]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      accessibilityViewIsModal
      onAccessibilityEscape={() => onBack()}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: backdropColor, opacity: backdropOpacity },
        ]}
      >
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={() => {
            // 목표를 빠르게 두 번 누르면 두 번째는 올라오는 창의 배경에 닿는다
            if (isShown.current) onBackdropPress();
          }}
        />
      </Animated.View>
      <Animated.View
        onLayout={handleLayout}
        // 동작 줄이기를 켜면 보이기 전부터 제자리에 있어, 빠르게 두 번 누를 때 두 번째가 창의 버튼에 닿는다
        onStartShouldSetResponderCapture={() => !isShown.current}
        style={[
          styles.sheet,
          style,
          { opacity: sheetOpacity, transform: [{ translateY }] },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    overflow: "hidden",
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderCurve: "continuous",
  },
});
