import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, TextInput } from 'react-native';
import { doc, getDoc, collection, addDoc, updateDoc, serverTimestamp, query, where, getDocs, deleteDoc, orderBy } from 'firebase/firestore';
import { db, auth } from '../firebase/config';
import { COLORS } from '../theme/colors';
import { getMonthsCovered, getPaymentAmount, calculateNextDueDate, getMemberStatus, calculateOverdueAmount } from '../utils/feeLogic';

export default function MemberDetailScreen({ route, navigation }) {
  const { memberId } = route.params;
  const [member, setMember] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');

  const fetchData = async () => {
    try {
      // Fetch member
      const memberDoc = await getDoc(doc(db, 'members', memberId));
      if (memberDoc.exists()) {
        const data = { id: memberDoc.id, ...memberDoc.data() };
        setMember(data);
        setEditedName(data.name || '');
      }

      // Fetch payment history
      const q = query(
        collection(db, 'payments'),
        where('memberId', '==', memberId),
        // Since we don't have a composite index, we might need to sort client side
        // orderBy('createdAt', 'desc') 
      );
      const paymentSnap = await getDocs(q);
      const history = paymentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Sort client side to avoid needing an index
      history.sort((a, b) => {
        const dateA = a.createdAt?.toMillis() || 0;
        const dateB = b.createdAt?.toMillis() || 0;
        return dateB - dateA;
      });
      
      setPayments(history);
    } catch (error) {
      console.error("Error fetching detail:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [memberId]);

  const handleDeleteMember = (member) => {
    Alert.alert(
      "Delete Member?",
      `Are you sure you want to delete ${member.name}? All payment history will also be deleted.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'members', member.id));

              const paymentsQuery = query(
                collection(db, 'payments'),
                where('memberId', '==', member.id)
              );
              const paymentDocs = await getDocs(paymentsQuery);
              paymentDocs.forEach(async (paymentDoc) => {
                await deleteDoc(doc(db, 'payments', paymentDoc.id));
              });

              Alert.alert('Deleted', `${member.name} has been removed.`);
              navigation.goBack();
            } catch (err) {
              Alert.alert('Error', 'Could not delete member. Try again.');
            }
          }
        }
      ]
    );
  };

  const handleSaveEdit = async () => {
    if (!editedName.trim()) {
      Alert.alert('Error', 'Name cannot be empty');
      return;
    }
    try {
      await updateDoc(doc(db, 'members', member.id), {
        name: editedName.trim()
      });
      Alert.alert('Saved', 'Member details updated successfully');
      setIsEditing(false);
      fetchData(); // refresh
    } catch (err) {
      Alert.alert('Error', 'Could not save changes. Try again.');
    }
  };

  const toggleCardio = async () => {
    setProcessing(true);
    try {
      const newStatus = !member.cardioActive;
      await updateDoc(doc(db, 'members', memberId), {
        cardioActive: newStatus
      });
      setMember(prev => ({ ...prev, cardioActive: newStatus }));
      Alert.alert('Success', `Cardio has been ${newStatus ? 'activated' : 'cancelled'}.`);
    } catch (error) {
      Alert.alert('Error', 'Failed to update cardio status');
    } finally {
      setProcessing(false);
    }
  };



  const handlePayment = (plan) => {
    const months = getMonthsCovered(plan);
    const cardioActive = member.cardioActive || member.cardio || false;
    const amount = getPaymentAmount(plan, cardioActive);

    const existingDue = member.dueDate || member.currentPlanPaidUntil || member.joinDate;
    const newCoveredUntil = calculateNextDueDate(existingDue, months);
    if (!newCoveredUntil) {
      Alert.alert('Error', 'This member has an invalid due date. Please contact support to fix it before recording payment.');
      return;
    }

    Alert.alert(
      'Confirm Payment',
      `Mark ${months} month(s) paid for ${member.name}?\nAmount: ₹${amount}\nPaid until: ${newCoveredUntil}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => recordPayment(plan, months, amount, newCoveredUntil, cardioActive)
        }
      ]
    );
  };

  const recordPayment = async (plan, monthsCovered, amount, newCoveredUntil, cardioActive) => {
    setProcessing(true);
    try {
      const memberDocId = member.id.toString();

      // 1. Add payment to top-level 'payments' collection
      await addDoc(collection(db, 'payments'), {
        memberId: memberDocId,
        memberName: member.name,
        amount,
        plan,
        cardioIncluded: cardioActive,
        monthsCovered: monthsCovered,
        paidOn: new Date().toISOString().split('T')[0],
        coveredFrom: member.dueDate || member.currentPlanPaidUntil || '',
        coveredUntil: newCoveredUntil,
        recordedBy: auth.currentUser?.email || 'master',
        createdAt: serverTimestamp()
      });

      // 2. Update member doc with new dueDate, plan, cardio
      const incrementMonths = (member.totalMonthsAttended || 0) + monthsCovered;
      await updateDoc(doc(db, 'members', memberDocId), {
        currentPlanPaidUntil: newCoveredUntil,
        dueDate: newCoveredUntil, // keep both in sync always
        totalMonthsAttended: incrementMonths,
        plan: plan,
        cardio: cardioActive,
        lastPaidAmount: amount
      });

      Alert.alert('Success', `Payment of ₹${amount} recorded!\nNext due: ${newCoveredUntil}`);
      fetchData();
    } catch (error) {
      console.error('Payment error:', error);
      Alert.alert('Error', 'Payment failed: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleDeletePayment = async (payment) => {
    Alert.alert(
      "Undo Payment?",
      `Remove ₹${payment.amount} recorded on ${payment.paidOn}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              // Step 1 — Delete the payment document
              await deleteDoc(doc(db, 'payments', payment.id));

              // Step 2 — Fetch ALL remaining payments for this member
              const paymentsQuery = query(
                collection(db, 'payments'),
                where('memberId', '==', member.id)
              );
              const snapshot = await getDocs(paymentsQuery);
              const remainingPayments = snapshot.docs
                .map(d => ({ id: d.id, ...d.data() }))
                .filter(p => p.coveredUntil)
                .sort((a, b) => a.coveredUntil.localeCompare(b.coveredUntil));

              const memberRef = doc(db, 'members', member.id);

              // SAFE FALLBACK CHAIN — guarantees a valid date is ALWAYS used,
              // never sends undefined to Firestore no matter what's missing
              // on this specific member's document
              const safeFallbackDate =
                member.joinDate ||
                member.dueDate ||
                member.currentPlanPaidUntil ||
                new Date().toISOString().split('T')[0];

              let updatePayload;

              if (remainingPayments.length === 0) {
                updatePayload = {
                  currentPlanPaidUntil: safeFallbackDate,
                  dueDate: safeFallbackDate,
                  totalMonthsAttended: 0
                };
              } else {
                const latest = remainingPayments[remainingPayments.length - 1];
                const totalMonths = remainingPayments.reduce(
                  (sum, p) => sum + (p.monthsCovered || 1), 0
                );
                const safeCoveredUntil = latest.coveredUntil || safeFallbackDate;

                updatePayload = {
                  currentPlanPaidUntil: safeCoveredUntil,
                  dueDate: safeCoveredUntil,
                  totalMonthsAttended: totalMonths
                };
              }

              // FINAL SAFETY NET — strip out any field that is still
              // somehow undefined before sending to Firestore at all
              Object.keys(updatePayload).forEach(key => {
                if (updatePayload[key] === undefined) {
                  delete updatePayload[key];
                }
              });

              await updateDoc(memberRef, updatePayload);

              Alert.alert('Done', 'Payment removed. Due date updated.');
              fetchData();

            } catch (err) {
              console.error('Delete payment error:', err);
              Alert.alert('Error', err.message || 'Could not delete payment. Try again.');
            }
          }
        }
      ]
    );
  };

  if (loading || !member) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  const { status, daysLeft, monthsOverdue } = getMemberStatus(member.dueDate || member.currentPlanPaidUntil);
  const overdueInfo = calculateOverdueAmount({ ...member, currentPlanPaidUntil: member.dueDate || member.currentPlanPaidUntil });

  return (
    <ScrollView style={styles.container}>
      {/* SECTION 1: Member Info */}
      <View style={styles.section}>
        {isEditing ? (
          <View>
            <TextInput
              style={{
                backgroundColor: '#1A1A1A',
                color: '#FFFFFF',
                borderRadius: 8,
                padding: 12,
                marginBottom: 10,
                borderWidth: 1,
                borderColor: '#2563EB',
                fontSize: 16
              }}
              value={editedName}
              onChangeText={setEditedName}
              placeholder="Member Name"
              placeholderTextColor="#888888"
            />
            <TouchableOpacity
              onPress={handleSaveEdit}
              style={{
                backgroundColor: '#2563EB',
                padding: 12,
                borderRadius: 8,
                alignItems: 'center',
                marginBottom: 8
              }}>
              <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>💾 Save Changes</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setIsEditing(false)}
              style={{
                backgroundColor: '#333333',
                padding: 12,
                borderRadius: 8,
                alignItems: 'center',
                marginBottom: 16
              }}>
              <Text style={{ color: '#FFFFFF' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ marginBottom: 16 }}>
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12
            }}>
              <Text style={{
                color: '#FFFFFF',
                fontSize: 22,
                fontWeight: 'bold',
                flex: 1
              }}>
                {member.name}
              </Text>
              <TouchableOpacity
                onPress={() => handleDeleteMember(member)}
                style={{
                  backgroundColor: '#EF4444',
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 6,
                  marginLeft: 10
                }}>
                <Text style={{
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontWeight: 'bold'
                }}>
                  🗑️ Delete
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={{ color: '#888888', fontSize: 15, marginTop: 4 }}>Due Date: {member.dueDate || member.currentPlanPaidUntil || 'Not set'}</Text>
            <TouchableOpacity
              onPress={() => setIsEditing(true)}
              style={{
                backgroundColor: '#2563EB',
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 8,
                marginTop: 10,
                alignSelf: 'flex-start'
              }}>
              <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>✏️ Edit Details</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Paid Until:</Text>
          <Text style={styles.infoValue}>{member.dueDate || member.currentPlanPaidUntil}</Text>
        </View>
        <View style={[styles.statusBox, status === 'overdue' ? styles.statusOverdue : status === 'due_soon' ? styles.statusWarning : styles.statusPaid]}>
          <Text style={styles.statusText}>
            STATUS: {status.toUpperCase()} 
            {status === 'overdue' && ` — ${overdueInfo.months} month(s) pending (₹${overdueInfo.amount} due)`}
            {status === 'due_soon' && ` — Due in ${daysLeft} days`}
          </Text>
        </View>
      </View>

      {/* SECTION 4 (Moved up for better UX): Cardio Toggle */}
      <View style={styles.section}>
        <View style={styles.cardioRow}>
          <Text style={styles.cardioText}>
            Cardio: {member.cardioActive ? '✅ Active' : '❌ Inactive'}
          </Text>
          <TouchableOpacity 
            style={[styles.cardioBtn, member.cardioActive ? styles.btnDanger : styles.btnAccent]}
            onPress={toggleCardio}
            disabled={processing}
          >
            <Text style={styles.cardioBtnText}>
              {member.cardioActive ? 'Cancel Cardio' : 'Activate Cardio (+₹200)'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* SECTION 2: Payment Buttons */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Record Payment</Text>
        <View style={styles.paymentButtonsRow}>
          <TouchableOpacity 
            style={styles.paymentBtn} 
            onPress={() => handlePayment('oneMonth')}
            disabled={processing}
          >
            <Text style={styles.payBtnTitle}>1 MONTH</Text>
            <Text style={styles.payBtnAmount}>₹{getPaymentAmount('oneMonth', member.cardioActive)}</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.paymentBtn} 
            onPress={() => handlePayment('threeMonth')}
            disabled={processing}
          >
            <Text style={styles.payBtnTitle}>3 MONTHS</Text>
            <Text style={styles.payBtnAmount}>₹{getPaymentAmount('threeMonth', member.cardioActive)}</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.paymentBtn} 
            onPress={() => handlePayment('sixMonth')}
            disabled={processing}
          >
            <Text style={styles.payBtnTitle}>6 MONTHS</Text>
            <Text style={styles.payBtnAmount}>₹{getPaymentAmount('sixMonth', member.cardioActive)}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* SECTION 3: Payment History */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Payment History</Text>
        {payments.length === 0 ? (
          <Text style={styles.emptyText}>No payments recorded yet.</Text>
        ) : (
          payments.map(payment => (
            <View key={payment.id} style={styles.historyCard}>
              <View style={[styles.historyRow, { alignItems: 'center' }]}>
                <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={styles.historyDate}>{payment.paidOn}</Text>
                  <Text style={styles.historyAmount}>₹{payment.amount}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => handleDeletePayment(payment)}
                  style={{ padding: 8, marginLeft: 8 }}
                >
                  <Text style={{ color: '#EF4444', fontSize: 18 }}>🗑️</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.historySub}>
                Plan: {payment.plan} {payment.cardioIncluded && '(with Cardio)'}
              </Text>
              <Text style={styles.historySub}>
                Covered: {payment.coveredFrom} to {payment.coveredUntil}
              </Text>
            </View>
          ))
        )}
      </View>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    backgroundColor: COLORS.surface,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  infoLabel: {
    width: 120,
    color: COLORS.textSecondary,
    fontSize: 16,
  },
  infoValue: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '500',
  },
  statusBox: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusPaid: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderColor: COLORS.success,
  },
  statusWarning: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: COLORS.warning,
  },
  statusOverdue: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: COLORS.danger,
  },
  statusText: {
    color: COLORS.textPrimary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  cardioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardioText: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: 'bold',
  },
  cardioBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  btnAccent: {
    backgroundColor: COLORS.accent,
  },
  btnDanger: {
    backgroundColor: COLORS.danger,
  },
  cardioBtnText: {
    color: '#000',
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  paymentButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  paymentBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  payBtnTitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  payBtnAmount: {
    color: COLORS.accent,
    fontSize: 18,
    fontWeight: 'bold',
  },
  historyCard: {
    backgroundColor: COLORS.surfaceAlt,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  historyDate: {
    color: COLORS.textPrimary,
    fontWeight: 'bold',
  },
  historyAmount: {
    color: COLORS.success,
    fontWeight: 'bold',
  },
  historySub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  }
});
