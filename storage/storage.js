import AsyncStorage from '@react-native-async-storage/async-storage';

const CUSTOM_ROUTINES_KEY = '@gym_app:custom_routines';
const FAVORITES_KEY = '@gym_app:favorites';

export async function loadCustomRoutines() {
  try {
    const json = await AsyncStorage.getItem(CUSTOM_ROUTINES_KEY);
    return json ? JSON.parse(json) : [];
  } catch (e) {
    console.error('Error loading routines:', e);
    return [];
  }
}

export async function saveCustomRoutines(routines) {
  try {
    await AsyncStorage.setItem(CUSTOM_ROUTINES_KEY, JSON.stringify(routines));
  } catch (e) {
    console.error('Error saving routines:', e);
  }
}

export async function loadFavorites() {
  try {
    const json = await AsyncStorage.getItem(FAVORITES_KEY);
    return json ? JSON.parse(json) : [];
  } catch { return []; }
}

export async function saveFavorites(ids) {
  try {
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch (e) {
    console.error('Error saving favorites:', e);
  }
}
