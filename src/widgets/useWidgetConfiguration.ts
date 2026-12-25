import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, BackHandler } from "react-native";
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

  // 화면이 닫힌 뒤에 또 끝내면 그 뒤의 앱 화면이 닫힐 수 있다
  const lockedRef = useRef(false);

  const cancel = useCallback(() => {
    if (lockedRef.current) return;
    lockedRef.current = true;
    setResult("cancel");
  }, [setResult]);

  // 앱이 켜져 있으면 이 화면에서 누른 뒤로 가기를 뒤에 있는 앱의 내비게이션이 먼저 받는다
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        cancel();
        return true;
      },
    );
    return () => subscription.remove();
  }, [cancel]);

  const finishWith = async (config: WidgetConfig) => {
    if (lockedRef.current) return;
    lockedRef.current = true;
    const key = widgetConfigKey(widgetId);
    // 고른 것을 저장하기 전에는 undefined
    let previous: string | null | undefined;
    try {
      // 먼저 읽어야 실패했을 때 고른 것만 저장되지 않는다
      const goals = await readSavedDates();
      previous = await AsyncStorage.getItem(key);
      await AsyncStorage.setItem(key, JSON.stringify(config));
      await requestWidgetUpdateById({
        widgetName: WIDGET_NAME,
        widgetId,
        renderWidget: (info) => renderFillitWidget(info, goals),
      });
    } catch {
      // 그리다 실패했으면 다음에 그릴 때 고른 것이 나타나지 않게 되돌린다
      if (previous !== undefined) {
        await (
          previous === null
            ? AsyncStorage.removeItem(key)
            : AsyncStorage.setItem(key, previous)
        ).catch(() => {
          // 되돌리지 못해도 아래에서 실패를 알린다
        });
      }
      lockedRef.current = false;
      Alert.alert("위젯을 설정하지 못했어요", "잠시 뒤에 다시 골라 주세요.");
      return;
    }
    setResult("ok");
  };

  return { current, finishWith, cancel };
}
