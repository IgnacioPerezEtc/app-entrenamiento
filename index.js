import { registerRootComponent } from 'expo';
import notifee, { EventType } from '@notifee/react-native';
import { clearWorkoutSession } from './storage/workoutSession';
import App from './App';

notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type !== EventType.ACTION_PRESS) return;
  if (detail.pressAction?.id === 'exit-workout') {
    await clearWorkoutSession();
    await notifee.cancelAllNotifications();
  }
});

registerRootComponent(App);
