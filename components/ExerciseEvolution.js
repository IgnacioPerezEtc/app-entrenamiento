import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../constants/colors';

export default function ExerciseEvolution({ exercise }) {
  if (!exercise || exercise.sessions.length < 2) return <View style={styles.empty}><Text style={styles.emptyText}>Necesitás al menos 2 sesiones para ver evolución.</Text></View>;
  const sessions = exercise.sessions.slice(-6).reverse();
  const last = exercise.sessions.at(-1); const previous = exercise.sessions.at(-2);
  const lastWeight = Number(last.weight || 0); const previousWeight = Number(previous.weight || 0);
  const trend = lastWeight === previousWeight ? 'Sin cambios' : lastWeight > previousWeight ? '↑ Subiste peso' : '↓ Bajaste peso';
  return <View style={styles.card}><Text style={styles.title}>Evolución</Text><Text style={[styles.trend, lastWeight < previousWeight && styles.down]}>{trend}</Text>{sessions.map((item) => <View key={`${item.date}-${item.id}`} style={styles.row}><Text style={styles.date}>{new Date(item.date).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })}</Text><Text style={styles.value}>{item.sets} × {item.reps}{item.weight ? ` · ${item.weight} kg` : ''}</Text></View>)}</View>;
}
const styles = StyleSheet.create({ card: { marginTop: 14, backgroundColor: COLORS.card, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: COLORS.border }, title: { color: COLORS.text, fontSize: 18, fontWeight: '900' }, trend: { color: COLORS.accent, fontSize: 13, fontWeight: '800', marginTop: 5, marginBottom: 12 }, down: { color: COLORS.textSub }, row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 11, borderTopWidth: 1, borderTopColor: COLORS.border }, date: { color: COLORS.textSub, fontWeight: '700', fontSize: 13 }, value: { color: COLORS.text, fontWeight: '800', fontSize: 13 }, empty: { marginTop: 14, backgroundColor: COLORS.card, borderRadius: 18, padding: 18, borderWidth: 1, borderColor: COLORS.border }, emptyText: { color: COLORS.textSub, fontSize: 14, lineHeight: 20 } });
