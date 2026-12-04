# Rutinapp UI/UX Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rediseño visual completo de Rutinapp — gradientes verde→cian en toda la app, animaciones de feedback en momentos clave del entrenamiento, ExerciseDisplay extendido a pantalla completa.

**Architecture:** Se actualiza el sistema de colores con tokens de gradiente, se crea un componente `GradientText` reutilizable, y se aplican `LinearGradient` de `expo-linear-gradient` en botones, barras de progreso y bordes. Las animaciones de feedback (flash, flip, urgencia, stagger de pantalla de fin) se gestionan con la Animated API existente — sin nuevas dependencias de animación.

**Tech Stack:** React Native 0.83, Expo SDK 55, expo-linear-gradient, @react-native-masked-view/masked-view, Animated API (useNativeDriver: true)

---

## Archivos a crear / modificar

| Archivo | Acción |
|---|---|
| `constants/colors.js` | Modificar — agregar tokens gradiente y GRADIENTS helper |
| `components/GradientText.js` | **Crear** — componente reutilizable de texto con gradiente |
| `components/ProgressBar.js` | Modificar — fill con LinearGradient |
| `components/ExerciseItem.js` | Modificar — badge con LinearGradient |
| `components/WorkoutCard.js` | Modificar — borde gradiente, chip gradiente, FAB gradiente |
| `components/ExerciseDisplay.js` | Modificar — flex:1, tipografía, GradientText, barra gradiente, flash+flip animation |
| `components/RestTimer.js` | Modificar — círculo gradiente, urgencia progresiva, barra gradiente |
| `screens/WorkoutScreen.js` | Modificar — botón gradiente, bounce mejorado, countdown animado, completion staggered |
| `screens/HomeScreen.js` | Modificar — logo gradiente, hero gradiente, FAB gradiente |
| `screens/RoutineScreen.js` | Modificar — modal gradiente, botón gradiente |
| `screens/CreateRoutineScreen.js` | Modificar — inputs con estado activo, filas gradiente, botón gradiente |

---

## Task 1: Instalar dependencias y actualizar colors.js

**Files:**
- Modify: `constants/colors.js`

- [ ] **Step 1: Instalar las dos nuevas dependencias**

```bash
npx expo install expo-linear-gradient @react-native-masked-view/masked-view
```

Salida esperada: ambos paquetes instalados sin errores, `package.json` actualizado.

- [ ] **Step 2: Actualizar constants/colors.js**

Reemplazar el contenido completo del archivo:

```js
export const COLORS = {
  bg:           '#0a0a0a',
  card:         '#1c1c1e',
  cardAlt:      '#252528',
  accent:       '#00D87A',
  accentMuted:  'rgba(0, 216, 122, 0.12)',
  accentDim:    'rgba(0, 216, 122, 0.35)',
  text:         '#ffffff',
  textSub:      '#9ca3af',
  textMuted:    '#6b7280',
  border:       '#2a2a2a',
  success:      '#00D87A',
  danger:       '#ef4444',
  gradientStart: '#00D87A',
  gradientEnd:   '#06B6D4',
  glowSurface:   'rgba(0, 216, 122, 0.06)',
};

export const GRADIENTS = {
  primary: ['#00D87A', '#06B6D4'],
};
```

- [ ] **Step 3: Arrancar la app y verificar que no hay errores de importación**

```bash
npm start
```

Abrir en dispositivo/emulador. La app debe iniciar sin errores (el fondo cambia levemente de `#0f0f0f` a `#0a0a0a`).

- [ ] **Step 4: Commit**

```bash
git add constants/colors.js package.json package-lock.json
git commit -m "feat: add gradient tokens and install expo-linear-gradient deps"
```

---

## Task 2: Crear componente GradientText

**Files:**
- Create: `components/GradientText.js`

- [ ] **Step 1: Crear el archivo**

```jsx
import React from 'react';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from 'react-native';
import { GRADIENTS } from '../constants/colors';

export default function GradientText({ style, children, ...props }) {
  return (
    <MaskedView maskElement={<Text style={style} {...props}>{children}</Text>}>
      <LinearGradient
        colors={GRADIENTS.primary}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <Text style={[style, { opacity: 0 }]} {...props}>{children}</Text>
      </LinearGradient>
    </MaskedView>
  );
}
```

- [ ] **Step 2: Verificar que el archivo no tiene errores de sintaxis**

```bash
node -e "require('./components/GradientText.js')" 2>&1 || echo "syntax ok (module error expected in node)"
```

No debe haber SyntaxError. El "module not found" para React Native es esperado fuera de Expo.

- [ ] **Step 3: Commit**

```bash
git add components/GradientText.js
git commit -m "feat: add GradientText reusable component"
```

---

## Task 3: ProgressBar — fill con gradiente

**Files:**
- Modify: `components/ProgressBar.js`

- [ ] **Step 1: Actualizar ProgressBar.js**

Agregar el import y reemplazar el `<View>` del fill por `<LinearGradient>`:

```jsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, GRADIENTS } from '../constants/colors';

export default function ProgressBar({ current, total, label }) {
  const pct = total > 0 ? (current / total) * 100 : 0;

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        {label ? <Text style={styles.label}>{label}</Text> : null}
        <Text style={styles.count}>
          <Text style={styles.countAccent}>{current}</Text>/{total}
        </Text>
      </View>
      <View style={styles.track}>
        <LinearGradient
          colors={GRADIENTS.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.fill, { width: `${pct}%` }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  label: {
    color: COLORS.textSub,
    fontSize: 12,
    fontWeight: '600',
  },
  count: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  countAccent: {
    color: COLORS.accent,
    fontWeight: '900',
  },
  track: {
    height: 5,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
});
```

- [ ] **Step 2: Verificar en la app**

Navegar a cualquier RoutineScreen y luego iniciar un workout. La barra de progreso del workout debe mostrar el fill con gradiente verde→cian en lugar de verde sólido.

- [ ] **Step 3: Commit**

```bash
git add components/ProgressBar.js
git commit -m "feat: gradient fill in ProgressBar"
```

---

## Task 4: ExerciseItem — badge con gradiente

**Files:**
- Modify: `components/ExerciseItem.js`

- [ ] **Step 1: Leer el archivo actual**

