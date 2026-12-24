import { useEffect, useState } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  requestWidgetUpdateById,
  type WidgetConfigurationScreenProps,
} from "react-native-android-widget";
import { readSavedDates } from "../utils/savedDatesStorage";
import { WIDGET_NAME, renderFillitWidget } from "./widget-task-handler";
import {
  readWidgetConfig,
  widgetConfigKey,
  type WidgetConfig,
} from "./widget-config";

type Props = Pick<WidgetConfigurationScreenProps, "widgetInfo" | "setResult">;

export function useWidgetConfiguration({ widgetInfo, setResult }: Props) {
  const { widgetId } = widgetInfo;
  // 읽기 전에는 undefined, 처음 놓는 위젯이면 null
  const [current, setCurrent] = useState<WidgetConfig | null>();

  useEffect(() => {
    readWidgetConfig(widgetId)
      // 지금 무엇을 보여주는지 표시하지 못할 뿐 고를 수는 있다
      .catch(() => null)
      .then(setCurrent);
  }, [widgetId]);

  const finishWith = async (config: WidgetConfig) => {
    try {
      // 먼저 읽어야 실패했을 때 고른 것만 저장되지 않는다
      const goals = await readSavedDates();
      await AsyncStorage.setItem(
        widgetConfigKey(widgetId),
        JSON.stringify(config),
      );
      await requestWidgetUpdateById({
        widgetName: WIDGET_NAME,
        widgetId,
        renderWidget: (info) => renderFillitWidget(info, goals),
      });
    } catch {
      Alert.alert("위젯을 설정하지 못했어요", "잠시 뒤에 다시 골라 주세요.");
      return;
    }
    setResult("ok");
  };

  return { current, finishWith };
}
