import { AppConfig, LeaveBalances } from './types';

/**
 * Calculate pro-rata credit for an employee's joining month.
 * Returns a multiplier between 0 and 1.
 */
function getProRataMultiplier(joiningDate: string, year: number, month: number): number {
  const joining = new Date(joiningDate);
  const joinYear = joining.getFullYear();
  const joinMonth = joining.getMonth(); // 0-indexed

  // If joining is in a different month/year, full credit
  if (joinYear < year || (joinYear === year && joinMonth < month)) {
    return 1;
  }

  // If joining is in the future relative to this month, no credit
  if (joinYear > year || (joinYear === year && joinMonth > month)) {
    return 0;
  }

  // Same month — pro-rata
  const joinDay = joining.getDate();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const remainingDays = daysInMonth - joinDay + 1;

  return remainingDays / daysInMonth;
}

/**
 * Run monthly allocation for a single employee.
 * Returns the updated balance.
 */
export function allocateMonthly(
  employee: { joiningDate: string },
  currentBalance: LeaveBalances | null,
  config: AppConfig,
  year: number,
  month: number // 0-indexed
): LeaveBalances {
  const balance: LeaveBalances = currentBalance
    ? { ...currentBalance }
    : { earned: 0, casual: 0, sick: 0, maternity: 0, paternity: 0 };

  const proRata = getProRataMultiplier(employee.joiningDate, year, month);

  if (proRata === 0) return balance;

  const types = ['earned', 'casual', 'sick'] as const;

  for (const type of types) {
    const typeConfig = config.leaveTypes[type];
    if (!typeConfig) continue;

    const credit = typeConfig.monthlyCredit * proRata;
    let newBalance = balance[type] + credit;

    // Cap at max accumulation if set
    if (typeConfig.maxAccumulation !== null) {
      newBalance = Math.min(newBalance, typeConfig.maxAccumulation);
    }

    // Round to 2 decimal places
    balance[type] = Math.round(newBalance * 100) / 100;
  }

  return balance;
}

/**
 * Initialize balance for a new employee (one-time allocations like maternity/paternity).
 */
export function initializeBalance(config: AppConfig): LeaveBalances {
  const balance: LeaveBalances = { earned: 0, casual: 0, sick: 0, maternity: 0, paternity: 0 };

  // One-time allocations
  for (const [key, typeConfig] of Object.entries(config.leaveTypes)) {
    if (typeConfig.oneTime && typeConfig.totalDays && key in balance) {
      balance[key as keyof LeaveBalances] = typeConfig.totalDays;
    }
  }

  return balance;
}

/**
 * Reset non-carry-forward balances at year start.
 */
export function yearStartReset(
  currentBalance: LeaveBalances,
  config: AppConfig
): LeaveBalances {
  const balance = { ...currentBalance };

  for (const [key, typeConfig] of Object.entries(config.leaveTypes)) {
    if (key in balance && !typeConfig.carryForward && !typeConfig.oneTime) {
      balance[key as keyof LeaveBalances] = 0;
    }
    // Cap carry-forward types
    if (key in balance && typeConfig.carryForward && typeConfig.maxAccumulation !== null) {
      balance[key as keyof LeaveBalances] = Math.min(
        balance[key as keyof LeaveBalances],
        typeConfig.maxAccumulation
      );
    }
  }

  return balance;
}