Leer `components/ExerciseItem.js` para verificar los nombres exactos de estilos antes de editar.

- [ ] **Step 2: Actualizar ExerciseItem.js**

Reemplazar el contenido completo:

```jsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, GRADIENTS } from '../constants/colors';

export default function ExerciseItem({ exercise, index }) {
  return (
    <View style={styles.row}>
      <LinearGradient
        colors={['rgba(0,216,122,0.2)', 'rgba(6,182,212,0.1)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.badge}
      >
        <Text style={styles.badgeNum}>{index + 1}</Text>
      </LinearGradient>

      <View style={styles.info}>
        <Text style={styles.name}>{exercise.name}</Text>
        <Text style={styles.detail}>
          {exercise.sets} series × {exercise.reps} reps · {exercise.rest}s descanso
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  badge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    borderWidth: 1,
    borderColor: 'rgba(0,216,122,0.35)',
  },
  badgeNum: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '900',
  },
  info: {
    flex: 1,
  },
  name: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 3,
  },
  detail: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
});
```

- [ ] **Step 3: Verificar en la app**

Navegar a cualquier RoutineScreen. Los badges numéricos deben mostrar un fondo con tinte gradiente en lugar del verde opaco anterior.

- [ ] **Step 4: Commit**

```bash
git add components/ExerciseItem.js
git commit -m "feat: gradient badge in ExerciseItem"
```

---

## Task 5: WorkoutCard — borde gradiente y chip

**Files:**
- Modify: `components/WorkoutCard.js`

- [ ] **Step 1: Actualizar WorkoutCard.js**

Reemplazar el contenido completo:

```jsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, GRADIENTS } from '../constants/colors';

export default function WorkoutCard({ routine, onPress, isCustom = false, onEdit, onDelete }) {
  const totalSets = routine.exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const exercisePreview = routine.exercises
    .slice(0, 2)
    .map((ex) => ex.name)
    .join(' · ');

  return (
    <LinearGradient
      colors={['rgba(0,216,122,0.3)', 'rgba(6,182,212,0.1)', 'transparent']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradientBorder}
    >
      <View style={styles.card}>
        <View style={styles.glow} />
        <TouchableOpacity style={styles.pressableArea} onPress={onPress} activeOpacity={0.75}>
          <View style={styles.topRow}>
            <LinearGradient
              colors={isCustom
                ? ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']
                : ['rgba(0,216,122,0.18)', 'rgba(6,182,212,0.08)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.dayChip, isCustom && styles.customChip]}
            >
              <Text style={styles.dayChipText}>{isCustom ? 'Personalizada' : 'Rutina'}</Text>
            </LinearGradient>
            <Text style={styles.arrow}>+</Text>
          </View>
          <Text style={styles.name}>{routine.name}</Text>
          <Text style={styles.meta}>
            {routine.exercises.length} ejercicios · {totalSets} series
          </Text>
          <Text style={styles.preview}>
            {exercisePreview}
            {routine.exercises.length > 2 ? '...' : ''}
          </Text>
        </TouchableOpacity>

        {isCustom ? (
          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.secondaryAction} onPress={onEdit} activeOpacity={0.85}>
              <Text style={styles.secondaryActionText}>Editar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.dangerAction} onPress={onDelete} activeOpacity={0.85}>
              <Text style={styles.dangerActionText}>Eliminar</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientBorder: {
    borderRadius: 23,
    padding: 1,
    marginVertical: 8,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 20,
    overflow: 'hidden',
  },
  pressableArea: {
    flex: 1,
  },
  glow: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: COLORS.accentMuted,
    top: -56,
    right: -30,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  dayChip: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.accentDim,
  },
  customChip: {
    borderColor: 'rgba(255,255,255,0.14)',
  },
  dayChipText: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  name: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
  },
  meta: {
    color: COLORS.textSub,
    fontSize: 13,
    marginTop: 6,
  },
  preview: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 12,
    maxWidth: '90%',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    gap: 10,
  },
  secondaryAction: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  secondaryActionText: {
    color: COLORS.textSub,
    fontSize: 12,
    fontWeight: '800',
  },
  dangerAction: {
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.2)',
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  dangerActionText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '800',
  },
  arrow: {
    color: COLORS.accent,
    fontSize: 24,
    fontWeight: '800',
  },
});
```

- [ ] **Step 2: Verificar en la app**

Ir a HomeScreen. Las cards de rutinas deben tener un borde con gradiente verde→cian en la esquina superior izquierda. El chip "RUTINA" debe tener un tinte gradiente.

- [ ] **Step 3: Commit**

```bash
git add components/WorkoutCard.js
git commit -m "feat: gradient border and chip in WorkoutCard"
```

---

## Task 6: ExerciseDisplay — altura flex, tipografía, gradientes y animaciones de serie

**Files:**
- Modify: `components/ExerciseDisplay.js`

- [ ] **Step 1: Reemplazar ExerciseDisplay.js completo**

