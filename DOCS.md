# Rutinapp — Documentación completa del codebase

## Resumen ejecutivo

App de entrenamiento de gimnasio 100% mobile (sin backend). Nombre en `app.json`: **Rutinapp**. Todo el estado persistente vive en `AsyncStorage`. Stack: Expo SDK 55 + React 19 + React Native 0.83 + React Navigation 7 (native-stack). Solo funciona en portrait, tema oscuro forzado.

---

## Estructura de carpetas

```
app entrenamiento/
├── App.js                          ← Entry point
├── app.json                        ← Config Expo (nombre, plugins, ids)
├── package.json
├── navigation/
│   └── AppNavigator.js             ← Stack navigator con 4 rutas
├── screens/
│   ├── HomeScreen.js               ← Lista de rutinas + HeroBanner
│   ├── RoutineScreen.js            ← Detalle rutina + modal config descanso
│   ├── WorkoutScreen.js            ← Motor principal del entrenamiento
│   └── CreateRoutineScreen.js      ← Crear / editar rutina custom
├── components/
│   ├── WorkoutCard.js              ← Card de rutina en HomeScreen
│   ├── ExerciseItem.js             ← Fila de ejercicio en RoutineScreen
│   ├── ExerciseDisplay.js          ← Panel central en WorkoutScreen
│   ├── ProgressBar.js              ← Barra de progreso genérica
│   ├── RestTimer.js                ← Pantalla completa de descanso
│   ├── ConfirmDialog.js            ← Modal de confirmación reutilizable
│   └── ScrubberInput.js            ← Input de número con drag + tap
├── hooks/
│   ├── useWorkoutAudio.js          ← Sonidos del workout
│   ├── useSessionTimer.js          ← Cronómetro de sesión
│   ├── useWorkoutSession.js        ← Persistencia y restauración de sesión
│   └── useWorkoutNotification.js   ← Notificación sticky en Android
├── storage/
│   ├── storage.js                  ← CRUD de rutinas custom
│   └── workoutSession.js           ← Guardar/restaurar sesión activa
├── data/
│   └── defaultRoutines.js          ← 3 rutinas hardcodeadas de base
├── constants/
│   └── colors.js                   ← Paleta de colores centralizada
└── assets/
    ├── icon.png
    └── sounds/
        ├── set-complete.wav
        ├── exercise-start.wav
        ├── workout-complete.wav
        ├── countdown-beep.wav
        └── next-exercise.wav       ← Existe en assets pero NO se usa en código
```

---

## Tipos de datos (sin TypeScript, esquema implícito)

### Rutina
```js
{
  id: string,            // "default_day1" para defaults, "custom_<timestamp>" para las custom
  name: string,          // "Día 1 - Pecho / Hombros"
  exercises: Exercise[]
}
```

### Ejercicio
```js
{
  id: string,            // "d1_e1" para defaults, "custom_ex_<timestamp>_<random>" para custom
  name: string,          // "Pec Fly"
  sets: number,          // Cantidad de series
  reps: number,          // Repeticiones por serie
  rest: number,          // Segundos de descanso (siempre 60; campo decorativo, ver nota abajo)
}
```
> **Nota:** El campo `rest` del ejercicio NO se usa durante el workout. El descanso real viene de los params de navegación `restBetweenSets` y `restBetweenExercises` configurados por el usuario en RoutineScreen.

### Sesión guardada (AsyncStorage)
```js
{
  routineId: string,
  exerciseIdx: number,      // índice 0-based del ejercicio actual
  currentSet: number,       // serie actual (1-based)
  sessionStartedAt: number, // Date.now() del inicio
  savedAt: number,          // Date.now() del guardado (para expirar a las 4h)
}
```

---

## `constants/colors.js`

Paleta completa usada por TODOS los componentes. Nunca poner colores hardcodeados en archivos de UI.

