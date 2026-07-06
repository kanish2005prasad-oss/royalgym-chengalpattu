import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, StyleSheet } from 'react-native';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLORS } from '../theme/colors';
import { parseDate, formatDate } from '../utils/feeLogic';

export default function MigrationScreen() {
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState([]);

  const runMigration = async () => {
    setRunning(true);
    setLog([]);
    try {
      const snapshot = await getDocs(collection(db, 'members'));
      const results = [];

      for (const docSnap of snapshot.docs) {
        const member = { id: docSnap.id, ...docSnap.data() };
        const rawDate = member.dueDate || member.currentPlanPaidUntil;

        if (!rawDate) {
          results.push(`⚠️ ${member.name}: no due date — skipped`);
          continue;
        }

        // Already clean YYYY-MM-DD format? skip
        if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
          results.push(`✅ ${member.name}: already clean (${rawDate})`);
          continue;
        }

        const parsed = parseDate(rawDate);
        if (!parsed) {
          results.push(`❌ ${member.name}: could not parse "${rawDate}" — needs manual fix`);
          continue;
        }

        const cleanDate = formatDate(parsed);
        await updateDoc(doc(db, 'members', member.id), {
          dueDate: cleanDate,
          currentPlanPaidUntil: cleanDate
        });
        results.push(`🔧 ${member.name}: "${rawDate}" → "${cleanDate}"`);
      }

      setLog(results);
      Alert.alert('Migration Complete', `Processed ${snapshot.docs.length} members. Check the log below.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background, padding: 16 }}>
      <Text style={{ color: COLORS.textPrimary, fontSize: 20, fontWeight: 'bold', marginBottom: 16 }}>
        Fix Old Member Dates
      </Text>
      <Text style={{ color: COLORS.textSecondary, marginBottom: 20 }}>
        This converts all member dates to a single clean format. Safe to run
        multiple times — already-clean dates are skipped.
      </Text>
      <TouchableOpacity
        onPress={runMigration}
        disabled={running}
        style={{ backgroundColor: COLORS.accent, padding: 16, borderRadius: 8, alignItems: 'center', marginBottom: 20 }}
      >
        <Text style={{ color: '#000', fontWeight: 'bold' }}>
          {running ? 'Running...' : 'Run Migration Now'}
        </Text>
      </TouchableOpacity>
      {log.map((line, i) => (
        <Text key={i} style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: 6 }}>{line}</Text>
      ))}
    </ScrollView>
  );
}
