import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { DatesListScreen } from "../screens/DatesListScreen";

export type DatesStackParamList = {
  DatesList: undefined;
};

const DatesStack = createNativeStackNavigator<DatesStackParamList>();

export function DatesStackScreen() {
  return (
    <DatesStack.Navigator screenOptions={{ headerShown: false }}>
      <DatesStack.Screen name="DatesList" component={DatesListScreen} />
    </DatesStack.Navigator>
  );
}