| Token | Valor | Uso |
|-------|-------|-----|
| `bg` | `#0f0f0f` | Fondo principal |
| `card` | `#1c1c1e` | Fondo de cards y modales |
| `cardAlt` | `#252528` | Card dentro de card (inputs, cajas config) |
| `accent` | `#00D87A` | Verde fitness — color principal |
| `accentMuted` | `rgba(0,216,122,0.12)` | Verde muy tenue (fondos de badges) |
| `accentDim` | `rgba(0,216,122,0.35)` | Verde semitransparente (bordes activos) |
| `text` | `#ffffff` | Texto primario |
| `textSub` | `#9ca3af` | Texto secundario / labels |
| `textMuted` | `#6b7280` | Texto terciario / hints |
| `border` | `#2a2a2a` | Bordes de cards |
| `success` | `#00D87A` | Alias de accent |
| `danger` | `#ef4444` | Rojo para acciones destructivas |

---

## `data/defaultRoutines.js`

Tres rutinas que SIEMPRE aparecen en HomeScreen (no se pueden eliminar desde la UI):

1. **Día 1 - Pecho / Hombros**: Pec Fly, Press Arnold, Vuelo lateral (4×10, 60s)
2. **Día 2 - Bíceps / Tríceps**: Curl con barra, Curl alternado, Press francés, Fondos (4×10, 60s)
3. **Día 3 - Piernas / Glúteos**: Prensa, Sentadilla, Peso muerto, Hip thrust (4×10, 60s)

Los IDs son strings fijos (`"default_day1"`, `"d1_e1"`, etc.).

---

## `storage/storage.js`

Gestiona rutinas **custom** del usuario.

- **AsyncStorage key:** `@gym_app:custom_routines`
- `loadCustomRoutines()` → devuelve `[]` si no hay nada o si falla
- `saveCustomRoutines(routines[])` → serializa y guarda el array completo

Las rutinas default NUNCA se persisten — siempre vienen de `defaultRoutines.js`. HomeScreen hace merge en memoria: `[...DEFAULT_ROUTINES, ...custom]`.

---

## `storage/workoutSession.js`

Persistencia de sesión activa (para que el usuario pueda salir y retomar).

- **AsyncStorage key:** `@gym_app:active_session`
- **Expiración:** 4 horas (`MAX_SESSION_AGE_MS = 4 * 60 * 60 * 1000`)
- `saveWorkoutSession(session)` → guarda estado + timestamp `savedAt`
- `loadWorkoutSession()` → carga, verifica antigüedad; si expiró borra y retorna `null`
- `clearWorkoutSession()` → borra la key

---

## `App.js`

Entry point mínimo. Hace dos cosas:

1. **Android only:** Oculta la barra de navegación del sistema con `expo-navigation-bar`, modo `overlay-swipe` (reaparece brevemente al deslizar desde el borde inferior). Un listener la vuelve a ocultar si reaparece.
2. Envuelve todo en `<SafeAreaProvider>` + `<StatusBar hidden>` + `<AppNavigator>`.

---

## `navigation/AppNavigator.js`

Stack navigator con 4 rutas. Header style global en `HEADER_STYLE` (bg: `COLORS.card`, tint: `COLORS.accent`, title: `COLORS.text`).

| Ruta | Componente | Header |
|------|-----------|--------|
| `Home` | `HomeScreen` | `headerShown: false` |
| `Routine` | `RoutineScreen` | Visible, título = nombre de la rutina |
| `Workout` | `WorkoutScreen` | `headerShown: false`, `gestureEnabled: false` |
| `CreateRoutine` | `CreateRoutineScreen` | Visible, "Nueva Rutina" o "Editar Rutina" |

> `gestureEnabled: false` en Workout evita que el swipe de back del nav se confunda con el swipe de completar serie.

---

## `screens/HomeScreen.js`

**Propósito:** Lista todas las rutinas (defaults + custom) y muestra estadísticas globales.

### Estado local
- `routines` — array de todas las rutinas (default + custom)
- `routinePendingDelete` — rutina seleccionada para borrar (controla el ConfirmDialog)

