import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CHANNEL_ID = 'pet-tasks-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function buildScheduledDate(dayKey, timeHHMM) {
  if (!dayKey || !timeHHMM || !/^\d{2}:\d{2}$/.test(timeHHMM)) return null;
  const [y, m, d] = dayKey.split('-').map(Number);
  const [hh, mm] = timeHHMM.split(':').map(Number);
  if (!y || !m || !d) return null;

  const target = new Date(y, m - 1, d, hh, mm, 0, 0);
  if (Number.isNaN(target.getTime())) return null;
  if (target.getTime() <= Date.now()) return null;
  return target;
}

export async function ensureNotificationPermissions() {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Lembretes de tarefas',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (current.granted || current.iosStatus === Notifications.IosAuthorizationStatus.PROVISIONAL) {
    return true;
  }

  const requested = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true,
    },
  });

  return Boolean(
    requested.granted || requested.iosStatus === Notifications.IosAuthorizationStatus.PROVISIONAL
  );
}

export async function scheduleTaskNotification({ title, day, time, petName }) {
  const triggerDate = buildScheduledDate(day, time);
  if (!triggerDate) return null;

  const allowed = await ensureNotificationPermissions();
  if (!allowed) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title: petName ? `${petName} lembra:` : 'Lembrete de tarefa',
      body: `${title} (${time})`,
      sound: true,
      ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
    },
  });
}

export async function cancelTaskNotification(notificationId) {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // ignora se já disparou ou já foi removida
  }
}