```jsx
import React, { useState, useRef, useEffect } from 'react';
import { Animated, View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import GradientText from './GradientText';
import { COLORS, GRADIENTS } from '../constants/colors';

export default function ExerciseDisplay({ exercise, currentSet, scaleAnim }) {
  const completedSets = Math.max(0, currentSet - 1);

  // Flash overlay animation
  const flashAnim = useRef(new Animated.Value(0)).current;

  // Flip animation for set number
  const flipTranslateY = useRef(new Animated.Value(0)).current;
  const flipOpacity = useRef(new Animated.Value(1)).current;
  const [displaySet, setDisplaySet] = useState(currentSet);
  const prevSetRef = useRef(currentSet);

  useEffect(() => {
    if (prevSetRef.current === currentSet) return;
    prevSetRef.current = currentSet;

    // Flash
    Animated.sequence([
      Animated.timing(flashAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
      Animated.timing(flashAnim, { toValue: 0, duration: 140, useNativeDriver: true }),
    ]).start();

    // Flip exit
    Animated.parallel([
      Animated.timing(flipTranslateY, { toValue: -10, duration: 110, useNativeDriver: true }),
      Animated.timing(flipOpacity, { toValue: 0, duration: 110, useNativeDriver: true }),
    ]).start(() => {
      flipTranslateY.setValue(10);
      setDisplaySet(currentSet);
      // Flip enter
      Animated.parallel([
        Animated.timing(flipTranslateY, { toValue: 0, duration: 120, useNativeDriver: true }),
        Animated.timing(flipOpacity, { toValue: 1, duration: 120, useNativeDriver: true }),
      ]).start();
    });
  }, [currentSet]);

  const progressPct = exercise.sets > 0 ? (completedSets / exercise.sets) * 100 : 0;

  return (
    <Animated.View style={[styles.container, { transform: [{ scale: scaleAnim }] }]}>
      {/* Flash overlay */}
      <Animated.View
        style={[styles.flashOverlay, { opacity: flashAnim }]}
        pointerEvents="none"
      />

      {/* Background gradient */}
      <LinearGradient
        colors={[COLORS.glowSurface, 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.header}>
        <Text style={styles.kicker}>Ejercicio actual</Text>
        <Text style={styles.name} adjustsFontSizeToFit numberOfLines={2}>
          {exercise.name}
        </Text>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Animated.View style={{ transform: [{ translateY: flipTranslateY }], opacity: flipOpacity }}>
            <GradientText style={styles.statValue}>
              {displaySet}
            </GradientText>
          </Animated.View>
          <Text style={styles.statTotal}>/{exercise.sets}</Text>
          <Text style={styles.statLabel}>SERIE</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.stat}>
          <GradientText style={styles.statValue}>{exercise.reps}</GradientText>
          <Text style={styles.statLabel}>REPS</Text>
        </View>
      </View>

      <View style={styles.setProgress}>
        <View style={styles.setProgressHeader}>
          <Text style={styles.setProgressLabel}>Series completadas</Text>
          <Text style={styles.setProgressCount}>
            {completedSets}/{exercise.sets}
          </Text>
        </View>

        <View style={styles.track}>
          <LinearGradient
            colors={GRADIENTS.primary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.trackFill, { width: `${progressPct}%` }]}
          />
        </View>

        <View style={styles.dotsRow}>
          {Array.from({ length: exercise.sets }).map((_, i) => {
            const isDone = i < currentSet - 1;
            const isActive = i === currentSet - 1;
            if (isDone || isActive) {
              return (
                <LinearGradient
                  key={i}
                  colors={GRADIENTS.primary}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.dot, isActive ? styles.dotActive : styles.dotDone]}
                />
              );
            }
            return <View key={i} style={[styles.dot, styles.dotPending]} />;
          })}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    paddingHorizontal: 20,
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0,216,122,0.1)',
    overflow: 'hidden',
  },
  flashOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.accentMuted,
    borderRadius: 14,
    zIndex: 10,
  },
  header: {
    width: '100%',
    alignItems: 'center',
  },
  kicker: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: 16,
  },
  name: {
    color: COLORS.text,
    fontSize: 48,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 54,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginVertical: 30,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 64,
    fontWeight: '900',
    lineHeight: 70,
  },
  statTotal: {
    color: COLORS.textMuted,
    fontSize: 28,
    fontWeight: '600',
    marginTop: -4,
  },
  statLabel: {
    color: COLORS.textSub,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 8,
  },
  divider: {
    width: 1,
    height: 88,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  setProgress: {
    width: '100%',
    paddingHorizontal: 6,
  },
  setProgressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  setProgressLabel: {
    color: COLORS.textSub,
    fontSize: 13,
    fontWeight: '700',
  },
  setProgressCount: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '900',
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.09)',
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 3,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
    width: '100%',
  },
  dot: {
    flex: 1,
    maxWidth: 38,
    minWidth: 12,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  dotDone: {},
  dotActive: {
    opacity: 0.65,
    maxWidth: 42,
  },
  dotPending: {
    backgroundColor: 'rgba(255,255,255,0.09)',
  },
});
```

- [ ] **Step 2: Verificar en la app**

Iniciar un workout. El card del ejercicio debe:
- Ocupar todo el espacio entre la barra de progreso y el botón (sin espacio muerto)
- Mostrar el nombre del ejercicio en `fontSize: 48`
- Mostrar los números de serie y reps con gradiente verde→cian
- Al completar una serie, el número de serie debe hacer flip (sale arriba, entra desde abajo) y el card debe flashear brevemente

- [ ] **Step 3: Commit**

```bash
git add components/ExerciseDisplay.js components/GradientText.js
git commit -m "feat: ExerciseDisplay full height, gradient stats, flash+flip animation"
```

---

## Task 7: WorkoutScreen — botón gradiente y bounce mejorado

**Files:**
- Modify: `screens/WorkoutScreen.js`

- [ ] **Step 1: Agregar import de LinearGradient y GRADIENTS**

Al inicio de `screens/WorkoutScreen.js`, agregar:

```js
import { LinearGradient } from 'expo-linear-gradient';
import { GRADIENTS } from '../constants/colors';
```

- [ ] **Step 2: Actualizar triggerSetAnimation() para bounce más pronunciado**

Localizar `triggerSetAnimation` (alrededor de línea 304) y reemplazarla:

```js
const triggerSetAnimation = () => {
  Animated.sequence([
    Animated.spring(scaleAnim, {
      toValue: 1.055,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }),
    Animated.spring(scaleAnim, {
      toValue: 0.975,
      useNativeDriver: true,
      speed: 60,
      bounciness: 2,
    }),
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
      bounciness: 3,
    }),
  ]).start();
};
```

- [ ] **Step 3: Actualizar exerciseSection y el Animated.View wrapper para que ExerciseDisplay pueda crecer con flex:1**

Localizar el bloque `{/* Exercise display */}` en el render (alrededor de línea 481) y reemplazarlo:

```jsx
{/* Exercise display */}
<View style={styles.exerciseSection} {...swipePanResponder.panHandlers}>
  <Animated.View style={[styles.exerciseSectionInner, { transform: [{ translateX: swipeTranslate }] }]}>
    <ExerciseDisplay
      exercise={exercise}
      currentSet={currentSet}
      scaleAnim={scaleAnim}
    />
  </Animated.View>
</View>
```

Actualizar los estilos relacionados en el `StyleSheet`:

```js
exerciseSection: {
  flex: 1,
  paddingHorizontal: 16,
  paddingVertical: 4,
},
exerciseSectionInner: {
  flex: 1,
},
```