### Comportamiento clave
- Carga rutinas custom con `useFocusEffect` (cada vez que la pantalla recibe foco), para actualizar si el usuario volvió de CreateRoutine.
- Calcula `totalExercises` y `totalSets` derivados en render.
- **Eliminar:** solo rutinas custom (`id.startsWith('custom_')`). Abre `ConfirmDialog` con `tone="danger"`. Al confirmar: recarga custom, filtra, guarda, actualiza estado.
- **FlatList** con `ListHeaderComponent` = HeroBanner + sección header.
- **FAB** "Nueva Rutina" flotante, posicionado con `insets.bottom + 40`.

### Componente interno `HeroBanner`
Card con: barra de acento superior (height 4), dos círculos de "glow" decorativos en `position: absolute`, badge "PLAN ACTIVO", título, tagline, y fila de stats (rutinas / ejercicios / series).

### Navegación saliente
- Tap en card → `navigate('Routine', { routine })`
- Botón "Editar" en card custom → `navigate('CreateRoutine', { routineToEdit: routine })`
- FAB → `navigate('CreateRoutine')` (sin params, modo creación)

---

## `screens/RoutineScreen.js`

**Propósito:** Vista detalle de una rutina con lista de ejercicios y configuración de descanso.

### Params recibidos
- `routine` — objeto rutina completo

### Estado local
- `showStartConfig` — visibilidad del modal de configuración
- `restBetweenSets` — string, default `'60'`
- `restBetweenExercises` — string, default `'60'`
- `showCountdown` — bool, default `true`

### Persistencia de preferencias
Al montar, lee `AsyncStorage` key `workout_prefs` y restaura los últimos valores. Al confirmar inicio, guarda los nuevos. El usuario no tiene que reconfigurar cada sesión.

### Modal de configuración
- **ScrubberInput** para "Entre series" (min: 5, max: 300)
- **ScrubberInput** para "Cambio de ejercicio" (min: 5, max: 300)
- **Switch** para "Cuenta regresiva al inicio"
- Botones Cancelar / Empezar

### `startWorkout()`
Valida y parsea valores (fallback a 60 si inválidos). Guarda prefs. Navega a `Workout` con:
```js
{ routine, restBetweenSets: number, restBetweenExercises: number, showCountdown: boolean }
```

---

## `screens/WorkoutScreen.js`

**El archivo más complejo de la app.** Maneja todo el flujo de entrenamiento.

### Params recibidos
```js
{ routine, restBetweenSets = 60, restBetweenExercises = 60, showCountdown = true }
```

### Estado local principal
| State | Tipo | Descripción |
|-------|------|-------------|
| `exerciseIdx` | number | Índice 0-based del ejercicio actual |
| `currentSet` | number | Serie actual (1-based) |
| `isResting` | bool | Si está en modo descanso |
| `restTime` | number | Segundos restantes de descanso |
| `restTotal` | number | Total de segundos del descanso actual |
| `isComplete` | bool | Si el workout terminó |
| `showExitDialog` | bool | Visibilidad del dialog de salida |
| `sessionStartedAt` | number/null | Timestamp de inicio |
| `countdown` | number/null | Contador 3-2-1 (null = no activo) |

### Refs importantes
| Ref | Propósito |
|-----|-----------|
| `advanceAfterRest` | Flag: al terminar descanso, ¿avanzar de ejercicio? |
| `lastCountdownPlayed` | Evita beep duplicado en los últimos 3s |
| `shouldPlayExerciseStartCue` | Flag: disparar sonido de inicio tras montar |
| `scaleAnim` | `Animated.Value(1)` para el bounce del card al completar serie |
| `swipeTranslate` | `Animated.Value(0)` para feedback visual del swipe |
| `backgroundEnteredAt` | Timestamp de cuando la app fue a background durante descanso |
| `handleCompleteSetRef` / `handlePreviousSetRef` | Refs a funciones para que PanResponder no quede con closures stale |

### Hooks externos
1. `useKeepAwake()` — pantalla siempre encendida
2. `useWorkoutAudio()` — 4 sonidos
3. `useWorkoutSession()` — persistencia + restauración
4. `useSessionTimer()` — cronómetro `elapsedSeconds`
5. `useWorkoutNotification()` — notificación sticky Android

