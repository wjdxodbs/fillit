import AsyncStorage from "@react-native-async-storage/async-storage";

/** 위젯별로 저장하는 설정 키 */
export function widgetConfigKey(widgetId: number): string {
  return `widget_config_${widgetId}`;
}

/** 목표는 id만 둔다. 예전 설정에 남아 있는 제목과 날짜는 앱에서 고치면 달라지므로 쓰지 않는다 */
export type WidgetConfig = { mode: "year" } | { mode: "date"; id: string };

export async function readWidgetConfig(widgetId: number): Promise<WidgetConfig | null> {
  const raw = await AsyncStorage.getItem(widgetConfigKey(widgetId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as WidgetConfig;
  } catch {
    return null;
  }
}
