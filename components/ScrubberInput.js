import React, { useRef, useState } from 'react';
import { View, Text, TextInput, PanResponder, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { COLORS } from '../constants/colors';

const SENSITIVITY = 2;
const HAPTIC_STEP = 5;

export default function ScrubberInput({ value, onChange, min = 5, max = 300 }) {
  const [editing, setEditing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const numValue = parseInt(value, 10) || min;

  const valueRef = useRef(numValue);
  valueRef.current = numValue;

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const baseValue = useRef(numValue);
  const lastHapticAt = useRef(numValue);

  // useState setters are stable references, safe to use in PanResponder closure
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(dy),
      onPanResponderGrant: () => {
        baseValue.current = valueRef.current;
        lastHapticAt.current = valueRef.current;
        setDragging(true);
        Haptics.selectionAsync().catch(() => {});
      },
      onPanResponderMove: (_, { dx }) => {
        const delta = Math.round(dx / SENSITIVITY);
        const next = Math.min(max, Math.max(min, baseValue.current + delta));
        if (Math.abs(next - lastHapticAt.current) >= HAPTIC_STEP) {
          Haptics.selectionAsync().catch(() => {});
          lastHapticAt.current = next;
        }
        onChangeRef.current(String(next));
      },
      onPanResponderRelease: (_, { dx, dy }) => {
        setDragging(false);
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) {
          setEditing(true);
          return;
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      },
      onPanResponderTerminate: () => {
        setDragging(false);
      },
    })
  ).current;

  const commitEdit = () => {
    const num = parseInt(value, 10);
    if (!num || num < min) onChangeRef.current(String(min));
    else if (num > max) onChangeRef.current(String(max));
    setEditing(false);
  };

  if (editing) {
    return (
      <TextInput
        style={styles.editInput}
        value={value}
        onChangeText={onChange}
        keyboardType="number-pad"
        autoFocus
        maxLength={3}
        selectTextOnFocus
        onBlur={commitEdit}
        onSubmitEditing={commitEdit}
      />
    );
  }

  return (
    <View
      style={[styles.container, dragging && styles.containerDragging]}
      {...panResponder.panHandlers}
    >
      <Text style={[styles.arrow, dragging && styles.arrowDragging]} selectable={false}>‹</Text>
      <Text style={[styles.value, dragging && styles.valueDragging]} selectable={false}>{numValue}</Text>
      <Text style={[styles.arrow, dragging && styles.arrowDragging]} selectable={false}>›</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  containerDragging: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentMuted,
  },
  arrow: {
    color: COLORS.textMuted,
    fontSize: 28,
    fontWeight: '300',
    paddingHorizontal: 16,
  },
  arrowDragging: {
    color: COLORS.accent,
  },
  value: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
    minWidth: 52,
    textAlign: 'center',
  },
  valueDragging: {
    color: COLORS.accent,
  },
  editInput: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: 14,
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
});