### Flujo de `handleCompleteSet()`
1. Bounce animation + haptic heavy
2. Si última serie Y último ejercicio → `playWorkoutComplete()` + `setIsComplete(true)`, fin
3. `playSetComplete()`
4. Si última serie → `advanceAfterRest.current = true` (no incrementar set aún)
5. Si no última serie → `setCurrentSet(s + 1)`, `advanceAfterRest.current = false`
6. Calcular `targetRest` (`restBetweenExercises` si es última serie, sino `restBetweenSets`)
7. Iniciar descanso: `setRestTotal`, `setRestTime`, `setIsResting(true)`

### Flujo del descanso (varios `useEffect`)
- **Tick:** decrementa `restTime` cada 1s
- **Beeps finales:** cuando `restTime <= 3 && > 0`, reproduce beep (protegido con `lastCountdownPlayed`)
- **Auto-avance:** cuando `restTime === 0` → espera 1500ms → `setIsResting(false)`. Si `advanceAfterRest` era true: `setExerciseIdx(next)`, `setCurrentSet(1)`

### Swipe (PanResponder)
- Solo activa en gesto horizontal (`|dx| > 8` y `|dx| > |dy| * 1.5`)
- Al mover: arrastra el card con resistencia `dx * 0.25`
- Al soltar: spring de vuelta a 0. Si fue swipe (`|dx| > 60` o `|vx| > 0.5`):
  - Izquierda → `handleCompleteSet()`
  - Derecha → `handlePreviousSet()`

### `handlePreviousSet()`
- Si `currentSet > 1` → retrocede set
- Si `currentSet === 1` && `exerciseIdx > 0` → va al ejercicio anterior en su última serie

### Background durante descanso
`AppState` listener: al ir a background guarda timestamp; al volver calcula elapsed y lo resta del `restTime`. El timer queda sincronizado aunque la app estuvo minimizada.

### Countdown 3-2-1
Solo si `showCountdown === true`. `useEffect([countdown])`: beep + haptic heavy en cada tick. Cuando llega a 1: espera 1s y reproduce `playExerciseStart` + haptic success + `setCountdown(null)`.

### Cuatro vistas (render condicional, en orden de prioridad)
1. **Countdown** (`countdown !== null`): número grande centrado, "COMENZANDO", nombre del ejercicio
2. **Complete** (`isComplete`): badge ✓, título, nombre rutina, tiempo total, botón "Volver al inicio" (usa `navigation.reset` para limpiar stack)
3. **Rest** (`isResting`): componente `<RestTimer>` full-screen
4. **Workout** (default): TopBar + ProgressBar + ExerciseDisplay con swipe + botón "COMPLETAR SERIE"

### TopBar custom
- Botón "Salir" (izq) → `confirmExitWorkout()`
- Nombre rutina (centro, `numberOfLines={1}`)
- Cronómetro verde + contador "2/5" (der)

---

## `screens/CreateRoutineScreen.js`

**Propósito:** Crear rutina nueva o editar una custom existente.

### Params opcionales
- `routineToEdit` — si existe, modo edición; si no, modo creación

### Estado local
- `routineName`, `exercises[]`
- `exerciseName`, `exerciseSets`, `exerciseReps` — formulario del ejercicio en curso
- `editingExerciseId` — ID del ejercicio siendo editado (o null)

### Flujo `submitExercise()`
1. Valida nombre no vacío (return silencioso si vacío)
2. Valida `sets > 0` y `reps > 0` (con `Alert.alert`)
3. Si `editingExerciseId` → actualiza en array y limpia form
4. Si no → crea con ID `custom_ex_<timestamp>_<random5chars>` y `rest: 60`

### `handleSave()`
1. Valida nombre de rutina y al menos un ejercicio
2. Rutina ID: preserva el original si edición, crea `custom_<timestamp>` si nueva
3. Carga custom existentes → merge → guarda → `navigation.goBack()`

### Layout
`KeyboardAvoidingView` (`'padding'` en iOS, `'height'` en Android). Input nombre + composer de ejercicio + FlatList de ejercicios + botón guardar fijo abajo.

---

## Componentes

