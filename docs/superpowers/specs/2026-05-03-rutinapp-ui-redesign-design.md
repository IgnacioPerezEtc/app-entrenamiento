# Rutinapp — Rediseño UI/UX completo

**Fecha:** 2026-05-03  
**Estado:** Aprobado  
**Enfoque:** Sistema visual nuevo (gradientes verde→cian) + animaciones de feedback en momentos clave

---

## Resumen

Rediseño completo de la app orientado a una estética **intensa y energética**. Se actualiza la paleta con gradientes, se mejoran todas las pantallas para consistencia visual, y se agregan animaciones de feedback en los momentos de mayor impacto durante el entrenamiento. Una nueva dependencia: `expo-linear-gradient`.

---

## 1. Sistema de colores (`constants/colors.js`)

### Tokens nuevos

| Token | Valor | Uso |
|---|---|---|
| `gradientStart` | `#00D87A` | Inicio del gradiente principal |
| `gradientEnd` | `#06B6D4` | Fin del gradiente principal |
| `glowSurface` | `rgba(0,216,122,0.06)` | Fondo de cards activas / estados de foco |

### Tokens modificados

| Token | Antes | Después | Motivo |
|---|---|---|---|
| `bg` | `#0f0f0f` | `#0a0a0a` | Más profundo → mayor contraste con cards |

### Tokens sin cambio
`card`, `cardAlt`, `accent`, `accentMuted`, `accentDim`, `text`, `textSub`, `textMuted`, `border`, `success`, `danger` — todos se mantienen igual.

### Gradiente base (helper)
Se agrega un helper `GRADIENTS.primary` = `['#00D87A', '#06B6D4']` para usar con `expo-linear-gradient` en lugar de repetir el array en cada componente.

---

## 2. Nuevas dependencias

```
expo-linear-gradient          — gradientes en backgrounds, borders y botones
@react-native-masked-view/masked-view  — gradiente de texto (MaskedView)
```

Ambas forman parte del ecosistema Expo SDK 55 y no requieren rebuild nativo.

```bash
npx expo install expo-linear-gradient @react-native-masked-view/masked-view
```

### Técnica: borde gradiente en React Native

En RN no existe `border-image`. La técnica correcta es un `LinearGradient` como contenedor con `padding: 1`, y dentro un `View` con el color de fondo del card y `borderRadius` reducido en 1:

```jsx
<LinearGradient colors={['rgba(0,216,122,0.4)', 'rgba(6,182,212,0.15)', 'transparent']}
  start={{x:0,y:0}} end={{x:1,y:1}}
  style={{borderRadius: 20, padding: 1}}>
  <View style={{backgroundColor: COLORS.card, borderRadius: 19}}>
    {/* contenido del card */}
  </View>
</LinearGradient>
```

### Técnica: gradiente de texto en React Native

```jsx
import MaskedView from '@react-native-masked-view/masked-view';

<MaskedView maskElement={<Text style={styles.stat}>2</Text>}>
  <LinearGradient colors={GRADIENTS.primary} start={{x:0,y:0}} end={{x:1,y:0}}>
    <Text style={[styles.stat, {opacity: 0}]}>2</Text>
  </LinearGradient>
</MaskedView>
```

Para simplificar la implementación, el gradiente de texto se aplica solo a los elementos de mayor jerarquía visual: stats de serie/reps en ExerciseDisplay, número del RestTimer, tiempo en la pantalla de fin y número del countdown. El resto de textos acento usan `COLORS.accent` sólido.

---

## 3. WorkoutScreen

### ExerciseDisplay (`components/ExerciseDisplay.js`)

- **Altura:** `minHeight: 360` reemplaza el valor actual (`minHeight` fijo menor). El contenedor usa `flex: 1` para ocupar todo el espacio entre la barra de progreso y el botón inferior, sin espacio muerto.
- **Padding interno:** `paddingVertical` aumenta de 30 a 40.
- **Nombre del ejercicio:** `fontSize` sube de 36 a 48.
- **Estadísticas (serie/reps):** `fontSize` sube de 58 a 64.
- **Gradiente de texto en stats:** los números de serie y reps usan `MaskedView` + `LinearGradient` para el efecto gradiente verde→cian.
- **Dots de progreso:** el dot activo es más ancho (36px vs 28px actual) y usa gradiente. Los dots completados también usan gradiente.
- **Barra de progreso de series:** fill con `LinearGradient` horizontal + sombra sutil `rgba(0,216,122,0.4)`.
- **Fondo del card:** `LinearGradient` vertical desde `rgba(0,216,122,0.06)` en la parte superior a transparente en la inferior.
- **Borde del card:** `1px solid rgba(0,216,122,0.1)` en lugar del fondo plano actual.

