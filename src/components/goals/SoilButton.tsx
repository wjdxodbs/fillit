import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { SHEET_MAX_FONT_SCALE } from "../../constants/fontScale";
import { JUA_FONT } from "../../hooks/useJuaFont";

export const BUTTON_DEPTH = 5;

type SoilButtonProps = {
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  /** 아이콘만 다른 색으로 할 때 */
  iconColor?: string;
  label: string;
  face: string;
  shade: string;
  ink: string;
  isBusy?: boolean;
  style?: StyleProp<ViewStyle>;
  onPress: () => void;
};

/** 목표 창의 흙에 놓는 두께가 있는 나무 버튼. 누르면 두께만큼 내려간다 */
export function SoilButton({
  icon,
  iconColor,
  label,
  face,
  shade,
  ink,
  isBusy = false,
  style,
  onPress,
}: SoilButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={isBusy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: isBusy, disabled: isBusy }}
      style={[styles.button, { backgroundColor: shade }, style]}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.face,
            { backgroundColor: face },
            pressed && styles.pressedFace,
          ]}
        >
          {isBusy ? (
            <ActivityIndicator color={ink} />
          ) : (
            <>
              {icon && (
                <Ionicons name={icon} size={21} color={iconColor ?? ink} />
              )}
              <Text
                maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
                style={[styles.label, { color: ink }]}
              >
                {label}
              </Text>
            </>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    paddingBottom: BUTTON_DEPTH,
    borderRadius: 13,
  },
  face: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 13,
  },
  pressedFace: {
    transform: [{ translateY: BUTTON_DEPTH - 1 }],
  },
  label: {
    fontSize: 16,
    fontFamily: JUA_FONT,
    includeFontPadding: false,
  },
});
