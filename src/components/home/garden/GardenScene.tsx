import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import {
  Skia,
  SkiaPictureView,
  useTypeface,
  type SkPicture,
} from "@shopify/react-native-skia";
import { useIsFocused } from "@react-navigation/native";
import { useReduceMotion } from "../../../hooks/useReduceMotion";
import {
  formatYearPercent,
  type YearProgress,
} from "../../../utils/yearProgress";
import type { Viewport } from "./backdrop";
import { SCENE_DURATION, createGardenScene } from "./scene";

const FONT_WAIT_MS = 3000;
/** 장면 사이가 이보다 길면 권한 창 등에 가려 멈췄던 것이다. 그동안은 연출도 멈춘다 */
const MAX_FRAME_MS = 100;

type GardenSceneProps = {
  progress: YearProgress;
  isDark: boolean;
  scale: number;
  viewport: Viewport;
};

/** 화면 전체를 채우는 하늘과 텃밭. 누르면 솟아오르는 연출을 다시 보여준다. */
export function GardenScene({
  progress,
  isDark,
  scale,
  viewport,
}: GardenSceneProps) {
  const isFocused = useIsFocused();
  const reduceMotion = useReduceMotion();
  const [hasFontFailed, setHasFontFailed] = useState(false);
  const typeface = useTypeface(
    require("../../../../assets/fonts/Jua-Subset.ttf"),
    () => setHasFontFailed(true),
  );
  const [replayCount, setReplayCount] = useState(0);
  const [picture, setPicture] = useState<SkPicture | null>(null);
  const playback = useRef<{ key: string; seconds: number | null }>({
    key: "",
    seconds: null,
  });

  // Android의 Skia는 파일을 못 읽어도 실패를 알리지 않으므로 기다리는 시간을 정해 둔다
  useEffect(() => {
    if (typeface) return;
    const timer = setTimeout(() => setHasFontFailed(true), FONT_WAIT_MS);
    return () => clearTimeout(timer);
  }, [typeface]);

  // 글꼴을 못 불러와도 숫자만 빼고 섬은 그린다
  const isReady = typeface !== null || hasFontFailed;
  const { left, top, width, height } = viewport;
  const drawFrame = useMemo(
    () =>
      isReady
        ? createGardenScene({
            progress,
            isDark,
            scale,
            viewport: { left, top, width, height },
            font: typeface && Skia.Font(typeface),
          })
        : null,
    [isReady, typeface, progress, isDark, scale, left, top, width, height],
  );

  // 처음 열 때, 날짜가 바뀔 때, 섬을 누를 때만 처음부터 보여준다
  const playbackKey = `${progress.year}-${progress.day}-${replayCount}`;

  useEffect(() => {
    if (!drawFrame || !isFocused || reduceMotion === null) return;
    if (playback.current.key !== playbackKey) {
      playback.current = { key: playbackKey, seconds: null };
    }
    let frameId = 0;
    let lastFrameAt: number | null = null;
    const tick = (now: number) => {
      const elapsed = Math.min(now - (lastFrameAt ?? now), MAX_FRAME_MS);
      lastFrameAt = now;
      const seconds = reduceMotion
        ? SCENE_DURATION
        : Math.min(
            (playback.current.seconds ?? 0) + elapsed / 1000,
            SCENE_DURATION,
          );
      playback.current.seconds = seconds;
      setPicture(drawFrame(seconds));
      if (seconds < SCENE_DURATION) frameId = requestAnimationFrame(tick);
    };
    if (playback.current.seconds === null && !reduceMotion) {
      // 첫 장면은 이미지를 GPU로 올리느라 오래 걸리므로 다 그려진 다음부터 시간을 잰다
      setPicture(drawFrame(0));
      frameId = requestAnimationFrame(() => {
        frameId = requestAnimationFrame(tick);
      });
    } else {
      frameId = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(frameId);
  }, [drawFrame, isFocused, reduceMotion, playbackKey]);

  return (
    <Pressable
      style={StyleSheet.absoluteFill}
      // 동작 줄이기를 켜면 눌러도 보여줄 연출이 없어 버튼이 아니라 그림이다
      onPress={
        reduceMotion ? undefined : () => setReplayCount((count) => count + 1)
      }
      focusable={!reduceMotion}
      accessibilityRole={reduceMotion ? "image" : "imagebutton"}
      accessibilityLabel={`${progress.year}년 ${formatYearPercent(progress.gonePercent)}% 지남, ${progress.day}일 지남, ${progress.remaining}일 남음`}
      accessibilityHint={
        reduceMotion ? undefined : "정원이 자라는 모습을 다시 봐요"
      }
    >
      {/*
        Skia는 가장 먼저 그리기를 요청한 스레드를 메인 스레드로 여긴다. Canvas는 JS 스레드가
        먼저 요청할 때가 있어 Android에서 앱이 종료되므로, 처음부터 그림을 넘겨 UI 스레드가
        먼저 요청하게 한다.
      */}
      {picture && (
        <SkiaPictureView style={StyleSheet.absoluteFill} picture={picture} />
      )}
    </Pressable>
  );
}
