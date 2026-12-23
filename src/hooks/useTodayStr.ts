import { useState, useCallback, useEffect } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { toDateStr } from "../utils/dateUtils";

/** 오늘 날짜 문자열(YYYY-MM-DD). 포커스될 때, 앱으로 돌아올 때, 자정에 갱신한다. */
export function useTodayStr(): string {
  const [todayStr, setTodayStr] = useState(() => toDateStr(new Date()));
  useFocusEffect(
    useCallback(() => {
      setTodayStr(toDateStr(new Date()));
    }, [])
  );
  useEffect(() => {
    let midnightTimer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      const now = new Date();
      setTodayStr(toDateStr(now));
      const midnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      );
      clearTimeout(midnightTimer);
      midnightTimer = setTimeout(refresh, midnight.getTime() - now.getTime());
    };
    refresh();
    // 앱이 뒤에 있는 동안에는 타이머가 늦어질 수 있어 돌아올 때 다시 맞춘다
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      clearTimeout(midnightTimer);
      subscription.remove();
    };
  }, []);
  return todayStr;
}