- [ ] **Step 4: Reemplazar el botón "COMPLETAR SERIE" por versión con gradiente**

Localizar el bloque del botón en el render (alrededor de línea 492) y reemplazar:

```jsx
{/* Bottom controls */}
<View style={[styles.controls, { paddingBottom: insets.bottom + 40 }]}>
  <TouchableOpacity
    onPress={handleCompleteSet}
    activeOpacity={0.85}
    style={styles.completeBtnOuter}
  >
    <LinearGradient
      colors={GRADIENTS.primary}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.completeBtn}
    >
      <Text style={styles.completeBtnText}>COMPLETAR SERIE</Text>
    </LinearGradient>
  </TouchableOpacity>
</View>
```

- [ ] **Step 5: Actualizar los estilos del botón**

En el `StyleSheet.create`, localizar `completeBtn` y reemplazar:

```js
completeBtnOuter: {
  borderRadius: 18,
  elevation: 10,
  shadowColor: COLORS.accent,
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.6,
  shadowRadius: 16,
},
completeBtn: {
  paddingVertical: 22,
  borderRadius: 18,
  alignItems: 'center',
},
completeBtnText: {
  color: '#000',
  fontSize: 18,
  fontWeight: '900',
  letterSpacing: 1.5,
},
```

- [ ] **Step 5: Verificar en la app**

El botón "COMPLETAR SERIE" debe mostrar el gradiente verde→cian. Al completar una serie, el bounce del card debe ser levemente más pronunciado (1.055 en lugar de 1.04).

- [ ] **Step 6: Commit**

```bash
git add screens/WorkoutScreen.js
git commit -m "feat: gradient button and enhanced bounce in WorkoutScreen"
```

---

## Task 8: RestTimer — círculo gradiente, urgencia progresiva, barra gradiente

**Files:**
- Modify: `components/RestTimer.js`

- [ ] **Step 1: Reemplazar RestTimer.js completo**

```jsx
import React, { useRef, useEffect } from 'react';
import { Animated, View, Text, TouchableOpacity, StyleSheet, PanResponder } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import GradientText from './GradientText';
import { COLORS, GRADIENTS } from '../constants/colors';

export default function RestTimer({ timeLeft, totalTime, nextExercise, onSkip }) {
  const swipeTranslate = useRef(new Animated.Value(0)).current;
  const tickAnim = useRef(new Animated.Value(1)).current;
  const glowOpacity = useRef(new Animated.Value(0.2)).current;
  const fillPct = totalTime > 0 ? (timeLeft / totalTime) * 100 : 0;
  const isAlmostDone = timeLeft <= 5 && timeLeft > 0;
  const skipRef = useRef(onSkip);
  skipRef.current = onSkip;

  // Micro-pulse on each tick + glow urgency
  useEffect(() => {
    if (timeLeft <= 0) return;

    // Pulse the number
    Animated.sequence([
      Animated.spring(tickAnim, { toValue: 1.04, useNativeDriver: true, speed: 80, bounciness: 2 }),
      Animated.spring(tickAnim, { toValue: 1, useNativeDriver: true, speed: 80, bounciness: 2 }),
    ]).start();

    // Glow intensifies in last 10 seconds
    const urgency = totalTime > 0
      ? Math.max(0, 1 - (timeLeft / Math.min(totalTime, 10)))
      : 0;
    Animated.timing(glowOpacity, {
      toValue: 0.2 + urgency * 0.5,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [timeLeft]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.5,
      onPanResponderMove: (_, { dx }) => {
        swipeTranslate.setValue(dx * 0.58);
      },
      onPanResponderRelease: (_, { dx, vx }) => {
        Animated.spring(swipeTranslate, {
          toValue: 0,
          useNativeDriver: true,
          tension: 95,
          friction: 9,
        }).start();
        if (Math.abs(dx) > 84 || Math.abs(vx) > 0.45) {
          skipRef.current();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(swipeTranslate, { toValue: 0, useNativeDriver: true, tension: 95, friction: 9 }).start();
      },
    })
  ).current;

  return (
    <Animated.View
      style={[styles.container, { transform: [{ translateX: swipeTranslate }] }]}
      {...panResponder.panHandlers}
    >
      <GradientText style={styles.title}>DESCANSÁ</GradientText>

      {/* Circle with gradient border */}
      <View style={styles.circleWrap}>
        {/* Glow layer behind circle */}
        <Animated.View style={[styles.circleGlow, { opacity: glowOpacity }]} />
        <LinearGradient
          colors={GRADIENTS.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.circleGradientBorder}
        >
          <View style={[styles.circleInner, isAlmostDone && styles.circleInnerActive]}>
            <Animated.View style={{ transform: [{ scale: tickAnim }] }}>
              <GradientText style={styles.timeNum}>{timeLeft}</GradientText>
            </Animated.View>
            <Text style={styles.timeSub}>seg</Text>
          </View>
        </LinearGradient>
      </View>

      <View style={styles.trackWrap}>
        <View style={styles.track}>
          <LinearGradient
            colors={GRADIENTS.primary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.fill, { width: `${fillPct}%` }]}
          />
        </View>
        <Text style={styles.trackLabel}>{timeLeft}s restantes</Text>
      </View>

      {nextExercise ? (
        <View style={styles.nextBox}>
          <Text style={styles.nextLabel}>A continuación</Text>
          <Text style={styles.nextName}>{nextExercise.name}</Text>
        </View>
      ) : null}

      <TouchableOpacity style={styles.skipBtn} onPress={onSkip} activeOpacity={0.8}>
        <Text style={styles.skipText}>Saltar descanso</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 3,
    marginBottom: 36,
  },
  circleWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 36,
  },
  circleGlow: {
    position: 'absolute',
    width: 192,
    height: 192,
    borderRadius: 96,
    backgroundColor: COLORS.accent,
  },
  circleGradientBorder: {
    width: 168,
    height: 168,
    borderRadius: 84,
    padding: 4,
  },
  circleInner: {
    flex: 1,
    borderRadius: 80,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleInnerActive: {
    backgroundColor: COLORS.accentMuted,
  },
  timeNum: {
    fontSize: 58,
    fontWeight: '900',
    lineHeight: 64,
  },
  timeSub: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  trackWrap: {
    width: '80%',
    marginBottom: 32,
  },
  track: {
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  trackLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  nextBox: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 32,
    alignItems: 'center',
    width: '80%',
  },
  nextLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 4,
  },
  nextName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  skipBtn: {
    width: '80%',
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  skipText: {
    color: COLORS.textSub,
    fontSize: 16,
    fontWeight: '600',
  },
});
```

