import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, TextInput } from 'react-native';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLORS } from '../theme/colors';

export default function DataCheckScreen() {
  const [running, setRunning] = useState(false);
  const [problemMembers, setProblemMembers] = useState([]);
  const [edits, setEdits] = useState({});

  const scanMembers = async () => {
    setRunning(true);
    try {
      const snapshot = await getDocs(collection(db, 'members'));
      const problems = [];

      snapshot.docs.forEach(docSnap => {
        const m = { id: docSnap.id, ...docSnap.data() };
        const missing = [];
        if (!m.joinDate) missing.push('joinDate');
        if (!m.dueDate && !m.currentPlanPaidUntil) missing.push('dueDate');
        if (!m.name) missing.push('name');

        if (missing.length > 0) {
          problems.push({ ...m, missingFields: missing });
        }
      });

      setProblemMembers(problems);
      if (problems.length === 0) {
        Alert.alert('All Clean', 'No members are missing required fields. Nothing to fix.');
      }
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setRunning(false);
    }
  };

  const fixMember = async (memberId) => {
    const newJoinDate = edits[memberId];
    if (!newJoinDate || !/^\d{4}-\d{2}-\d{2}$/.test(newJoinDate)) {
      Alert.alert('Invalid Date', 'Enter date as YYYY-MM-DD, e.g. 2026-04-09');
      return;
    }
    try {
      await updateDoc(doc(db, 'members', memberId), {
        joinDate: newJoinDate,
        dueDate: newJoinDate,
        currentPlanPaidUntil: newJoinDate
      });
      setProblemMembers(prev => prev.filter(m => m.id !== memberId));
      Alert.alert('Fixed', 'Member updated successfully.');
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background, padding: 16 }}>
      <Text style={{ color: COLORS.textPrimary, fontSize: 20, fontWeight: 'bold', marginBottom: 16 }}>
        Data Health Check
      </Text>
      <Text style={{ color: COLORS.textSecondary, marginBottom: 20 }}>
        Scans all members for missing joinDate, dueDate, or name fields
        — the cause of the delete payment crash. Fix each one found below.
      </Text>
      <TouchableOpacity
        onPress={scanMembers}
        disabled={running}
        style={{ backgroundColor: COLORS.accent, padding: 16, borderRadius: 8, alignItems: 'center', marginBottom: 20 }}
      >
        <Text style={{ color: '#000', fontWeight: 'bold' }}>
          {running ? 'Scanning...' : 'Scan All Members'}
        </Text>
      </TouchableOpacity>

      {problemMembers.map(m => (
        <View key={m.id} style={{ backgroundColor: COLORS.surface, padding: 16, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: COLORS.danger }}>
          <Text style={{ color: COLORS.textPrimary, fontWeight: 'bold', fontSize: 16 }}>
            {m.name || '(no name)'} — doc id: {m.id}
          </Text>
          <Text style={{ color: COLORS.danger, marginTop: 4, marginBottom: 10 }}>
            Missing: {m.missingFields.join(', ')}
          </Text>
          <TextInput
            placeholder="Enter correct join date YYYY-MM-DD"
            placeholderTextColor="#888"
            value={edits[m.id] || ''}
            onChangeText={(text) => setEdits(prev => ({ ...prev, [m.id]: text }))}
            style={{ backgroundColor: '#1A1A1A', color: '#FFF', padding: 10, borderRadius: 6, marginBottom: 10, borderWidth: 1, borderColor: COLORS.accent }}
          />
          <TouchableOpacity
            onPress={() => fixMember(m.id)}
            style={{ backgroundColor: COLORS.accent, padding: 10, borderRadius: 6, alignItems: 'center' }}
          >
            <Text style={{ color: '#000', fontWeight: 'bold' }}>Save Fix</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}
