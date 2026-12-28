import React from "react";
import { PixelRatio } from "react-native";
import {
  requestWidgetUpdate,
  requestWidgetUpdateById,
  type WidgetInfo,
  type WidgetTaskHandlerProps,
} from "react-native-android-widget";
import type { SavedDate } from "../types";
import { toDateStr } from "../utils/dateUtils";
import { CorruptedDatesError, readSavedDates } from "../utils/savedDatesStorage";
import { GoalWidget, YearWidget } from "./FillitGrassWidget";
import { findWidgetGoal } from "./widgetDataHelpers";

/** 4x2와 4x1. app.config.js에 등록한 이름과 같아야 한다 */
const WIDGET_NAMES = ["FillitGrass", "FillitGrassLow"];

/** 저장된 목표가 깨졌으면 빈 목록. 올해 위젯은 그려야 하고, 목표 위젯은 지워진 목표처럼 올해를 보여준다 */
export async function readWidgetGoals(): Promise<SavedDate[]> {
  try {
    return await readSavedDates();
  } catch (e) {
    if (e instanceof CorruptedDatesError) return [];
    throw e;
  }
}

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
  const goals = await readWidgetGoals();
  const state = JSON.stringify([
    toDateStr(new Date()),
    PixelRatio.getFontScale(),
    goals,
  ]);
  if (state === drawnState) return;
  await Promise.all(
    WIDGET_NAMES.map((widgetName) =>
      requestWidgetUpdate({
        widgetName,
        renderWidget: (info) => renderFillitWidget(info, goals),
      }),
    ),
  );
  drawnState = state;
}

export async function widgetTaskHandler({
  widgetInfo: { widgetName, widgetId },
  widgetAction,
}: WidgetTaskHandlerProps) {
  if (!WIDGET_NAMES.includes(widgetName)) return;

  switch (widgetAction) {
    case "WIDGET_ADDED":
    case "WIDGET_UPDATE":
    case "WIDGET_RESIZED": {
      const goals = await readWidgetGoals();
      // 넘겨받은 크기는 일이 접수된 때의 것이다. 그사이 크기가 바뀌면 그림이 틀보다 좁아지므로 지금 크기를 다시 읽는다
      await requestWidgetUpdateById({
        widgetName,
        widgetId,
        renderWidget: (info) => renderFillitWidget(info, goals),
      });
      break;
    }
    default:
      break;
  }
}
