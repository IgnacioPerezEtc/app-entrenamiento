import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, GRADIENTS } from '../constants/colors';

export default function ExerciseItem({ exercise, index }) {
  return (
    <View style={styles.row}>
      <View style={styles.accentLine} />
      <LinearGradient
        colors={GRADIENTS.subtle}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.badge}
      >
        <Text style={styles.badgeNum}>{index + 1}</Text>
      </LinearGradient>

      <View style={styles.info}>
        <Text style={styles.name}>{exercise.name}</Text>
        <View style={styles.details}>
          <Text style={styles.detail}>{exercise.sets} series</Text>
          <View style={styles.dot} />
          <Text style={styles.detail}>{exercise.reps} reps</Text>
          {exercise.weight ? <><View style={styles.dot} /><Text style={[styles.detail, styles.detailBlue]}>{exercise.weight} kg</Text></> : null}
        </View>
        <Text style={styles.rest}><Text style={styles.restLabel}>DESCANSO </Text>{exercise.rest}s</Text>
      </View>
      <Ionicons name="chevron-forward" size={17} color={COLORS.textMuted} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 92,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 10,
    borderRadius: 18,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  accentLine: {
    position: 'absolute',
    width: 3,
    height: '58%',
    borderRadius: 3,
    left: 0,
    backgroundColor: COLORS.accentAlt,
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
    borderWidth: 1,
    borderColor: 'rgba(14,165,233,0.35)',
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
    marginBottom: 6,
  },
  details: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  detail: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  detailBlue: { color: COLORS.accentAlt },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: COLORS.textMuted },
  rest: { color: COLORS.textMuted, fontSize: 10, fontWeight: '700', marginTop: 7 },
  restLabel: { color: COLORS.accent, fontSize: 9, letterSpacing: 0.7, fontWeight: '900' },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
    marginLeft: 8,
    backgroundColor: COLORS.cardAlt,
  },
});
