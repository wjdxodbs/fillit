import React from "react";
import { getFocusedRouteNameFromRoute } from "@react-navigation/native";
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
        initialRouteName: "DatesList",
        screens: {
          DatesList: "DatesList",
          DateDetail: {
            path: "DateDetail",
            parse: {
              title: String,
              baseDate: String,
              targetDate: String,
            },
          },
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
      <Tab.Screen
        name="Dates"
        component={DatesStackScreen}
        options={({ route }) => ({
          tabBarStyle:
            getFocusedRouteNameFromRoute(route) === "DateDetail"
              ? { display: "none" }
              : undefined,
        })}
      />
    </Tab.Navigator>
  );
}