### `WorkoutCard.js`
Card de rutina en HomeScreen.

**Props:** `{ routine, onPress, isCustom = false, onEdit, onDelete }`

- Calcula `totalSets` y `exercisePreview` (primeros 2 nombres + `...` si hay más de 2)
- Chip "Rutina" (verde) para defaults, "Personalizada" (blanco tenue) para custom
- Solo rutinas custom muestran fila de acciones: **Editar** y **Eliminar** (rojo)
- Círculo de glow decorativo en `position: absolute` arriba a la derecha

### `ExerciseItem.js`
Fila de ejercicio en RoutineScreen.

**Props:** `{ exercise, index }`

- Badge circular con número (index + 1) en verde
- Nombre + detalle "4 series × 10 reps · 60s descanso"

### `ExerciseDisplay.js`
Panel central del workout activo.

**Props:** `{ exercise, currentSet, scaleAnim }`

- `Animated.View` con `transform: scale(scaleAnim)` — el bounce lo controla WorkoutScreen pasando la Animated.Value
- Nombre grande (`fontSize: 36, fontWeight: 900`), `adjustsFontSizeToFit numberOfLines={2}`
- Stats: serie actual/total (verde) | divisor | reps (verde) | labels "SERIE" / "REPS"
- Fila de dots: verde sólido (completadas), verde semitransparente escalado x1.15 (activa), gris (pendientes)

### `ProgressBar.js`
Barra genérica.

**Props:** `{ current, total, label }`

- Label (opcional) a la izquierda, `current/total` en verde a la derecha
- Barra `height: 5`, fill verde, `borderRadius: 3`

### `RestTimer.js`
Pantalla completa de descanso.

**Props:** `{ timeLeft, totalTime, nextExercise, onSkip }`

- Título "DESCANSÁ"
- Círculo 160×160: número de segundos. Cuando `timeLeft <= 5 && > 0`: borde y fondo verde, número verde
- Barra horizontal que se **vacía** (`fillPct = timeLeft/totalTime * 100`)
- Si `nextExercise` existe: card "A continuación" con nombre del próximo ejercicio
- Botón "Saltar descanso"

### `ConfirmDialog.js`
Modal de confirmación reutilizable.

**Props:** `{ visible, title, message, tone='accent', confirmText, cancelText, onConfirm, onCancel }`

- `tone: 'danger'` → icono `!`, colores rojos
- `tone: 'accent'` (default) → icono `?`, colores verdes
- Backdrop semitransparente con `onPress → onCancel`
- Card centrada máx 420px con dos botones

### `ScrubberInput.js`
Input numérico con drag + tap.

**Props:** `{ value, onChange, min=5, max=300 }`

**Constantes:** `SENSITIVITY = 2` px de drag por unidad, `HAPTIC_STEP = 5` unidades entre haptics.

**Dos modos:**
1. **Drag** (default): muestra `‹ 60 ›`. Arrastrar horizontal cambia el valor en tiempo real con haptic feedback. Se pinta verde al estar dragging.
2. **Edit** (al hacer tap): muestra `TextInput` numérico con autoFocus. Al perder foco: valida rango y vuelve a modo drag.

**Patrón importante:** usa `valueRef` y `onChangeRef` dentro del PanResponder para evitar stale closures (el PanResponder se crea una sola vez con `useRef`).

---

## Hooks

### `useWorkoutAudio.js`

Crea 4 `useAudioPlayer` (expo-audio) apuntando a archivos `.wav`:

| Función | Archivo |
|---------|---------|
| `playSetComplete` | `set-complete.wav` |
| `playExerciseStart` | `exercise-start.wav` |
| `playWorkoutComplete` | `workout-complete.wav` |
| `playCountdownBeep` | `countdown-beep.wav` |

- `playsInSilentMode: true` — suena aunque el teléfono esté en silencio
- `interruptionMode: 'mixWithOthers'` — no interrumpe música del usuario
- `playCue(player)`: hace `seekTo(0)` antes de `play()` para poder reproducir el mismo sonido múltiples veces

### `useSessionTimer.js`

