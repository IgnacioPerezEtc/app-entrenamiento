import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS } from '../constants/colors';

export default function ExercisePicker({ options, selectedId, onSelect, label = 'EJERCICIO' }) {
  if (!options.length) return null;
  return <View style={styles.wrap}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.options}>{options.map((option) => <TouchableOpacity key={option.id} onPress={() => onSelect(option.id)} style={[styles.option, selectedId === option.id && styles.selected]}><Text numberOfLines={1} style={[styles.text, selectedId === option.id && styles.selectedText]}>{option.name}</Text></TouchableOpacity>)}</View>
  </View>;
}
const styles = StyleSheet.create({ wrap: { marginTop: 22 }, label: { color: COLORS.textSub, fontSize: 11, fontWeight: '800', letterSpacing: 1.3, marginBottom: 9 }, options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, option: { maxWidth: '100%', backgroundColor: COLORS.cardAlt, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 99 }, selected: { backgroundColor: COLORS.accent, borderColor: COLORS.accent }, text: { color: COLORS.textSub, fontWeight: '700', fontSize: 13 }, selectedText: { color: '#FFFFFF' } });
