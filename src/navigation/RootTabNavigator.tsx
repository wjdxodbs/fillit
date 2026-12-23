import React from "react";
import { Linking } from "react-native";
import type {
  LinkingOptions,
  NavigatorScreenParams,
} from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import type { DatesStackParamList } from "./DatesStackScreen";
import { DatesStackScreen } from "./DatesStackScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { GroundTabBar } from "./GroundTabBar";
import {
  consumeNotificationLaunch,
  subscribeNotificationTap,
} from "../utils/notifications";

type RootTabParamList = {
  Home: undefined;
  Dates: NavigatorScreenParams<DatesStackParamList>;
};

// 알림은 모두 목표 알림이라 누르면 목표 목록을 연다
const NOTIFICATION_URL = "fillit://DatesList";

const Tab = createBottomTabNavigator<RootTabParamList>();

export const linking: LinkingOptions<RootTabParamList> = {
  prefixes: ["fillit://"],
  config: {
    screens: {
      Home: "Home",
      Dates: {
        screens: {
          // 다시 그려지기 전의 목표 위젯은 없어진 상세 화면의 주소를 연다
          DatesList: { path: "DatesList", alias: ["DateDetail"] },
        },
      },
    },
  },
  getInitialURL: () =>
    consumeNotificationLaunch() ? NOTIFICATION_URL : Linking.getInitialURL(),
  subscribe: (listener) => {
    const linkSubscription = Linking.addEventListener("url", ({ url }) =>
      listener(url),
    );
    const unsubscribeTap = subscribeNotificationTap(() =>
      listener(NOTIFICATION_URL),
    );
    return () => {
      linkSubscription.remove();
      unsubscribeTap();
    };
  },
};

export function RootTabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <GroundTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Dates" component={DatesStackScreen} />
    </Tab.Navigator>
  );
}
