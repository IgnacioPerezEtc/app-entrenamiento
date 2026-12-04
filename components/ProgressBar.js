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
