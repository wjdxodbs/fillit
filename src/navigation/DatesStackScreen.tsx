import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { DatesListScreen } from "../screens/DatesListScreen";
import { DateDetailScreen } from "../screens/DateDetailScreen";

export type DatesStackParamList = {
  DatesList: undefined;
  DateDetail: { title: string; baseDate: string; targetDate: string };
};

const DatesStack = createNativeStackNavigator<DatesStackParamList>();

export function DatesStackScreen() {
  return (
    <DatesStack.Navigator
      screenOptions={{ headerShown: false, animation: "fade" }}
    >
      <DatesStack.Screen name="DatesList" component={DatesListScreen} />
      <DatesStack.Screen name="DateDetail" component={DateDetailScreen} />
    </DatesStack.Navigator>
  );
}
