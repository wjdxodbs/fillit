import React, { useEffect, useMemo } from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { requestWidgetUpdate } from "react-native-android-widget";
import { useThemeSheetStore } from "./stores/themeSheetStore";
import { useTheme } from "./stores/themeStore";
import { setupNotificationChannel, requestNotificationPermission, requestExactAlarmPermissionIfNeeded } from "./utils/notifications";
import { getWidgetDataForConfig } from "./widgets/widgetDataHelpers";
import { renderFillitWidget } from "./widgets/widget-task-handler";
import { ThemeSheetHost } from "./components/home/ThemeSheet";
import { RootTabNavigator, linking } from "./navigation/RootTabNavigator";

export function AppContent() {
  const { theme, isDark } = useTheme();

  const appNavTheme = useMemo(
    () => ({
      ...DefaultTheme,
      dark: isDark,
      colors: {
        ...DefaultTheme.colors,
        primary: theme.grassFilled,
        background: theme.background,
        card: theme.backgroundSecondary,
        text: theme.text,
        border: theme.border,
        notification: theme.grassFilled,
      },
    }),
    [theme, isDark],
  );

  useEffect(() => {
    setupNotificationChannel()
      .then(() => requestNotificationPermission())
      .then((granted) => { if (granted) requestExactAlarmPermissionIfNeeded(); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (process.env.EXPO_OS === "android") {
      requestWidgetUpdate({
        widgetName: "FillitGrass",
        renderWidget: async (widgetInfo) => {
          const data = await getWidgetDataForConfig(widgetInfo.widgetId);
          return renderFillitWidget(data);
        },
      }).catch(() => {
        // 위젯이 없으면 무시
      });
    }
  }, []);

  return (
    <NavigationContainer
      theme={appNavTheme}
      linking={linking}
      // 테마 창을 연 채 위젯으로 목표를 열면 창이 그 화면 위에 남으므로 닫는다
      onStateChange={() => useThemeSheetStore.getState().setOpen(false)}
    >
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <ThemeSheetHost>
          <RootTabNavigator />
        </ThemeSheetHost>
      </View>
    </NavigationContainer>
  );
}
