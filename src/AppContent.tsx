import React, { useEffect, useMemo } from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { requestWidgetUpdate } from "react-native-android-widget";
import { useGoalFormStore } from "./stores/goalFormStore";
import { useGoalMenuStore } from "./stores/goalMenuStore";
import { useThemeSheetStore } from "./stores/themeSheetStore";
import { useTheme } from "./stores/themeStore";
import { setupNotificationChannel, requestNotificationPermission, requestExactAlarmPermissionIfNeeded } from "./utils/notifications";
import { getWidgetDataForConfig } from "./widgets/widgetDataHelpers";
import { renderFillitWidget } from "./widgets/widget-task-handler";
import { AddEditGoalModal } from "./components/goals/AddEditGoalModal";
import { GoalItemMenu } from "./components/goals/GoalItemMenu";
import { ThemeSheet } from "./components/home/ThemeSheet";
import { RootTabNavigator, linking } from "./navigation/RootTabNavigator";

type SheetHostProps = {
  /** 창이 덮을 앱 화면 */
  children: React.ReactNode;
};

/** 앱 화면 위에 테마 창, 목표 메뉴, 목표를 쓰는 창을 겹친다. 열려 있는 동안 뒤는 스크린 리더가 읽지 않는다 */
function SheetHost({ children }: SheetHostProps) {
  const isThemeOpen = useThemeSheetStore((state) => state.isOpen);
  const menu = useGoalMenuStore((state) => state.menu);
  const form = useGoalFormStore((state) => state.form);
  const isOpen = isThemeOpen || menu !== null || form !== null;
  return (
    <>
      {/* collapsable이 없으면 여닫을 때 화면 전체가 떼였다 붙어 Skia 그림이 깜빡일 수 있다 */}
      <View
        collapsable={false}
        style={{ flex: 1 }}
        accessibilityElementsHidden={isOpen}
        importantForAccessibility={isOpen ? "no-hide-descendants" : "auto"}
      >
        {children}
      </View>
      {isThemeOpen && <ThemeSheet />}
      {menu && <GoalItemMenu {...menu} />}
      {form && <AddEditGoalModal {...form} />}
    </>
  );
}

/** 창을 연 채 위젯을 누르면 창이 옮겨 간 화면 위에 남으므로 닫는다 */
function closeSheets() {
  useThemeSheetStore.getState().setOpen(false);
  useGoalMenuStore.getState().setMenu(null);
  useGoalFormStore.getState().setForm(null);
}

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
      onStateChange={closeSheets}
    >
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <SheetHost>
          <RootTabNavigator />
        </SheetHost>
      </View>
    </NavigationContainer>
  );
}
