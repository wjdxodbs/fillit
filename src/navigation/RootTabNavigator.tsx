import React from "react";
import type {
  LinkingOptions,
  NavigatorScreenParams,
} from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import type { DatesStackParamList } from "./DatesStackScreen";
import { DatesStackScreen } from "./DatesStackScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { GroundTabBar } from "./GroundTabBar";

type RootTabParamList = {
  Home: undefined;
  Dates: NavigatorScreenParams<DatesStackParamList>;
};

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
