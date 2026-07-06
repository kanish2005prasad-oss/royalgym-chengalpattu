import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, Switch } from 'react-native';
import { collection, addDoc, serverTimestamp, updateDoc, doc } from 'firebase/firestore';
import { db, auth } from '../firebase/config';
import { COLORS } from '../theme/colors';
import { calculateNextDueDate, getPaymentAmount } from '../utils/feeLogic';

const calculateFirstDueDate = (joinDate) => {
  const parts = joinDate.split('-');
  const date = new Date(
    parseInt(parts[0]),
    parseInt(parts[1]) - 1,
    parseInt(parts[2])
  );
  date.setMonth(date.getMonth() + 1);
  // Format back to YYYY-MM-DD
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export default function AddMemberScreen({ navigation }) {
  const [name, setName] = useState('');
  const [joinDate, setJoinDate] = useState(new Date().toISOString().split('T')[0]);
  const [cardioActive, setCardioActive] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleAddMember = async () => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Name is required');
      return;
    }

    setLoading(true);
    try {
      // 1. Calculate dates and amounts for the first month
      // 1. Calculate dates and amounts for the first month
      const paidUntil = calculateFirstDueDate(joinDate);
      // New joiner first-month rate includes admission fee: ₹700 (gym only) / ₹900 (gym + cardio)
      const amount = cardioActive ? 900 : 700;

      // 2. Add member to 'members' collection
      const memberData = {
        name: name.trim(),
        joinDate: joinDate,           // "YYYY-MM-DD"
        dueDate: paidUntil,           // "YYYY-MM-DD" — same as currentPlanPaidUntil
        currentPlanPaidUntil: paidUntil,
        cardioActive: cardioActive,
        isFirstMonthDone: true,
        totalMonthsAttended: 1,
        createdAt: serverTimestamp()
      };
      
      const docRef = await addDoc(collection(db, 'members'), memberData);

      // 3. Auto-record first payment in 'payments' collection
      await addDoc(collection(db, 'payments'), {
        memberId: docRef.id,
        memberName: name.trim(),
        amount: amount,
        plan: 'oneMonth',
        cardioIncluded: cardioActive,
        monthsCovered: 1,
        paidOn: joinDate,
        coveredFrom: joinDate,
        coveredUntil: paidUntil,
        recordedBy: auth.currentUser?.email || 'master',
        createdAt: serverTimestamp()
      });

      Alert.alert('Success', 'Member added successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to add member');
    } finally {
      setLoading(false);
    }
  };

  const amountToPay = getPaymentAmount('oneMonth', cardioActive);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. John Doe"
            placeholderTextColor={COLORS.textSecondary}
            value={name}
            onChangeText={setName}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Join Date</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={COLORS.textSecondary}
            value={joinDate}
            onChangeText={setJoinDate}
          />
        </View>

        <View style={styles.switchGroup}>
          <View>
            <Text style={styles.label}>Include Cardio?</Text>
            <Text style={styles.subLabel}>Adds ₹200 to monthly fee</Text>
          </View>
          <Switch
            value={cardioActive}
            onValueChange={setCardioActive}
            trackColor={{ false: COLORS.border, true: COLORS.accent }}
            thumbColor={cardioActive ? '#FFFFFF' : '#f4f3f4'}
          />
        </View>

        <View style={styles.summaryBox}>
          <Text style={styles.summaryTitle}>First Month Summary (New Joiner)</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryText}>Gym {cardioActive ? '+ Cardio' : 'Only'}:</Text>
            <Text style={styles.summaryAmount}>₹{cardioActive ? '900' : '700'}</Text>
          </View>
          <Text style={styles.summaryHint}>*Includes one-time admission fee</Text>
          <Text style={styles.summaryHint}>
            Due Date will be: {calculateFirstDueDate(joinDate)}
          </Text>
        </View>

        <TouchableOpacity 
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleAddMember}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? 'ADDING...' : 'ADD MEMBER'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  form: {
    padding: 16,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    color: COLORS.textPrimary,
    fontSize: 16,
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    backgroundColor: COLORS.surface,
    color: COLORS.textPrimary,
    height: 52,
    borderRadius: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: 16,
  },
  switchGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  subLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  summaryBox: {
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.accent,
    marginBottom: 24,
  },
  summaryTitle: {
    color: COLORS.accent,
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryText: {
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  summaryAmount: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: 'bold',
  },
  summaryHint: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 8,
  },
  button: {
    backgroundColor: COLORS.accent,
    height: 56,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
});