- [ ] **Step 2: Verificar en la app**

Completar una serie para entrar en descanso. Verificar:
- El círculo tiene borde gradiente verde→cian
- El número pulsa suavemente en cada segundo
- A medida que se acerca el final, el glow detrás del círculo se intensifica
- "DESCANSÁ" muestra gradiente de texto
- La barra de progreso muestra fill con gradiente

- [ ] **Step 3: Commit**

```bash
git add components/RestTimer.js
git commit -m "feat: gradient circle, urgency glow and pulse in RestTimer"
```

---

## Task 9: WorkoutScreen — countdown animado

**Files:**
- Modify: `screens/WorkoutScreen.js`

- [ ] **Step 1: Agregar imports de GradientText**

```js
import GradientText from '../components/GradientText';
```

- [ ] **Step 2: Agregar animated values para el countdown**

Dentro de la función del componente, después de los refs existentes, agregar:

```js
const cdScaleAnim = useRef(new Animated.Value(0.6)).current;
const cdOpacityAnim = useRef(new Animated.Value(0)).current;
```

- [ ] **Step 3: Agregar useEffect para la animación de entrada del countdown**

Después del `useEffect` del countdown existente (el que maneja `playCountdownBeep`), agregar:

```js
// Countdown enter animation per tick
useEffect(() => {
  if (countdown === null) return;
  cdScaleAnim.setValue(0.6);
  cdOpacityAnim.setValue(0);
  Animated.parallel([
    Animated.spring(cdScaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      damping: 10,
      stiffness: 200,
    }),
    Animated.timing(cdOpacityAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
  ]).start();
}, [countdown]);
```

- [ ] **Step 4: Reemplazar el render de la pantalla countdown**

Localizar el bloque `if (countdown !== null)` y reemplazarlo:

```jsx
if (countdown !== null) {
  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <View style={styles.countdownWrap}>
        <GradientText style={styles.countdownLabel}>COMENZANDO</GradientText>
        <LinearGradient
          colors={GRADIENTS.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.countdownRingGradient}
        >
          <View style={styles.countdownRingInner}>
            <Animated.View style={{
              transform: [{ scale: cdScaleAnim }],
              opacity: cdOpacityAnim,
            }}>
              <GradientText style={styles.countdownNum}>{countdown}</GradientText>
            </Animated.View>
          </View>
        </LinearGradient>
        <Text style={styles.countdownSub}>{exercise?.name}</Text>
      </View>
    </SafeAreaView>
  );
}
```

- [ ] **Step 5: Actualizar estilos del countdown**

Reemplazar los estilos de countdown en el `StyleSheet`:

```js
countdownWrap: {
  flex: 1,
  alignItems: 'center',
  justifyContent: 'center',
  paddingHorizontal: 24,
},
countdownLabel: {
  fontSize: 13,
  fontWeight: '700',
  letterSpacing: 3,
  marginBottom: 32,
},
countdownRingGradient: {
  width: 200,
  height: 200,
  borderRadius: 100,
  padding: 4,
  marginBottom: 28,
},
countdownRingInner: {
  flex: 1,
  borderRadius: 96,
  backgroundColor: COLORS.bg,
  alignItems: 'center',
  justifyContent: 'center',
},
countdownNum: {
  fontSize: 110,
  fontWeight: '900',
  lineHeight: 120,
},
countdownSub: {
  color: COLORS.textSub,
  fontSize: 18,
  fontWeight: '600',
  textAlign: 'center',
},
```

- [ ] **Step 6: Verificar en la app**

Iniciar un workout con countdown activado. Cada número (3, 2, 1) debe entrar con un spring suave desde escala pequeña. El ring alrededor del número debe mostrar borde gradiente. El label "COMENZANDO" y el número deben tener gradiente de texto.

- [ ] **Step 7: Commit**

```bash
git add screens/WorkoutScreen.js
git commit -m "feat: animated countdown with gradient ring in WorkoutScreen"
```

---

## Task 10: WorkoutScreen — pantalla de fin con animaciones staggered

**Files:**
- Modify: `screens/WorkoutScreen.js`

- [ ] **Step 1: Agregar animated values para la pantalla de fin**

Después de los refs del countdown (agregados en Task 9), agregar:

```js
const badgeScaleAnim = useRef(new Animated.Value(0)).current;
const titleOpacityAnim = useRef(new Animated.Value(0)).current;
const titleTranslateAnim = useRef(new Animated.Value(20)).current;
const subtitleOpacityAnim = useRef(new Animated.Value(0)).current;
const subtitleTranslateAnim = useRef(new Animated.Value(20)).current;
const btnOpacityAnim = useRef(new Animated.Value(0)).current;
const btnTranslateAnim = useRef(new Animated.Value(20)).current;
const badgeGlowAnim = useRef(new Animated.Value(0.3)).current;
const particleAnims = useRef(
  Array.from({ length: 8 }, () => new Animated.Value(0))
).current;
const [displayTime, setDisplayTime] = useState(0);
```

- [ ] **Step 2: Agregar useEffect para la secuencia de animación al completar**

