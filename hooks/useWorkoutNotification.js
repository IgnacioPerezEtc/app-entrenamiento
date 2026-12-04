import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { formatDuration } from './useSessionTimer';
import notifee, {
  AndroidImportance,
  AndroidVisibility,
  EventType,
  TriggerType,
} from '@notifee/react-native';

const STICKY_ID = 'workout-live';
const ALERT_ID = 'rest-end-alert';
const ACTIVE_CHANNEL = 'workout-active';
const ALERT_CHANNEL = 'workout-alert';
const ACCENT = '#22D3EE';

async function setupChannels() {
  await notifee.createChannel({
    id: ACTIVE_CHANNEL,
    name: 'Rutina en curso',
    importance: AndroidImportance.LOW,
    vibration: false,
    badge: false,
    visibility: AndroidVisibility.PUBLIC,
  });
  await notifee.createChannel({
    id: ALERT_CHANNEL,
    name: 'Fin de descanso',
    importance: AndroidImportance.HIGH,
    vibration: true,
    badge: false,
    visibility: AndroidVisibility.PUBLIC,
  });
}

export async function dismissWorkoutNotification() {
  if (Platform.OS !== 'android') return;
  await Promise.all([
    notifee.cancelNotification(STICKY_ID).catch(() => {}),
    notifee.cancelNotification(ALERT_ID).catch(() => {}),
  ]);
}

export default function useWorkoutNotification({
  routineName,
  exerciseName,
  currentSet,
  totalSets,
  isResting,
  restTime,
  isComplete,
  sessionLoaded,
  reps,
  nextExerciseName,
  sessionStartedAt,
  elapsedSeconds,
  onNextStep,
  onExit,
}) {
  const [hasPermission, setHasPermission] = useState(false);

  // Canal setup + pedido de permisos al montar
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    (async () => {
      await setupChannels();
      const settings = await notifee.requestPermission();
      setHasPermission(settings.authorizationStatus >= 1);
    })();

    return () => {
      dismissWorkoutNotification();
    };
  }, []);

  // Manejo de acciones de notificación cuando la app está en primer plano
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const unsub = notifee.onForegroundEvent(({ type, detail }) => {
      if (type !== EventType.ACTION_PRESS) return;
      if (detail.pressAction?.id === 'next-step') {
        onNextStep?.();
      } else if (detail.pressAction?.id === 'exit-workout') {
        dismissWorkoutNotification();
        onExit?.();
      }
    });

    return unsub;
  }, [onNextStep, onExit]);

  // Notificación sticky: se actualiza cada vez que cambia el estado del workout
  useEffect(() => {
    if (Platform.OS !== 'android' || !hasPermission || !sessionLoaded) return;

    if (isComplete) {
      dismissWorkoutNotification();
      return;
    }

    const title = isResting
      ? `Descanso - ${formatDuration(restTime)}`
      : `Sesión en curso - ${formatDuration(elapsedSeconds)}`;
    const body = isResting
      ? `Preparate para: ${nextExerciseName || exerciseName}`
      : `${exerciseName} · SET ${currentSet}/${totalSets} · ${reps} reps`;

    notifee.displayNotification({
      id: STICKY_ID,
      title,
      body,
      android: {
        channelId: ACTIVE_CHANNEL,
        ongoing: true,
        color: ACCENT,
        smallIcon: 'notification_icon',
        pressAction: { id: 'default', launchActivity: 'default' },
        actions: [
          {
            title: 'Completar serie',
            pressAction: { id: 'next-step', launchActivity: 'default' },
          },
          {
            title: 'Salir',
            pressAction: { id: 'exit-workout', launchActivity: 'default' },
          },
        ],
      },
    }).catch(() => {});
  }, [
    hasPermission,
    sessionLoaded,
    exerciseName,
    currentSet,
    totalSets,
    isResting,
    isComplete,
    reps,
    nextExerciseName,
    routineName,
    elapsedSeconds,
    restTime,
  ]);

  // Alerta de fin de descanso: se programa cuando empieza el descanso, se cancela cuando termina
  useEffect(() => {
    if (Platform.OS !== 'android' || !hasPermission) return;

    if (!isResting || isComplete) {
      notifee.cancelNotification(ALERT_ID).catch(() => {});
      return;
    }

    notifee.createTriggerNotification(
      {
        id: ALERT_ID,
        title: '¡Hora de entrenar!',
        body: `Siguiente: ${nextExerciseName || exerciseName}`,
        android: {
          channelId: ALERT_CHANNEL,
          importance: AndroidImportance.HIGH,
          pressAction: { id: 'default', launchActivity: 'default' },
          vibrationPattern: [100, 400, 200, 400],
        },
      },
      {
        type: TriggerType.TIMESTAMP,
        timestamp: Date.now() + restTime * 1000,
        alarmManager: { allowWhileIdle: true },
      }
    ).catch(() => {});
  // restTime excluded: captured at rest-start (full value). Re-scheduling each tick would be wrong.
  }, [isResting, hasPermission, isComplete]);
}
