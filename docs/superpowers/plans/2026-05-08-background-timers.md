# Background Timers & Live Notification — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reemplazar `expo-notifications` con `@notifee/react-native` en el hook de notificaciones para mostrar un cronómetro nativo de Android con el tiempo de sesión transcurrido y enviar una alerta con vibración cuando termina el descanso mientras la app está en background.

**Architecture:** 5 archivos modificados/creados. Se crea `index.js` como nuevo entry point para registrar el background event handler de notifee antes de que React monte. `useWorkoutNotification.js` se reescribe completamente con la API de notifee. `WorkoutScreen.js` recibe un nuevo prop `sessionStartedAt` pasado al hook. `app.json` recibe el plugin de notifee. La lógica de auto-avance al volver del background (`AppState` + `finishRest`) no cambia.

**Tech Stack:** `@notifee/react-native` v9+ (API nativa Android — canales, triggers, cronómetro), EAS Build (requerido para módulos nativos), AsyncStorage (ya existente).

---

### Task 1: Instalar @notifee/react-native y crear index.js

**Files:**
- Modify: `package.json`
- Create: `index.js`

- [ ] **Step 1: Instalar el paquete**

```bash
npx expo install @notifee/react-native
```

Resultado esperado: `@notifee/react-native` aparece en `dependencies` de `package.json`.

- [ ] **Step 2: Cambiar el entry point en package.json**

En `package.json`, cambiar la línea:
```json
"main": "node_modules/expo/AppEntry.js",
```
por:
```json
"main": "index.js",
```

- [ ] **Step 3: Crear `index.js` en la raíz del proyecto**

Crear el archivo `index.js`:

```javascript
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
```

Este handler corre en un proceso JS de background cuando el usuario toca "Salir" en la notificación con la app minimizada. Limpia la sesión guardada y cancela todas las notificaciones para que al volver a abrir la app aparezca el Home.

- [ ] **Step 4: Commit**

```bash
git add index.js package.json
git commit -m "feat: add notifee dependency and background event entry point"
```

---

### Task 2: Agregar el plugin de notifee en app.json

**Files:**
- Modify: `app.json`

- [ ] **Step 1: Agregar `"@notifee/react-native"` al array de plugins**

En `app.json`, el array `"plugins"` completo debe quedar así:

```json
"plugins": [
  "expo-audio",
  [
    "expo-notifications",
    {
      "icon": "./assets/notification-icon.png",
      "color": "#00D87A",
      "defaultChannel": "workout-active"
    }
  ],
  [
    "expo-navigation-bar",
    {
      "visibility": "sticky-immersive"
    }
  ],
  "@notifee/react-native"
]
```

El plugin de `expo-notifications` se mantiene porque provee el ícono de notificación. El plugin de `@notifee/react-native` actualiza el `AndroidManifest.xml` con los permisos necesarios para triggers y alarmas.

- [ ] **Step 2: Commit**

```bash
git add app.json
git commit -m "feat: add notifee expo plugin to app.json"
```

---

### Task 3: Reescribir hooks/useWorkoutNotification.js con notifee

**Files:**
- Modify: `hooks/useWorkoutNotification.js` (rewrite completo)

La función exportada `dismissWorkoutNotification` se mantiene con el mismo nombre — es usada por `index.js`. El hook acepta los mismos props que antes más `sessionStartedAt`. Se eliminan `exerciseIdx` y `totalExercises` que ya no se usan en el contenido.

- [ ] **Step 1: Reemplazar todo el contenido del archivo**

```javascript
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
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
const ACCENT = '#00D87A';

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

    const title = isResting ? 'DESCANSO' : exerciseName;
    const body = isResting
      ? `Preparate para: ${nextExerciseName || exerciseName}`
      : `SET ${currentSet}/${totalSets} · ${reps} reps · ${routineName}`;

    notifee.displayNotification({
      id: STICKY_ID,
      title,
      body,
      android: {
        channelId: ACTIVE_CHANNEL,
        ongoing: true,
        color: ACCENT,
        colorized: true,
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
        timestamp: sessionStartedAt ?? Date.now(),
        showTimestamp: true,
        usesChronometer: true,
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
    sessionStartedAt,
  ]);

  // Alerta de fin de descanso: se programa cuando empieza el descanso, se cancela cuando termina
  useEffect(() => {
    if (Platform.OS !== 'android' || !hasPermission) return;

    if (!isResting) {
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
          vibrationPattern: [0, 400, 200, 400],
        },
      },
      {
        type: TriggerType.TIMESTAMP,
        timestamp: Date.now() + restTime * 1000,
        alarmManager: { allowWhileIdle: true },
      }
    ).catch(() => {});
  }, [isResting, hasPermission]);
}
```

