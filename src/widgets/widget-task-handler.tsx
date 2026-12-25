import React from "react";
import { PixelRatio } from "react-native";
import {
  requestWidgetUpdate,
  type WidgetInfo,
  type WidgetTaskHandlerProps,
} from "react-native-android-widget";
import type { SavedDate } from "../types";
import { toDateStr } from "../utils/dateUtils";
import { readSavedDates } from "../utils/savedDatesStorage";
import { GoalWidget, YearWidget } from "./FillitGrassWidget";
import { findWidgetGoal } from "./widgetDataHelpers";

export const WIDGET_NAME = "FillitGrass";

/** 위젯 하나를 폰의 라이트와 다크 두 모습으로 그린다 */
export async function renderFillitWidget(
  { widgetId, width, height }: WidgetInfo,
  goals: SavedDate[],
) {
  const goal = await findWidgetGoal(widgetId, goals);
  const common = {
    size: { width, height },
    todayStr: toDateStr(new Date()),
  };
  const render = (isDark: boolean) =>
    goal ? (
      <GoalWidget {...common} goal={goal} isDark={isDark} />
    ) : (
      <YearWidget {...common} isDark={isDark} />
    );
  return { light: render(false), dark: render(true) };
}

/** 이 앱이 켜져 있는 동안 마지막으로 그린 날짜, 글씨 크기 설정, 목표 */
let drawnState: string | null = null;

/**
 * 날짜나 글씨 크기 설정이나 목표가 바뀌었으면 놓여 있는 위젯을 모두 다시 그린다. 앱을 켜고 처음 부르면 늘 그린다.
 * 목표를 읽지 못하면 그리지 않아 이전 그림이 남는다
 */
export async function updateFillitWidgets(): Promise<void> {
  if (process.env.EXPO_OS !== "android") return;
  const goals = await readSavedDates();
  const state = JSON.stringify([
    toDateStr(new Date()),
    PixelRatio.getFontScale(),
    goals,
  ]);
  if (state === drawnState) return;
  await requestWidgetUpdate({
    widgetName: WIDGET_NAME,
    renderWidget: (info) => renderFillitWidget(info, goals),
  });
  drawnState = state;
}

export async function widgetTaskHandler({
  widgetInfo,
  widgetAction,
  renderWidget,
}: WidgetTaskHandlerProps) {
  if (widgetInfo.widgetName !== WIDGET_NAME) return;

  switch (widgetAction) {
    case "WIDGET_ADDED":
    case "WIDGET_UPDATE":
    case "WIDGET_RESIZED":
      renderWidget(
        await renderFillitWidget(widgetInfo, await readSavedDates()),
      );
      break;
    default:
      break;
  }
}