### Animación "Completar serie"

Al llamar `handleCompleteSet()` se dispara una secuencia en tres capas simultáneas:

1. **Bounce del card** — `Animated.spring` en `scaleAnim`: `1 → 1.055 → 0.975 → 1.015 → 1` (más pronunciado que el actual `1.04`).
2. **Flash del fondo** — nueva `Animated.Value` `cardFlash` (opacity): `0 → 0.18 → 0` en 220ms con `Animated.timing`. Se renderiza como una `View` absoluta encima del card con `backgroundColor: COLORS.accentMuted`.
3. **Flip del número de serie** — nueva `Animated.Value` `setNumAnim` (`translateY + opacity`): el número actual sube y desaparece (`translateY: -10, opacity: 0` en 120ms), el nuevo entra desde abajo (`translateY: 10 → 0, opacity: 0 → 1` en 120ms). Se implementa como dos `Text` superpuestos con posición absoluta, intercambiando cual es visible.

Todo con `useNativeDriver: true`. Las tres capas se disparan en paralelo desde `triggerSetAnimation()` en `WorkoutScreen.js`.

### Botón "COMPLETAR SERIE"

- Reemplazar `backgroundColor: COLORS.accent` por `<LinearGradient colors={GRADIENTS.primary} start={{x:0,y:0}} end={{x:1,y:1}}>`.
- Sombra: `shadowOpacity` sube de `0.5` a `0.6`, `shadowRadius` de `14` a `16`.
- `borderRadius` sube de `16` a `18`.

---

## 4. Countdown 3-2-1 (`WorkoutScreen.js`)

### Visual
- Número con gradiente de texto (igual que stats del ExerciseDisplay).
- Ring alrededor del número: `View` circular con `borderWidth: 4` y borde gradiente (usando el técnica LinearGradient wrapper (ver sección 2) con `LinearGradient` + `overflow: hidden`). El ring es **estático** — no pulsa en loop.
- Label "COMENZANDO" con gradiente de texto.

### Animación de transición entre dígitos
Al cambiar `countdown` (3→2→1), el número actual sale con `scale: 1→0.85 + opacity: 1→0` en 180ms, y el nuevo entra con `scale: 0.6→1.05→1 + opacity: 0→1` (spring, ~400ms). Se implementa con un `Animated.Value` por tick, disparado en `useEffect([countdown])`.

No hay animación de loop — solo la transición al cambiar cada número.

---

## 5. RestTimer (`components/RestTimer.js`)

### Círculo
- Borde con gradiente: `borderWidth: 4`, color del borde usa gradiente verde→cian (mismo truco que el ring del countdown).
- Sombra exterior: `box-shadow` / `elevation` con `rgba(0,216,122,0.25)`.
- Número de segundos con gradiente de texto.

### Urgencia progresiva
- El `boxShadow` (en iOS: `shadowOpacity`) del círculo aumenta interpolado con `Animated.Value` basado en `timeLeft / totalTime`: cuando `timeLeft` llega a 5s, el glow se intensifica (opacity: 0.25→0.55 en los últimos 5 segundos).
- El número del círculo hace un micro-pulse (`scale: 1→1.04→1`) en cada tick de `restTime` con un `Animated.spring` liviano.
- A partir de 5s restantes: comportamiento actual (borde y número cambian de estado) se mantiene, ahora amplificado por el glow.

### Barra de progreso
- Fill reemplaza `backgroundColor: COLORS.accent` por `LinearGradient` horizontal + sombra `rgba(0,216,122,0.4)`.

### Label "DESCANSÁ"
- Gradiente de texto.

---

## 6. Pantalla de fin — Workout completado (`WorkoutScreen.js`)

### Secuencia de entrada (staggered)

| Delay | Elemento | Animación |
|---|---|---|
| 0ms | Badge ✓ | `scale: 0 → 1.2 → 1` (spring bounce) |
| 200ms | Título "Rutina completada" | `translateY: 20→0 + opacity: 0→1` |
| 350ms | Nombre de rutina | `translateY: 20→0 + opacity: 0→1` |
| 500ms | Tiempo (contador) | Cuenta desde `00:00` hasta `elapsedSeconds` en 800ms con `setInterval` de 16ms |
| 600ms | Partículas (8 puntos) | `translateY: 0→80 + opacity: 1→0 + rotate: 0→360deg`, cada una con delay escalonado de 80ms |
| 800ms | Botón "Volver al inicio" | `translateY: 20→0 + opacity: 0→1` |

### Badge
- Borde gradiente (mismo truco).
- Glow pulsante continuo una vez que entra: `shadowOpacity` oscila entre 0.3 y 0.6 con `Animated.loop`.
- Checkmark con gradiente de texto.

