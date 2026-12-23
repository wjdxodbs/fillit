import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import type { SavedDate } from "../types";
import { parseDateStr } from "./dateUtils";

const GOAL_CHANNEL_ID = "goal-reminders";
const REMINDER_HOUR = 9;
const REMINDER_ID_SUFFIX = /_(d1|dday)$/;

export async function setupNotificationChannel() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(GOAL_CHANNEL_ID, {
      name: "목표일 알림",
      importance: Notifications.AndroidImportance.HIGH,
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
  await Notifications.requestPermissionsAsync();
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
        title: "목표일이 내일이에요!",
        body: `'${goal.title}' 목표일이 내일입니다.`,
      },
      scheduled,
    ),
    syncReminder(
      goal.id + "_dday",
      new Date(year, month, day, REMINDER_HOUR),
      {
        title: "오늘이 목표일이에요!",
        body: `'${goal.title}' 목표일 당일입니다.`,
      },
      scheduled,
    ),
  ]);
}

export async function scheduleGoalReminder(goal: SavedDate): Promise<void> {
  await syncGoalReminders(
    goal,
    await Notifications.getAllScheduledNotificationsAsync(),
  );
}

export async function cancelGoalReminder(goalId: string): Promise<void> {
  await Promise.all([
    Notifications.cancelScheduledNotificationAsync(goalId + "_d1").catch(
      () => {},
    ),
    Notifications.cancelScheduledNotificationAsync(goalId + "_dday").catch(
      () => {},
    ),
  ]);
}

export async function rescheduleAllReminders(
  goals: SavedDate[],
): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const goalIds = new Set(goals.map((goal) => goal.id));
  const removedGoalReminderIds = scheduled
    .map((n) => n.identifier)
    .filter(
      (id) =>
        REMINDER_ID_SUFFIX.test(id) &&
        !goalIds.has(id.replace(REMINDER_ID_SUFFIX, "")),
    );
  await Promise.all([
    ...removedGoalReminderIds.map((id) =>
      Notifications.cancelScheduledNotificationAsync(id).catch(() => {}),
    ),
    ...goals.map((goal) => syncGoalReminders(goal, scheduled)),
  ]);
}
