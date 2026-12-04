import { Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

function toBase64(str) {
  return btoa(
    encodeURIComponent(str).replace(
      /%([0-9A-F]{2})/g,
      (_, p1) => String.fromCharCode(parseInt(p1, 16))
    )
  );
}

function fromBase64(b64) {
  return decodeURIComponent(
    atob(b64)
      .split('')
      .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
  );
}

export function buildShareUrl(routine) {
  const payload = {
    name: routine.name,
    exercises: routine.exercises.map(({ name, sets, reps }) => ({ name, sets, reps })),
  };
  return 'http://rutinapp.app/share?r=' + toBase64(JSON.stringify(payload));
}

export function parseShareUrl(url) {
  try {
    if (!url?.includes('rutinapp')) return null;
    const match = url.match(/[?&]r=([^&\s]+)/);
    if (!match) return null;
    return JSON.parse(fromBase64(match[1]));
  } catch {
    return null;
  }
}

export function shareRoutine(routine) {
  const url = buildShareUrl(routine);
  return Share.share({ message: url });
}

export async function copyRoutineLink(routine) {
  const url = buildShareUrl(routine);
  await Clipboard.setStringAsync(url);
}
