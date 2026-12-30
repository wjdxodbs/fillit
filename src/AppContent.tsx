import React, { useEffect, useMemo } from "react";
import { AppState, View } from "react-native";
import { isRunningInExpoGo } from "expo";
import { NavigationBar } from "expo-navigation-bar";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { useJuaFont } from "./hooks/useJuaFont";
import { useSheetStore } from "./stores/sheetStore";
import { useTheme } from "./stores/themeStore";
import {
  requestNotificationPermission,
  rescheduleAllReminders,
  setupNotificationChannel,
} from "./utils/notifications";
import { readSavedDates } from "./utils/savedDatesStorage";
import { updateFillitWidgets } from "./widgets/widget-task-handler";
import { Announcer } from "./components/common/Announcer";
import { AddEditGoalModal } from "./components/goals/AddEditGoalModal";
import { GoalItemMenu } from "./components/goals/GoalItemMenu";
import { AppInfoSheet } from "./components/home/AppInfoSheet";
import { ThemeSheet } from "./components/home/ThemeSheet";
import { RootTabNavigator, linking } from "./navigation/RootTabNavigator";

// 첫 화면이 준비될 때까지 스플래시를 둔다. NavigationContainer의 onReady에서 닫는다
SplashScreen.preventAutoHideAsync();
// Android의 기본값(400ms)이면 정원이 차오르는 앞부분이 사라지는 로고에 가린다. Expo Go에서는 쓸 수 없어 경고가 뜬다
if (!isRunningInExpoGo()) SplashScreen.setOptions({ duration: 150 });

type SheetHostProps = {
  /** 창이 덮을 앱 화면 */
  children: React.ReactNode;
};

/** 앱 화면 위에 테마 창, 앱 정보, 목표 메뉴, 목표를 쓰는 창을 겹친다. 열려 있는 동안 뒤는 스크린 리더가 읽지 않는다 */
function SheetHost({ children }: SheetHostProps) {
  const { isThemeOpen, isInfoOpen, menu, form } = useSheetStore();
  const isOpen = isThemeOpen || isInfoOpen || menu !== null || form !== null;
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
      {/* 창 뒤의 어두운 막에 시계와 배터리가 묻히지 않게 한다 */}
      {isOpen && <StatusBar style="light" />}
      {isThemeOpen && <ThemeSheet />}
      {isInfoOpen && <AppInfoSheet />}
      {menu && <GoalItemMenu {...menu} />}
      {form && <AddEditGoalModal {...form} />}
      <Announcer />
    </>
  );
}

/**
 * 창을 연 채 위젯이나 알림을 누르면 창이 옮겨 간 화면 위에 남으므로 닫는다.
 * 목표를 쓰는 창은 쓰던 내용이 사라지므로 그대로 둔다
 */
function closeSheets() {
  useSheetStore.setState({ isThemeOpen: false, isInfoOpen: false, menu: null });
}

/** 알림 권한을 묻고 알림을 다시 건다. 앱을 강제로 멈추거나 시간대를 바꾸면 예약이 지워지거나 어긋나므로 켤 때마다 한다 */
async function prepareReminders() {
  try {
    await setupNotificationChannel();
    await requestNotificationPermission();
  } catch {
    // 전에 만든 채널과 허용한 권한은 남아 있으므로 알림은 이어서 건다. 앱을 켤 때 다시 시도한다
  }
  try {
    await rescheduleAllReminders(await readSavedDates());
  } catch {
    // 걸어 둔 예약은 그대로다. 목표를 읽지 못한 것은 목표 화면에서 알린다
  }
}

/** 스플래시를 닫고 알림을 준비한다. 권한 창이 먼저 뜨면 앱이 멈춰서 스플래시가 창 뒤에 남는다 */
function handleReady() {
  // 바로 닫으면 화면이 올라오기 전의 흰 창이 보일 수 있어 다음 프레임까지 기다린다
  requestAnimationFrame(() => {
    SplashScreen.hide();
    prepareReminders();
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
        background: theme.background,
      },
    }),
    [theme, isDark],
  );

  // 위젯은 앱을 떠날 때 그린다. 앱을 켤 때나 쓰는 동안 그리면 그만큼 화면이 멈춘다
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "background") return;
      updateFillitWidgets().catch(() => {
        // 그리지 못하면 이전 그림이 남고 자정에 다시 그린다. Expo Go에는 위젯이 없다
      });
    });
    return () => subscription.remove();
  }, []);

  // 화면이 새로 만들어지면(언어나 화면 크기 설정 변경) 남은 창이 사라진 목록에 저장해 목표가 지워지므로 함께 닫는다
  useEffect(
    () => () => {
      closeSheets();
      useSheetStore.setState({ form: null });
    },
    [],
  );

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
      {/* Android 9 이하는 네이티브 설정의 버튼 색을 React Native가 어둡게 바꿔 흙에 묻힌다 */}
      <NavigationBar style="light" />
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <SheetHost>
          <RootTabNavigator />
        </SheetHost>
      </View>
    </NavigationContainer>
  );
}