### Tiempo
- Gradiente de texto verde→cian.

### Botón
- `LinearGradient` igual que "COMPLETAR SERIE".

---

## 7. HomeScreen (`screens/HomeScreen.js`)

### Header
- Logo: `LinearGradient` como fondo del `Image` container (el ícono de la app sobre fondo gradiente).
- **Sin subtítulo** bajo "RutinApp" — solo logo + título.

### HeroBanner
- Barra superior: `LinearGradient` horizontal en lugar de `backgroundColor: COLORS.accent`.
- Stats (números): gradiente de texto.
- Badge "PLAN ACTIVO": `LinearGradient` horizontal muy sutil de fondo + borde acento.
- Borde del card hero: gradiente en esquina superior izquierda (técnica LinearGradient wrapper (ver sección 2)).

### WorkoutCard (`components/WorkoutCard.js`)
- Borde con gradiente: gradiente de 135° que va de `rgba(0,216,122,0.35)` en esquina superior izquierda a `rgba(6,182,212,0.12)` y luego transparente al 50%.
- Chip "RUTINA": fondo con `LinearGradient` horizontal muy sutil.
- Sin cambios estructurales.

### FAB "Nueva Rutina"
- `LinearGradient` en lugar de `backgroundColor: COLORS.accent`.
- `shadowOpacity` sube de `0.45` a `0.55`.

---

## 8. RoutineScreen (`screens/RoutineScreen.js`)

- Separador del header inferior: `borderBottomColor: rgba(0,216,122,0.1)` en lugar del borde gris.
- `ExerciseItem` (`components/ExerciseItem.js`): badge numérico con `LinearGradient` sutil de fondo.
- Modal de configuración: fondo con `LinearGradient` vertical desde `rgba(0,216,122,0.04)` a `COLORS.card`.
- Título "Configurar descanso": gradiente de texto.
- `ScrubberInput` en modo drag: borde y fondo en estado activo usan `COLORS.accent` (igual que ahora), pero el valor numérico usa gradiente de texto.
- Botón "Comenzar Rutina": `LinearGradient` igual que el FAB de Home.

---

## 9. CreateRoutineScreen (`screens/CreateRoutineScreen.js`)

Cambios mínimos para no distraer del flujo de creación:

- Input de nombre de rutina: borde `rgba(0,216,122,0.3)` + fondo `rgba(0,216,122,0.04)` para diferenciarlo visualmente como campo principal.
- Inputs de ejercicio (nombre, sets, reps): borde en estado focus con `COLORS.accentDim`.
- Filas de ejercicios agregados: fondo `rgba(0,216,122,0.05)` + borde `rgba(0,216,122,0.1)` en lugar del fondo gris plano.
- Botón "Agregar ejercicio": fondo gradiente sutil + borde acento (igual que antes en color, más definido).
- Botón "Guardar Rutina": `LinearGradient` + glow.

---

## 10. Archivos a modificar

| Archivo | Tipo de cambio |
|---|---|
| `constants/colors.js` | Agregar `gradientStart`, `gradientEnd`, `glowSurface`, `GRADIENTS` |
| `components/ExerciseDisplay.js` | Altura flex, tamaños tipográficos, gradientes, animaciones de serie |
| `components/WorkoutCard.js` | Borde gradiente, chip gradiente |
| `components/ExerciseItem.js` | Badge con gradiente |
| `components/RestTimer.js` | Círculo gradiente, barra gradiente, urgencia progresiva, label gradiente |
| `components/ProgressBar.js` | Fill con LinearGradient |
| `screens/WorkoutScreen.js` | Botón gradiente, countdown animado, completion staggered, flash/flip en set |
| `screens/HomeScreen.js` | Logo gradiente, hero gradiente, FAB gradiente |
| `screens/RoutineScreen.js` | Modal gradiente, botón gradiente, separador acento |
| `screens/CreateRoutineScreen.js` | Inputs con estado activo, filas gradiente, botón gradiente |

---

## 11. Dependencias

```bash
npx expo install expo-linear-gradient @react-native-masked-view/masked-view
```

Sin cambios en `app.json` — ninguna de las dos dependencias requiere plugin nativo propio en Expo SDK 55.

---

## 12. Lo que NO cambia

- Estructura de navegación y rutas
- Lógica de workout (estados, timers, sesiones)
- Layouts y jerarquía de componentes
- Sistema de haptics y audio
- Notificación sticky de Android
- Tipografía (pesos, familias) — solo tamaños en ExerciseDisplay
- Paleta base (accent, card, border, etc.) — solo se agregan tokens nuevos
