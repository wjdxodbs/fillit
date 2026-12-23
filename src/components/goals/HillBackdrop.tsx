import React from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { SkPicture } from "@shopify/react-native-skia";
import { StaticPicture } from "../common/StaticPicture";
import { RIDGE_DEPTH, type HillColors } from "./scene/hills";

type HillBackdropProps = {
  /** 이 뷰를 담은 곳의 위에서 능선의 기준선까지의 높이 */
  ridgeTop: number;
  /** 그림 안에서 능선의 기준선까지의 높이 */
  pictureRidgeTop: number;
  color: HillColors;
  picture: SkPicture;
};

/** 글자 뒤에 까는 언덕. 목록의 언덕, 목표 메뉴, 목표를 쓰는 창이 함께 쓴다 */
export function HillBackdrop({
  ridgeTop,
  pictureRidgeTop,
  color,
  picture,
}: HillBackdropProps) {
  return (
    <>
      {/* 그림과 그러데이션 사이에 틈이 비치지 않게 끝까지 칠한다 */}
      <View
        style={[styles.slope, { top: ridgeTop, backgroundColor: color.top }]}
      />
      <LinearGradient
        colors={[color.top, color.bottom]}
        style={[styles.slope, { top: ridgeTop + RIDGE_DEPTH }]}
      />
      <View
        style={[
          styles.picture,
          {
            top: ridgeTop - pictureRidgeTop,
            height: pictureRidgeTop + RIDGE_DEPTH,
          },
        ]}
        pointerEvents="none"
      >
        <StaticPicture style={StyleSheet.absoluteFill} picture={picture} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  slope: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  picture: {
    position: "absolute",
    left: 0,
    right: 0,
  },
});