**Retorna:** `{ elapsedSeconds }` + exporta `formatDuration(totalSeconds)`.

- Solo activo cuando `sessionLoaded && !isComplete && sessionStartedAt !== null`
- `setInterval` de 1s calculando `Date.now() - sessionStartedAt`
- `formatDuration`: devuelve `"MM:SS"` o `"H:MM:SS"` si hay horas

### `useWorkoutSession.js`

Maneja el ciclo de vida de la sesión persistida.

**Retorna:**
- `sessionLoaded` — bool, la UI puede renderizar cuando es true
- `savedSessionPrompt` — objeto sesión si hay una guardada para esta rutina
- `resumeSavedSession({ setExerciseIdx, setCurrentSet })` — restaura estado
- `restartSavedSession()` — borra sesión y arranca desde cero

**Al montar:** carga sesión de AsyncStorage. Si `routineId` coincide → guarda en `savedSessionPrompt` (muestra dialog "¿Continuar?"). Si no → inicia sesión nueva, llama `onFreshStart()`, marca `sessionLoaded = true`.

**Auto-save:** `useEffect` que guarda sesión cada vez que cambia `exerciseIdx` o `currentSet`, mientras `sessionLoaded && !isComplete`.

**Al completar:** `useEffect([isComplete])` → `clearWorkoutSession()`.

**Callbacks `onFreshStart` vs `onResumeReady`:** fresh start puede mostrar countdown 3-2-1; resume solo dispara sonido de inicio.

### `useWorkoutNotification.js`

Notificación sticky en Android durante el workout.

- **Canal:** `workout-live`, importance LOW, sin vibración, sin badge, visible en lockscreen
- Al montar: configura canal + pide permisos. Al desmontar: descarta notificación.
- Usa `identifier: 'workout-live'` → siempre reemplaza la misma notificación (no se acumulan)
- Si `isResting`: título `"Descanso — 45s"`, body = posición y tiempo elapsed
- Si activo: título = nombre del ejercicio, body = serie / ejercicio / tiempo
- Si `isComplete`: descarta notificación

---

## `app.json` — Configuración Expo

| Campo | Valor |
|-------|-------|
| Name | Rutinapp |
| Slug | rutinapp |
| Bundle ID / Package | `com.entrenamiento.app` |
| Orientation | portrait |
| userInterfaceStyle | dark |
| Android status bar | hidden |
| EAS project ID | `a8f5d77c-895a-447a-b16e-8c18f2837bf0` |
| Owner | `ignacioperez14s-organization` |

**Plugins configurados:**
- `expo-audio` — para los sonidos
- `expo-notifications` — para la notificación sticky
- `expo-navigation-bar` con `visibility: "sticky-immersive"` — oculta la nav bar Android

---

## Decisiones de diseño notables

1. **Sin TypeScript** — todo JS puro, sin propTypes.
2. **Sin context/global state** — todo el estado vive en componentes o se pasa por props/params de navegación.
3. **Rutinas default no editables/eliminables** — solo las custom tienen acciones en WorkoutCard.
4. **`gestureEnabled: false` en WorkoutScreen** — evita confundir el swipe de back nativo con el swipe de completar serie.
5. **`navigation.reset` al terminar workout** — limpia el stack para que el back del sistema en Home no vuelva a WorkoutScreen.
6. **`useNativeDriver: true` en todas las animaciones** — translate y scale van por el thread nativo para mejor performance.
7. **PanResponder con `useRef(...).current`** — se crea una sola vez; las refs a handlers actualizados evitan stale closures.
8. **AsyncStorage key `workout_prefs`** — RoutineScreen recuerda los últimos tiempos de descanso entre sesiones.
9. **El campo `rest` del ejercicio es decorativo** — solo se muestra en ExerciseItem; el descanso real viene de los params de navegación.
10. **`next-exercise.wav`** existe en `assets/sounds/` pero no está referenciado en ningún archivo de código.


# Para testear (APK instalable directo)
eas build --profile preview --platform android

# Para desarrollo con dev client
eas build --profile development --platform android

# Para producción (App Bundle para Play Store)
eas build --profile production --platform android