**Notas sobre decisiones en el código:**
- `ongoing: true` → la notificación sticky no se puede deslizar para cerrar (comportamiento estándar en apps de workout)
- `usesChronometer: true` + `timestamp: sessionStartedAt` → el SO Android renderiza un reloj que cuenta hacia arriba desde el inicio de la sesión. Requiere notifee v9+
- `alarmManager: { allowWhileIdle: true }` → garantiza que la alerta se dispare incluso en Doze mode (cuando el teléfono está en reposo profundo)
- `restTime` en el effect de alerta no está en las deps para no reprogramar cada segundo. `restTime` se captura en el momento exacto que `isResting` pasa a `true`, que es cuando fue seteado a su valor total

- [ ] **Step 2: Commit**

```bash
git add hooks/useWorkoutNotification.js
git commit -m "feat: rewrite workout notification hook using notifee"
```

---

### Task 4: Actualizar WorkoutScreen.js para pasar sessionStartedAt al hook

**Files:**
- Modify: `screens/WorkoutScreen.js` (líneas ~457-472)

- [ ] **Step 1: Agregar sessionStartedAt y eliminar props no usadas**

Encontrar este bloque en `WorkoutScreen.js`:

```javascript
useWorkoutNotification({
  routineName: routine.name,
  exerciseName: exercise?.name ?? '',
  currentSet,
  totalSets: exercise?.sets ?? 1,
  exerciseIdx,
  totalExercises: exercises.length,
  isResting,
  restTime,
  isComplete,
  sessionLoaded,
  reps: exercise?.reps ?? 0,
  nextExerciseName: notificationNextExerciseName ?? '',
  onNextStep: handleNotificationNextStep,
  onExit: handleNotificationExit,
});
```

Reemplazarlo por:

```javascript
useWorkoutNotification({
  routineName: routine.name,
  exerciseName: exercise?.name ?? '',
  currentSet,
  totalSets: exercise?.sets ?? 1,
  isResting,
  restTime,
  isComplete,
  sessionLoaded,
  reps: exercise?.reps ?? 0,
  nextExerciseName: notificationNextExerciseName ?? '',
  sessionStartedAt,
  onNextStep: handleNotificationNextStep,
  onExit: handleNotificationExit,
});
```

`exerciseIdx` y `totalExercises` se eliminan porque la nueva versión del hook no los usa.

- [ ] **Step 2: Commit**

```bash
git add screens/WorkoutScreen.js
git commit -m "feat: pass sessionStartedAt to workout notification hook"
```

---

### Task 5: Build EAS y testing manual

**Files:** ninguno

- [ ] **Step 1: Lanzar build de producción**

```bash
eas build --platform android --profile production
```

Esperar a que el build termine en EAS. Instalar el APK generado en el dispositivo.

- [ ] **Step 2: Verificar cronómetro nativo en la notificación**

Iniciar cualquier rutina y empezar el workout. Bajar el panel de notificaciones.

Resultado esperado: La notificación muestra el nombre del ejercicio como título, el set actual y reps en el cuerpo, y un cronómetro (ej: `0:15`, `0:16`, `0:17`...) en la esquina superior derecha que el sistema actualiza solo sin necesitar que la app esté activa.

- [ ] **Step 3: Verificar alerta de fin de descanso en background**

Completar una serie para entrar en descanso. Inmediatamente presionar el botón Home para minimizar la app. Esperar el tiempo completo del descanso.

Resultado esperado: El teléfono vibra (patrón: 400ms vibra, 200ms pausa, 400ms vibra) y aparece una notificación prominente de alta prioridad que dice "¡Hora de entrenar!" con el nombre del siguiente ejercicio.

- [ ] **Step 4: Verificar auto-avance al volver**

Dejar terminar el descanso en background y esperar 5 segundos extra. Volver a la app tocando el ícono o la notificación.

Resultado esperado: La app ya está en el siguiente ejercicio (o siguiente serie). El cronómetro de la notificación sticky sigue corriendo desde el inicio de la sesión.

- [ ] **Step 5: Verificar que "Saltar descanso" cancela la alerta**

Completar una serie, entrar en descanso, y tocar "Saltar descanso" dentro de la app antes de que termine el tiempo.

Resultado esperado: La app avanza al siguiente ejercicio. No llega ninguna notificación de alerta después.

- [ ] **Step 6: Verificar que la notificación desaparece al terminar el workout**

Completar todas las series de una rutina.

Resultado esperado: La notificación sticky desaparece automáticamente. La pantalla de completado aparece en la app.
