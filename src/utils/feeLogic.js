// All amounts in ₹
export const FEE_STRUCTURE = {
  oneMonth:   { gymOnly: 600, withCardio: 800, months: 1 },
  threeMonth: { gymOnly: 1600, withCardio: 2200, months: 3 },
  sixMonth:   { gymOnly: 3300, withCardio: 4500, months: 6 },
};

export const getPaymentAmount = (plan, cardioActive) => {
  return cardioActive
    ? FEE_STRUCTURE[plan].withCardio
    : FEE_STRUCTURE[plan].gymOnly;
};

export const getMonthsCovered = (plan) => {
  return FEE_STRUCTURE[plan]?.months || 1;
};

// SINGLE SOURCE OF TRUTH for parsing any date string in the app.
// Handles BOTH "2026-06-19" (YYYY-MM-DD) AND "19/6/26" (D/M/YY) formats.
// Always returns a clean JS Date object, or null if truly invalid.
export const parseDate = (dateString) => {
  if (!dateString || typeof dateString !== 'string') return null;

  // Format: YYYY-MM-DD
  if (dateString.includes('-')) {
    const parts = dateString.split('-');
    if (parts.length !== 3) return null;
    const [y, m, d] = parts.map(p => parseInt(p, 10));
    if (isNaN(y) || isNaN(m) || isNaN(d)) return null;
    const date = new Date(y, m - 1, d);
    return isNaN(date.getTime()) ? null : date;
  }

  // Format: D/M/YY or DD/MM/YYYY
  if (dateString.includes('/')) {
    const parts = dateString.split('/');
    if (parts.length !== 3) return null;
    let [d, m, y] = parts.map(p => parseInt(p, 10));
    if (isNaN(d) || isNaN(m) || isNaN(y)) return null;
    if (y < 100) y += 2000; // "26" -> 2026
    const date = new Date(y, m - 1, d);
    return isNaN(date.getTime()) ? null : date;
  }

  return null;
};

// Always format a Date object back to clean "YYYY-MM-DD" string
export const formatDate = (date) => {
  if (!date || isNaN(date.getTime())) return null;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// Add months to any date string (any format) -> returns clean YYYY-MM-DD
export const calculateNextDueDate = (currentPaidUntil, monthsToAdd) => {
  const date = parseDate(currentPaidUntil);
  if (!date) return null;
  date.setMonth(date.getMonth() + monthsToAdd);
  return formatDate(date);
};

export const getMemberStatus = (currentPlanPaidUntil) => {
  const dueDate = parseDate(currentPlanPaidUntil);
  if (!dueDate) return { status: 'unknown' };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  dueDate.setHours(0, 0, 0, 0);

  const diffTime = dueDate - today;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const monthsOverdue = Math.ceil(Math.abs(diffDays) / 30);
    return {
      status: 'overdue',
      daysOverdue: Math.abs(diffDays),
      monthsOverdue: Math.min(monthsOverdue, 12)
    };
  }
  if (diffDays <= 5) return { status: 'due_soon', daysLeft: diffDays };
  return { status: 'paid', daysLeft: diffDays };
};

export const calculateOverdueAmount = (member) => {
  const dateValue = member.dueDate || member.currentPlanPaidUntil;
  const paidUntil = parseDate(dateValue);
  if (!paidUntil) return { months: 0, amount: 0 };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  paidUntil.setHours(0, 0, 0, 0);

  if (paidUntil >= today) return { months: 0, amount: 0 };

  const diffDays = Math.floor((today - paidUntil) / (1000 * 60 * 60 * 24));
  const monthsOverdue = Math.min(Math.ceil(diffDays / 30), 12);
  const monthlyRate = member.cardioActive ? 800 : 600;

  return {
    months: monthsOverdue,
    amount: monthsOverdue * monthlyRate
  };
};