```js
useEffect(() => {
  if (!isComplete) return;

  // Reset all values
  badgeScaleAnim.setValue(0);
  titleOpacityAnim.setValue(0);
  titleTranslateAnim.setValue(20);
  subtitleOpacityAnim.setValue(0);
  subtitleTranslateAnim.setValue(20);
  btnOpacityAnim.setValue(0);
  btnTranslateAnim.setValue(20);
  particleAnims.forEach((a) => a.setValue(0));
  setDisplayTime(0);

  // Badge bounce
  Animated.spring(badgeScaleAnim, {
    toValue: 1,
    damping: 8,
    stiffness: 180,
    useNativeDriver: true,
  }).start();

  // Badge glow loop (starts after badge appears)
  setTimeout(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(badgeGlowAnim, { toValue: 0.7, duration: 1000, useNativeDriver: true }),
        Animated.timing(badgeGlowAnim, { toValue: 0.3, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, 400);

  // Title
  setTimeout(() => {
    Animated.parallel([
      Animated.timing(titleOpacityAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.timing(titleTranslateAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();
  }, 200);

  // Subtitle (routine name)
  setTimeout(() => {
    Animated.parallel([
      Animated.timing(subtitleOpacityAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.timing(subtitleTranslateAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();
  }, 350);

  // Time counter
  setTimeout(() => {
    const target = elapsedSeconds;
    const steps = 50;
    let step = 0;
    const interval = setInterval(() => {
      step++;
      setDisplayTime(Math.floor((step / steps) * target));
      if (step >= steps) {
        clearInterval(interval);
        setDisplayTime(target);
      }
    }, 16);
  }, 500);

  // Particles
  setTimeout(() => {
    particleAnims.forEach((anim, i) => {
      Animated.timing(anim, {
        toValue: 1,
        duration: 700,
        delay: i * 80,
        useNativeDriver: true,
      }).start();
    });
  }, 600);

  // Button
  setTimeout(() => {
    Animated.parallel([
      Animated.timing(btnOpacityAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.timing(btnTranslateAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();
  }, 800);
}, [isComplete]);
```

- [ ] **Step 3: Agregar constante de configuración de partículas**

Fuera del componente, antes del `StyleSheet.create`:

```js
const PARTICLE_CONFIGS = [
  { dx: 0,   dy: -70 },
  { dx: 50,  dy: -50 },
  { dx: 70,  dy: 0   },
  { dx: 50,  dy: 50  },
  { dx: 0,   dy: 70  },
  { dx: -50, dy: 50  },
  { dx: -70, dy: 0   },
  { dx: -50, dy: -50 },
];
```

- [ ] **Step 4: Reemplazar el render de la pantalla de fin**

Localizar el bloque `if (isComplete)` y reemplazarlo:

```jsx
if (isComplete) {
  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <View style={styles.completeWrap}>
        {/* Badge con partículas */}
        <View style={styles.badgeContainer}>
          {particleAnims.map((anim, i) => (
            <Animated.View
              key={i}
              style={[styles.particle, {
                backgroundColor: i % 2 === 0 ? COLORS.accent : COLORS.gradientEnd,
                transform: [
                  {
                    translateX: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, PARTICLE_CONFIGS[i].dx],
                    }),
                  },
                  {
                    translateY: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, PARTICLE_CONFIGS[i].dy],
                    }),
                  },
                  {
                    rotate: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '360deg'],
                    }),
                  },
                ],
                opacity: anim.interpolate({
                  inputRange: [0, 0.4, 1],
                  outputRange: [1, 0.8, 0],
                }),
              }]}
            />
          ))}

          <Animated.View style={{ transform: [{ scale: badgeScaleAnim }] }}>
            <Animated.View style={[styles.completeBadgeGlow, { opacity: badgeGlowAnim }]} />
            <LinearGradient
              colors={GRADIENTS.primary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.completeBadgeGradientBorder}
            >
              <View style={styles.completeBadgeInner}>
                <GradientText style={styles.completeBadgeText}>✓</GradientText>
              </View>
            </LinearGradient>
          </Animated.View>
        </View>

        <Animated.Text
          style={[styles.completeTitle, {
            opacity: titleOpacityAnim,
            transform: [{ translateY: titleTranslateAnim }],
          }]}
        >
          Rutina completada
        </Animated.Text>

        <Animated.Text
          style={[styles.completeSub, {
            opacity: subtitleOpacityAnim,
            transform: [{ translateY: subtitleTranslateAnim }],
          }]}
        >
          {routine.name}
        </Animated.Text>

        <GradientText style={styles.completeTime}>
          {formatDuration(displayTime)}
        </GradientText>

        <Animated.View style={{
          opacity: btnOpacityAnim,
          transform: [{ translateY: btnTranslateAnim }],
        }}>
          <TouchableOpacity onPress={returnToHome} activeOpacity={0.85}>
            <LinearGradient
              colors={GRADIENTS.primary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.doneBtn}
            >
              <Text style={styles.doneBtnText}>Volver al inicio</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}
```

- [ ] **Step 5: Agregar / actualizar estilos de la pantalla de fin**

Reemplazar los estilos del bloque `// ── Completion ──` en el `StyleSheet`:

```js
completeWrap: {
  flex: 1,
  alignItems: 'center',
  justifyContent: 'center',
  padding: 24,
},
badgeContainer: {
  width: 120,
  height: 120,
  alignItems: 'center',
  justifyContent: 'center',
  marginBottom: 28,
},
particle: {
  position: 'absolute',
  width: 7,
  height: 7,
  borderRadius: 3,
},
completeBadgeGlow: {
  position: 'absolute',
  width: 130,
  height: 130,
  borderRadius: 65,
  backgroundColor: COLORS.accent,
},
completeBadgeGradientBorder: {
  width: 114,
  height: 114,
  borderRadius: 57,
  padding: 3,
},
completeBadgeInner: {
  flex: 1,
  borderRadius: 54,
  backgroundColor: COLORS.accentMuted,
  alignItems: 'center',
  justifyContent: 'center',
},
completeBadgeText: {
  fontSize: 50,
  fontWeight: '900',
  lineHeight: 56,
},
completeTitle: {
  color: COLORS.text,
  fontSize: 30,
  fontWeight: '900',
  marginBottom: 8,
},
completeSub: {
  color: COLORS.textSub,
  fontSize: 16,
  marginBottom: 12,
  textAlign: 'center',
},
completeTime: {
  fontSize: 34,
  fontWeight: '900',
  marginBottom: 44,
},
doneBtn: {
  paddingHorizontal: 48,
  paddingVertical: 18,
  borderRadius: 30,
},
doneBtnText: {
  color: '#000',
  fontWeight: '900',
  fontSize: 16,
},
```

- [ ] **Step 6: Verificar en la app**

Completar un workout entero. La pantalla de fin debe mostrar:
- El badge ✓ aparece con bounce desde escala 0
- El título, subtítulo y tiempo aparecen en stagger con slide-up
- El tiempo cuenta desde 00:00 hasta el tiempo real en ~800ms
- Ocho partículas explotan desde el badge y se desvanecen
- El badge tiene un glow pulsante continuo
- El botón aparece último

