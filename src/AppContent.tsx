import React, { useEffect, useMemo } from "react";
import { View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { requestWidgetUpdate } from "react-native-android-widget";
import { useJuaFont } from "./hooks/useJuaFont";
import { useGoalFormStore } from "./stores/goalFormStore";
import { useGoalMenuStore } from "./stores/goalMenuStore";
import { useThemeSheetStore } from "./stores/themeSheetStore";
import { useTheme } from "./stores/themeStore";
import { setupNotificationChannel, requestNotificationPermission } from "./utils/notifications";
import { getWidgetDataForConfig } from "./widgets/widgetDataHelpers";
import { renderFillitWidget } from "./widgets/widget-task-handler";
import { AddEditGoalModal } from "./components/goals/AddEditGoalModal";
import { GoalItemMenu } from "./components/goals/GoalItemMenu";
import { ThemeSheet } from "./components/home/ThemeSheet";
import { RootTabNavigator, linking } from "./navigation/RootTabNavigator";

// 첫 화면이 준비될 때까지 스플래시를 둔다. NavigationContainer의 onReady에서 닫는다
SplashScreen.preventAutoHideAsync();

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

/**
 * 창을 연 채 위젯이나 알림을 누르면 창이 옮겨 간 화면 위에 남으므로 닫는다.
 * 목표를 쓰는 창은 쓰던 내용이 사라지므로 그대로 둔다
 */
function closeSheets() {
  useThemeSheetStore.getState().setOpen(false);
  useGoalMenuStore.getState().setMenu(null);
}

/** 스플래시를 닫고 알림 권한을 묻는다. 권한 창이 먼저 뜨면 앱이 멈춰서 스플래시가 창 뒤에 남는다 */
function handleReady() {
  // 바로 닫으면 화면이 올라오기 전의 흰 창이 보일 수 있어 다음 프레임까지 기다린다
  requestAnimationFrame(() => {
    SplashScreen.hide();
    setupNotificationChannel()
      .then(() => requestNotificationPermission())
      .catch(() => {});
  });
}

export function AppContent() {
  const { theme, isDark } = useTheme();
  const isFontReady = useJuaFont();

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

  // 먼저 그린 글자는 글꼴이 준비돼도 바뀌지 않는다. 그동안은 스플래시가 화면을 덮고 있다
  if (!isFontReady) return null;

  return (
    <NavigationContainer
      theme={appNavTheme}
      linking={linking}
      onReady={handleReady}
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
