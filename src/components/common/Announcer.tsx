import { useEffect } from "react";
import { AccessibilityInfo, StyleSheet, Text } from "react-native";
import { create } from "zustand";

/** 문장을 비울 때까지의 시간. 스크린 리더는 화면의 글자를 읽어 가므로, 폰이 느려 늦게 와도 남아 있게 한다 */
const CLEAR_DELAY_MS = 10000;

const useAnnouncement = create<{ message: string }>()(() => ({ message: "" }));

/** 화면에 글자로 나타나지 않는 변화를 스크린 리더에 알린다 */
export function announce(message: string) {
  // Android 16부터 스크린 리더가 announceForAccessibility를 무시할 수 있다. 대신 바뀐 글자를 읽게 한다
  if (process.env.EXPO_OS === "android") {
    // 비우기 전에 같은 문장이 또 오면 띄어쓰기를 붙여, 글자가 바뀐 것으로 알게 한다
    useAnnouncement.setState((current) => ({
      message: current.message === message ? `${message} ` : message,
    }));
  } else AccessibilityInfo.announceForAccessibility(message);
}

/** announce가 넘긴 문장을 잠깐 담는 보이지 않는 글자. 시트에 가려지지 않는 AppContent에 하나만 둔다 */
export function Announcer() {
  const { message } = useAnnouncement();

  // 남겨 두면 스크린 리더로 화면을 훑을 때 걸린다
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(
      () => useAnnouncement.setState({ message: "" }),
      CLEAR_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <Text accessibilityLiveRegion="polite" style={styles.hidden}>
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  // opacity를 0으로 하면 Android가 없는 글자로 보아 읽지 않는다
  hidden: {
    position: "absolute",
    width: 1,
    height: 1,
    color: "transparent",
  },
});