- [ ] **Step 7: Commit**

```bash
git add screens/WorkoutScreen.js
git commit -m "feat: staggered completion screen with particles and counter animation"
```

---

## Task 11: HomeScreen — logo gradiente, hero gradiente, FAB gradiente

**Files:**
- Modify: `screens/HomeScreen.js`

- [ ] **Step 1: Agregar imports**

Al inicio del archivo, agregar:

```js
import { LinearGradient } from 'expo-linear-gradient';
import GradientText from '../components/GradientText';
import { GRADIENTS } from '../constants/colors';
```

- [ ] **Step 2: Actualizar HeroBanner para usar gradientes**

Localizar el componente `HeroBanner` y reemplazar su contenido completo:

```jsx
function HeroBanner({ routineCount, exerciseCount, setCount }) {
  return (
    <LinearGradient
      colors={['rgba(0,216,122,0.25)', 'rgba(6,182,212,0.08)', 'transparent']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={hero.gradientBorder}
    >
      <View style={hero.card}>
        <LinearGradient
          colors={GRADIENTS.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={hero.accentBar}
        />
        <View style={hero.glowLarge} />
        <View style={hero.glowSmall} />

        <View style={hero.body}>
          <LinearGradient
            colors={['rgba(0,216,122,0.15)', 'rgba(6,182,212,0.08)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={hero.badge}
          >
            <Text style={hero.badgeText}>PLAN ACTIVO</Text>
          </LinearGradient>

          <View style={hero.textBlock}>
            <Text style={hero.appTitle}>Entrena con una rutina clara y simple</Text>
            <Text style={hero.tagline}>
              Elegi tu dia, entra rapido a cada bloque y organiza tu progreso desde un
              inicio mas limpio.
            </Text>
          </View>
        </View>

        <View style={hero.statsRow}>
          <View style={hero.stat}>
            <GradientText style={hero.statNum}>{routineCount}</GradientText>
            <Text style={hero.statLbl}>Rutinas</Text>
          </View>
          <View style={hero.statSep} />
          <View style={hero.stat}>
            <GradientText style={hero.statNum}>{exerciseCount}</GradientText>
            <Text style={hero.statLbl}>Ejercicios</Text>
          </View>
          <View style={hero.statSep} />
          <View style={hero.stat}>
            <GradientText style={hero.statNum}>{setCount}</GradientText>
            <Text style={hero.statLbl}>Series</Text>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}
```

- [ ] **Step 3: Actualizar estilos de hero**

En `const hero = StyleSheet.create({...})`, agregar `gradientBorder` y actualizar `card`, `accentBar` y `badge`:

```js
gradientBorder: {
  borderRadius: 29,
  padding: 1,
},
card: {
  backgroundColor: COLORS.card,
  borderRadius: 28,
  overflow: 'hidden',
  position: 'relative',
},
accentBar: {
  height: 4,
},
badge: {
  alignSelf: 'flex-start',
  borderWidth: 1,
  borderColor: 'rgba(0,216,122,0.3)',
  paddingHorizontal: 12,
  paddingVertical: 7,
  borderRadius: 999,
  marginBottom: 16,
},
```

- [ ] **Step 4: Actualizar el logo del header y el FAB**

Localizar el bloque del header en el `ListHeaderComponent` y actualizar el logo:

```jsx
<View style={styles.appHeader}>
  <LinearGradient
    colors={GRADIENTS.primary}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={styles.appLogoGradient}
  >
    <Image
      source={require('../assets/icon.png')}
      style={styles.appLogo}
      resizeMode="cover"
    />
  </LinearGradient>
  <View>
    <Text style={styles.appHeaderTitle}>RutinApp</Text>
  </View>
</View>
```

Localizar el FAB y reemplazarlo:

```jsx
<TouchableOpacity
  style={[styles.fab, { bottom: insets.bottom + 40 }]}
  onPress={() => navigation.navigate('CreateRoutine')}
  activeOpacity={0.85}
>
  <LinearGradient
    colors={GRADIENTS.primary}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={StyleSheet.absoluteFill}
  />
  <Text style={styles.fabText}>+ Nueva Rutina</Text>
</TouchableOpacity>
```

- [ ] **Step 5: Actualizar estilos del header/FAB**

En `const styles = StyleSheet.create({...})`:

```js
appLogoGradient: {
  width: 44,
  height: 44,
  borderRadius: 12,
  marginRight: 12,
  overflow: 'hidden',
  alignItems: 'center',
  justifyContent: 'center',
},
appLogo: {
  width: 44,
  height: 44,
},
fab: {
  position: 'absolute',
  bottom: 28,
  alignSelf: 'center',
  paddingHorizontal: 32,
  paddingVertical: 15,
  borderRadius: 30,
  overflow: 'hidden',
  elevation: 8,
  shadowColor: COLORS.accent,
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.55,
  shadowRadius: 10,
},
fabText: {
  color: '#000',
  fontWeight: '800',
  fontSize: 15,
},
```

- [ ] **Step 6: Verificar en la app**

Ir a HomeScreen. Verificar:
- Logo con fondo gradiente verde→cian
- Barra superior del hero con gradiente
- Números de stats con gradiente de texto
- FAB con gradiente
- Badge "PLAN ACTIVO" con tinte gradiente

- [ ] **Step 7: Commit**

```bash
git add screens/HomeScreen.js
git commit -m "feat: gradient logo, hero stats and FAB in HomeScreen"
```

---

## Task 12: RoutineScreen — modal gradiente y botón gradiente

**Files:**
- Modify: `screens/RoutineScreen.js`

- [ ] **Step 1: Leer el archivo actual para verificar la estructura del modal y el botón**

Leer `screens/RoutineScreen.js` completo antes de editar.

- [ ] **Step 2: Agregar imports**

```js
import { LinearGradient } from 'expo-linear-gradient';
import GradientText from '../components/GradientText';
import { GRADIENTS } from '../constants/colors';
```

- [ ] **Step 3: Actualizar el modal de configuración de descanso**

Localizar el `View` que contiene el título "Configurar descanso" y los dos `ScrubberInput`. Envolver ese View en un `LinearGradient`:

