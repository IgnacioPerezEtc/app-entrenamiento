import AsyncStorage from '@react-native-async-storage/async-storage';

const SESSION_KEY = '@gym_app:active_session';
// Sessions older than 4 hours are discarded
const MAX_SESSION_AGE_MS = 4 * 60 * 60 * 1000;

export async function saveWorkoutSession(session) {
  try {
    await AsyncStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ ...session, savedAt: Date.now() })
    );
  } catch (e) {
    console.error('Error saving session:', e);
  }
}

export async function loadWorkoutSession() {
  try {
    const json = await AsyncStorage.getItem(SESSION_KEY);
    if (!json) return null;
    const session = JSON.parse(json);
    if (Date.now() - session.savedAt > MAX_SESSION_AGE_MS) {
      await clearWorkoutSession();
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export async function clearWorkoutSession() {
  try {
    await AsyncStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}
