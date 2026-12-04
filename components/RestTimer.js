import React, { useRef, useEffect } from 'react';
import { Animated, View, Text, TouchableOpacity, StyleSheet, PanResponder } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, GRADIENTS } from '../constants/colors';

export default function RestTimer({ timeLeft, totalTime, nextExercise, onSkip }) {
  const swipeTranslate = useRef(new Animated.Value(0)).current;
  const tickAnim = useRef(new Animated.Value(1)).current;
  const glowOpacity = useRef(new Animated.Value(0.2)).current;
  const fillPct = totalTime > 0 ? (timeLeft / totalTime) * 100 : 0;
  const skipRef = useRef(onSkip);
  skipRef.current = onSkip;

  useEffect(() => {
    if (timeLeft <= 0) return;

    Animated.sequence([
      Animated.spring(tickAnim, { toValue: 1.04, useNativeDriver: true, speed: 80, bounciness: 2 }),
      Animated.spring(tickAnim, { toValue: 1, useNativeDriver: true, speed: 80, bounciness: 2 }),
    ]).start();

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
      <View style={styles.restPanel}>
        <Text style={styles.title}>DESCANSÁ</Text>

        <View style={styles.circleWrap}>
          <Animated.View style={[styles.circleGlow, { opacity: glowOpacity }]} />
          <LinearGradient
            colors={GRADIENTS.primary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.circleGradientBorder}
          >
            <View style={styles.circleInner}>
              <Animated.View style={{ transform: [{ scale: tickAnim }] }}>
                <Text style={styles.timeNum}>{timeLeft}</Text>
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
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 28,
  },
  restPanel: {
    width: '100%',
    maxWidth: 520,
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 28,
  },
  title: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 3,
    marginBottom: 36,
  },
  circleWrap: {
    width: 192,
    height: 192,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 36,
  },
  circleGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 192,
    height: 192,
    borderRadius: 96,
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
    backgroundColor: 'rgba(21,50,74,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeNum: {
    color: '#fff',
    fontSize: 58,
    fontWeight: '900',
    lineHeight: 64,
  },
  timeSub: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  trackWrap: {
    width: '100%',
    marginBottom: 32,
  },
  track: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.11)',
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
    backgroundColor: 'rgba(37,99,235,0.04)',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: 'rgba(37,99,235,0.12)',
    marginBottom: 32,
    alignItems: 'center',
    width: '100%',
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
    width: '100%',
    paddingVertical: 18,
    borderRadius: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(14,165,233,0.16)',
    backgroundColor: 'rgba(255,255,255,0.045)',
  },
  skipText: {
    color: COLORS.textSub,
    fontSize: 16,
    fontWeight: '600',
  },
});
