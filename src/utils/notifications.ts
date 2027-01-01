import { Alert, Linking, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import type { SavedDate } from "../types";
import { parseDateStr } from "./dateUtils";
import { hasBrokenDates } from "./goalProgress";
import { showNotice } from "./showNotice";

const GOAL_CHANNEL_ID = "goal-reminders";
const REMINDER_HOUR = 9;
const OFFERED_KEY = "notification_offered";
const REMINDER_ID_SUFFIX = /_(d1|dday)$/;

export async function setupNotificationChannel() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(GOAL_CHANNEL_ID, {
      name: "목표일 알림",
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }
}

/** Android는 앱이 추가 정보와 함께 열리기만 해도 알림 응답으로 넘기므로, 목표 알림인지 확인한다 */
function isGoalReminder({ notification }: Notifications.NotificationResponse) {
  return REMINDER_ID_SUFFIX.test(notification.request.identifier);
}

/** 알림을 눌러 앱을 켰는지 확인한다. 화면이 다시 만들어질 때 또 이동하지 않도록 기록을 지운다 */
export function consumeNotificationLaunch(): boolean {
  const response = Notifications.getLastNotificationResponse();
  if (!response || !isGoalReminder(response)) return false;
  Notifications.clearLastNotificationResponse();
  return true;
}

/** 앱이 켜져 있는 동안 알림을 누르면 부른다. 돌려주는 함수로 해제한다 */
export function subscribeNotificationTap(onTap: () => void): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      if (!isGoalReminder(response)) return;
      onTap();
      Notifications.clearLastNotificationResponse();
    },
  );
  return () => subscription.remove();
}

export async function requestNotificationPermission(): Promise<void> {
  // Android는 허용했거나 더 물을 수 없을 때도 요청하면 빈 권한 화면을 띄워 앱을 잠깐 멈춘다
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (granted || !canAskAgain) return;
  await Notifications.requestPermissionsAsync();
}

export async function areNotificationsOn(): Promise<boolean> {
  const [{ granted }, channel] = await Promise.all([
    Notifications.getPermissionsAsync(),
    Notifications.getNotificationChannelAsync(GOAL_CHANNEL_ID),
  ]);
  // 폰 설정에서 "목표일 알림"만 꺼 둘 수도 있다
  return granted && channel?.importance !== AndroidImportance.NONE;
}

/** 권한 창을 띄우고, 더는 뜨지 않으면 폰의 앱 설정을 연다 */
export async function showNotificationSettings(): Promise<void> {
  try {
    const before = await Notifications.getPermissionsAsync();
    if (!before.granted) {
      // 창을 그냥 닫았거나 백업에서 복원했으면 canAskAgain이 false여도 창이 뜬다
      const after = await Notifications.requestPermissionsAsync();
      if (after.granted || before.canAskAgain || after.canAskAgain) return;
    }
    await Linking.openSettings();
  } catch {
    showNotice(
      "설정을 열지 못했어요",
      "폰의 설정에서 Fillit의 알림을 켜 주세요.",
    );
  }
}

/** 알림이 꺼진 채 목표를 저장하면 알림이 오지 않는다고 한 번만 알린다 */
export async function offerNotifications(): Promise<void> {
  try {
    if (await areNotificationsOn()) return;
    if (await AsyncStorage.getItem(OFFERED_KEY)) return;
    await AsyncStorage.setItem(OFFERED_KEY, "1");
  } catch {
    // 안내하지 못해도 목표는 저장됐고, 앱 정보에서 알림이 꺼진 것을 볼 수 있다
    return;
  }
  Alert.alert(
    "알림이 꺼져 있어요",
    "알림을 켜면 목표일 하루 전과 당일 아침 9시쯤에 알려요.",
    [
      { text: "다음에", style: "cancel" },
      { text: "알림 켜기", onPress: showNotificationSettings },
    ],
    // 안드로이드의 뒤로 가기로 닫히게 한다
    { cancelable: true },
  );
}

async function syncReminder(
  identifier: string,
  date: Date,
  content: Notifications.NotificationContentInput,
  scheduled: Notifications.NotificationRequest[],
): Promise<void> {
  if (date > new Date()) {
    // 같은 identifier로 걸면 이전 예약을 덮어쓴다
    await Notifications.scheduleNotificationAsync({
      identifier,
      content,
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: GOAL_CHANNEL_ID,
      },
    });
    return;
  }
  // Android는 9시가 지나서 보내기도 하므로, 아직 기다리는 오늘 알림은 두고 날짜가 다른 예약만 지운다
  const pending = scheduled.find((n) => n.identifier === identifier);
  if (!pending) return;
  const { trigger } = pending;
  const isSameDate =
    trigger !== null && "value" in trigger && trigger.value === date.getTime();
  if (!isSameDate) {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  }
}

async function syncGoalReminders(
  goal: SavedDate,
  scheduled: Notifications.NotificationRequest[],
): Promise<void> {
  const { year, month, day } = parseDateStr(goal.targetDate);
  await Promise.all([
    syncReminder(
      goal.id + "_d1",
      new Date(year, month, day - 1, REMINDER_HOUR),
      {
        title: goal.title,
        body: "내일이 목표일이에요",
      },
      scheduled,
    ),
    syncReminder(
      goal.id + "_dday",
      new Date(year, month, day, REMINDER_HOUR),
      {
        title: goal.title,
        body: "오늘이 목표일이에요",
      },
      scheduled,
    ),
  ]);
}

let lastReschedule: Promise<void> = Promise.resolve();

/** 목표마다 알림을 걸고, 지워졌거나 날짜가 깨진 목표의 알림은 이미 온 것까지 없앤다 */
export function rescheduleAllReminders(goals: SavedDate[]): Promise<void> {
  // 앞의 예약이 끝나기 전에 시작하면 그사이 지운 목표의 알림이 남을 수 있어 차례로 한다
  lastReschedule = lastReschedule
    // 앞의 실패는 그때 부른 쪽이 받았다
    .catch(() => {})
    .then(() => syncAllReminders(goals));
  return lastReschedule;
}

async function syncAllReminders(goals: SavedDate[]): Promise<void> {
  const [scheduled, presented] = await Promise.all([
    Notifications.getAllScheduledNotificationsAsync(),
    // 이미 온 알림을 읽지 못해도 예약은 건다
    Notifications.getPresentedNotificationsAsync().catch(() => []),
  ]);
  const datedGoals = goals.filter((goal) => !hasBrokenDates(goal));
  const goalIds = new Set(datedGoals.map((goal) => goal.id));
  const isOfRemovedGoal = (id: string) =>
    REMINDER_ID_SUFFIX.test(id) &&
    !goalIds.has(id.replace(REMINDER_ID_SUFFIX, ""));
  // 하나를 지우지 못해도 나머지는 지우고 건다. 다음에 앱을 켤 때 다시 지운다
  const ignoreFailure = () => {};
  await Promise.all([
    ...scheduled
      .map((n) => n.identifier)
      .filter(isOfRemovedGoal)
      .map((id) =>
        Notifications.cancelScheduledNotificationAsync(id).catch(ignoreFailure),
      ),
    ...presented
      .map((n) => n.request.identifier)
      .filter(isOfRemovedGoal)
      .map((id) =>
        Notifications.dismissNotificationAsync(id).catch(ignoreFailure),
      ),
    ...datedGoals.map((goal) => syncGoalReminders(goal, scheduled)),
  ]);
}
