import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS } from '../constants/colors';

const duration = (seconds = 0) => `${Math.floor(seconds / 60)} min`;

export default function RoutineEvolution({ routine, onViewDetail }) {
  if (!routine) return null;
  const sessions = routine.sessions.slice(-5).reverse();
  const last = routine.sessions.at(-1);
  const previous = routine.sessions.at(-2);
  const durationChange = previous ? (last.durationSeconds || 0) - (previous.durationSeconds || 0) : 0;
  const trend = !previous ? 'Primera sesión registrada' : durationChange === 0 ? 'Duración estable' : durationChange < 0 ? `↓ ${Math.abs(Math.round(durationChange / 60))} min menos que la sesión anterior` : `↑ ${Math.round(durationChange / 60)} min más que la sesión anterior`;
  return <View style={styles.card}>
    <Text style={styles.title}>Evolución de la rutina</Text>
    <Text style={styles.trend}>{trend}</Text>
    <View style={styles.summary}><View style={styles.summaryItem}><Text style={styles.number}>{routine.sessions.length}</Text><Text style={styles.label}>Sesiones</Text></View><View style={styles.summaryItem}><Text style={styles.number}>{last.totalSets || 0}</Text><Text style={styles.label}>Series última vez</Text></View><View style={styles.summaryItem}><Text style={styles.number}>{duration(last.durationSeconds)}</Text><Text style={styles.label}>Última duración</Text></View></View>
    <Text style={styles.subtitle}>Últimas sesiones</Text>
    {sessions.map((item, index) => <View key={`${item.date}-${index}`} style={styles.row}><Text style={styles.date}>{new Date(item.date).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })}</Text><Text style={styles.value}>{item.totalSets || 0} series · {duration(item.durationSeconds)}</Text></View>)}
    <TouchableOpacity onPress={onViewDetail} style={styles.detailButton} activeOpacity={.8}><Text style={styles.detailText}>Ver detalle y progreso de ejercicios</Text></TouchableOpacity>
  </View>;
}
const styles = StyleSheet.create({ card: { marginTop: 14, backgroundColor: COLORS.card, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: COLORS.border }, title: { color: COLORS.text, fontSize: 18, fontWeight: '900' }, trend: { color: COLORS.accent, fontSize: 13, fontWeight: '800', marginTop: 6 }, summary: { flexDirection: 'row', marginTop: 17, paddingVertical: 13, backgroundColor: COLORS.cardAlt, borderRadius: 14 }, summaryItem: { flex: 1, alignItems: 'center', paddingHorizontal: 4 }, number: { color: COLORS.text, fontWeight: '900', fontSize: 16 }, label: { color: COLORS.textMuted, textAlign: 'center', fontSize: 10, fontWeight: '700', marginTop: 4 }, subtitle: { color: COLORS.textSub, fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: .8, marginTop: 18, marginBottom: 2 }, row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 11, borderTopWidth: 1, borderTopColor: COLORS.border }, date: { color: COLORS.textSub, fontWeight: '700', fontSize: 13 }, value: { color: COLORS.text, fontWeight: '800', fontSize: 13 }, detailButton: { alignItems: 'center', marginTop: 16, paddingVertical: 12, borderRadius: 12, backgroundColor: COLORS.accentMuted, borderWidth: 1, borderColor: COLORS.accentDim }, detailText: { color: COLORS.accent, fontSize: 13, fontWeight: '900' } });