```jsx
<LinearGradient
  colors={[COLORS.glowSurface, COLORS.card]}
  start={{ x: 0, y: 0 }}
  end={{ x: 0, y: 1 }}
  style={styles.configModal}
>
  <GradientText style={styles.configTitle}>Configurar descanso</GradientText>
  {/* ... resto del modal sin cambios ... */}
</LinearGradient>
```

Nota: el `<GradientText>` reemplaza el `<Text>` del título "Configurar descanso". El resto del contenido del modal (ScrubberInputs, Switch, botones) permanece sin cambios.

- [ ] **Step 4: Actualizar el botón "Comenzar Rutina" / "Empezar"**

Localizar el botón que llama `startWorkout()` (o abre el modal de config). Actualizar para usar gradiente:

```jsx
<TouchableOpacity
  style={[styles.fab, { bottom: insets.bottom + 40 }]}
  onPress={() => setShowStartConfig(true)}
  activeOpacity={0.85}
>
  <LinearGradient
    colors={GRADIENTS.primary}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={StyleSheet.absoluteFill}
  />
  <Text style={styles.fabText}>Comenzar Rutina</Text>
</TouchableOpacity>
```

Y el botón "Empezar" dentro del modal de config:

```jsx
<TouchableOpacity onPress={startWorkout} activeOpacity={0.85}>
  <LinearGradient
    colors={GRADIENTS.primary}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={styles.startBtn}
  >
    <Text style={styles.startBtnText}>Empezar</Text>
  </LinearGradient>
</TouchableOpacity>
```

- [ ] **Step 5: Verificar que los estilos del FAB tienen `overflow: 'hidden'`**

Asegurarse que el estilo `fab` en RoutineScreen incluye `overflow: 'hidden'` para que el `LinearGradient absoluteFill` quede recortado al borderRadius.

- [ ] **Step 6: Verificar en la app**

Navegar a una RoutineScreen. Verificar:
- El botón "Comenzar Rutina" tiene gradiente
- Al abrirse el modal de config, el fondo tiene el tinte verde sutil arriba
- El título "Configurar descanso" tiene gradiente de texto
- El botón "Empezar" dentro del modal tiene gradiente

- [ ] **Step 7: Commit**

```bash
git add screens/RoutineScreen.js
git commit -m "feat: gradient modal and buttons in RoutineScreen"
```

---

## Task 13: CreateRoutineScreen — inputs con estado activo y botón gradiente

**Files:**
- Modify: `screens/CreateRoutineScreen.js`

- [ ] **Step 1: Leer el archivo actual**

Leer `screens/CreateRoutineScreen.js` completo.

- [ ] **Step 2: Agregar imports**

```js
import { LinearGradient } from 'expo-linear-gradient';
import { GRADIENTS } from '../constants/colors';
```

- [ ] **Step 3: Actualizar el input de nombre de rutina**

Localizar el `TextInput` del nombre de rutina y actualizar su estilo para diferenciarlo visualmente como campo principal. Actualizar el estilo en `StyleSheet`:

```js
routineNameInput: {
  backgroundColor: 'rgba(0,216,122,0.04)',
  borderWidth: 1,
  borderColor: 'rgba(0,216,122,0.3)',
  borderRadius: 12,
  paddingHorizontal: 16,
  paddingVertical: 14,
  color: COLORS.text,
  fontSize: 16,
  fontWeight: '600',
  marginBottom: 20,
},
```

- [ ] **Step 4: Actualizar filas de ejercicios agregados**

Localizar las filas que muestran los ejercicios ya añadidos (probablemente un `FlatList` con items). Actualizar el estilo de cada fila:

```js
exerciseRow: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  backgroundColor: 'rgba(0,216,122,0.05)',
  borderWidth: 1,
  borderColor: 'rgba(0,216,122,0.1)',
  borderRadius: 10,
  paddingVertical: 12,
  paddingHorizontal: 14,
  marginBottom: 8,
},
```

- [ ] **Step 5: Actualizar el botón "Guardar Rutina" / "Guardar Cambios"**

Localizar el botón de guardar al final del layout y reemplazarlo:

```jsx
<TouchableOpacity onPress={handleSave} activeOpacity={0.85}>
  <LinearGradient
    colors={GRADIENTS.primary}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={styles.saveBtn}
  >
    <Text style={styles.saveBtnText}>
      {routineToEdit ? 'Guardar Cambios' : 'Guardar Rutina'}
    </Text>
  </LinearGradient>
</TouchableOpacity>
```

Con estilos:

```js
saveBtn: {
  paddingVertical: 18,
  borderRadius: 16,
  alignItems: 'center',
  elevation: 8,
  shadowColor: COLORS.accent,
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.45,
  shadowRadius: 10,
},
saveBtnText: {
  color: '#000',
  fontWeight: '900',
  fontSize: 16,
},
```

- [ ] **Step 6: Verificar en la app**

Navegar a "Nueva Rutina". Verificar:
- El input del nombre de rutina tiene un tinte verde y borde acento
- Las filas de ejercicios agregados tienen fondo verde tenue con borde acento
- El botón "Guardar Rutina" tiene gradiente

- [ ] **Step 7: Commit**

```bash
git add screens/CreateRoutineScreen.js
git commit -m "feat: gradient inputs, exercise rows and save button in CreateRoutineScreen"
```

---

## Verificación final

- [ ] **Recorrer el flujo completo una vez**

1. HomeScreen — verificar logo gradiente, hero, cards, FAB
2. Tap en rutina → RoutineScreen — verificar badges, modal config, botón
3. "Comenzar Rutina" → countdown — verificar ring y animación por tick
4. Durante workout — verificar ExerciseDisplay (altura, gradientes), botón, swipe
5. Completar serie — verificar bounce + flash + flip del número
6. Entrar en descanso — verificar RestTimer (círculo, urgencia, barra)
7. Continuar hasta completar el workout — verificar pantalla de fin (stagger, partículas, contador)
8. Volver y crear rutina nueva — verificar CreateRoutineScreen

- [ ] **Verificar que no hay regresiones**

- La lógica de workout (timers, sesiones, haptics, audio, notificación) funciona igual que antes
- La navegación entre pantallas funciona sin errores

- [ ] **Commit final de verificación**

```bash
git add -A
git status  # verificar que no hay archivos inesperados
git commit -m "feat: complete UI/UX redesign with gradients and animations"
```
