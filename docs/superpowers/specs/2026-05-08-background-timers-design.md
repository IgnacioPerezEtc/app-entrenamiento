# Background Timers & Live Notification — Design Spec

**Date:** 2026-05-08  
**Status:** Approved

## Problem

Los timers del workout (cronómetro de sesión y countdown de descanso) están manejados exclusivamente dentro de React. Cuando el usuario sale de la app:
- La notificación sticky queda congelada (no muestra el tiempo transcurrido)
- No hay alerta cuando termina el descanso
- El usuario no tiene forma de saber cuándo volver sin abrir la app

## Goal

1. Mostrar el tiempo transcurrido de la sesión en la notificación, actualizado en vivo por el sistema operativo (sin background JS)
2. Disparar una alerta (vibración + sonido + notificación prominente) cuando el descanso termina mientras la app está en background
3. Auto-avanzar al siguiente ejercicio cuando el usuario vuelve a la app después de que terminó el descanso

## Non-Goals

- Countdown de descanso en vivo en la notificación mientras está en background (la alerta al terminar es suficiente)
- Foreground service / background JS continuo
- Soporte iOS (la app es Android-only en la práctica)

## Approach

Reemplazar `expo-notifications` en `useWorkoutNotification.js` con `@notifee/react-native`, que expone las APIs nativas de Android necesarias para el cronómetro de notificación y el trigger schedulado.

Lo que ya funciona y NO cambia:
- `useSessionTimer.js`: usa `Date.now() - sessionStartedAt`, siempre correcto al volver del background
- `AppState` listener en `WorkoutScreen`: calcula tiempo transcurrido en background y llama `finishRest()` si el descanso ya terminó — el auto-avance ya está implementado

## Architecture

### New dependency
`@notifee/react-native` — reemplaza el uso de `expo-notifications` dentro del hook de notificaciones. `expo-notifications` queda instalado pero deja de usarse.

### Files changed

| File | Change |
|------|--------|
| `hooks/useWorkoutNotification.js` | Rewrite completo con notifee |
| `screens/WorkoutScreen.js` | Pasa `sessionStartedAt` al hook (único cambio) |
| `App.js` | Agrega `notifee.onBackgroundEvent()` para manejar acción "Salir" en background |
| `app.json` | Agrega plugin `@notifee/react-native` |
| `package.json` | Agrega dependencia `@notifee/react-native` |

## Notification Channels

### `workout-active` (LOW importance)
Notificación sticky que persiste durante todo el workout. No interrumpe, no vibra, no suena.

### `workout-alert` (HIGH importance)
Notificación de alerta que se dispara al terminar el descanso. Vibra, suena, aparece en pantalla aunque el teléfono esté bloqueado.

## Notification Content

### Sticky — durante ejercicio activo
- **Title:** Nombre del ejercicio (ej: `Pec Fly`)
- **Body:** `SET 3/4 · 10 reps · Día 1 - Pecho / Hombros`
- **Timestamp:** `sessionStartedAt` + `showTimestamp: true` → cronómetro nativo del SO
- **Actions:** `[Completar serie]` (no abre app) · `[Salir]` (abre app)

### Sticky — durante descanso
- **Title:** `DESCANSO`
- **Body:** `Preparate para: [nombre siguiente ejercicio]`
- **Timestamp:** mismo `sessionStartedAt` (el cronómetro de sesión sigue corriendo)
- **Actions:** `[Completar serie]` · `[Salir]`

### Alerta — fin de descanso
- **Title:** `¡Hora de entrenar!`
- **Body:** `Siguiente: [nombre siguiente ejercicio]`
- **Channel:** `workout-alert` (HIGH importance, vibración + sonido)
- **Trigger:** `TriggerType.TIMESTAMP` con `timestamp: Date.now() + restTime * 1000`
- **ID fijo:** `rest-end-alert` (reemplaza la anterior si ya había una programada)

## State Flow

```
Workout inicia
  → sticky se muestra (cronómetro desde sessionStartedAt)

Usuario completa una serie
  → sticky se actualiza (nuevo set/ejercicio)
  → se programa alerta: timestamp = Date.now() + restTime * 1000

Durante descanso:
  [a] Usuario vuelve antes que termine
      → alerta se cancela (notifee.cancelNotification('rest-end-alert'))
      → sticky se actualiza en tiempo real

  [b] App en background, tiempo llega a 0
      → alerta dispara: vibración + sonido + notificación HIGH
      → usuario toca → app vuelve al frente
      → AppState detecta elapsed >= restTime → finishRest() → avanza
      → sticky se actualiza con nuevo ejercicio

Usuario toca "Saltar descanso"
  → alerta se cancela
  → sticky se actualiza con nuevo ejercicio

Workout termina (isComplete)
  → sticky se descarta
  → alerta pendiente se cancela

Usuario sale del workout
  → sticky se descarta
  → alerta pendiente se cancela
```

## Background Event Handler

`notifee.onBackgroundEvent()` registrado en `App.js` (fuera del componente React) maneja:
- Acción `exit-workout` desde la notificación sticky: descarta notificaciones + llama `clearWorkoutSession()`
- Acción `next-step` (completar serie desde notificación): no puede modificar estado React en background, se configura como `opensAppToForeground: true` para que abra la app y el usuario complete la serie desde la UI

## Hook Interface

```js
useWorkoutNotification({
  routineName,
  exerciseName,
  currentSet,
  totalSets,
  exerciseIdx,
  totalExercises,
  isResting,
  restTime,
  isComplete,
  sessionLoaded,
  reps,
  nextExerciseName,
  sessionStartedAt,   // NEW: para el cronómetro nativo
  onNextStep,
  onExit,
})
```

## Build Requirement

`@notifee/react-native` requiere código nativo → necesita EAS Build (no funciona en Expo Go). El usuario ya usa EAS Build para producción.

## Edge Cases

- **Dos series completadas rápido**: el ID fijo `rest-end-alert` hace que la segunda programación reemplace la primera automáticamente
- **Workout completo mientras app en background**: no aplica (el workout solo termina cuando el usuario toca "Completar serie" en la última serie, que requiere estar en la app)
- **Permisos denegados**: el hook verifica permisos al montar; si no hay permisos, no muestra notificaciones pero el workout funciona normalmente
- **Acción "Completar serie" desde notificación en background**: no se puede modificar estado React desde background sin foreground service, por lo que esta acción se desactiva o se redefine como "abrir app"
