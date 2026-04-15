import { AppConfig } from './types';

/**
 * Count working days between two dates (inclusive), excluding weekends and holidays.
 */
export function countWorkingDays(
  startDate: string,
  endDate: string,
  config: AppConfig
): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const holidays = new Set(config.holidays);
  const workingDays = new Set(config.workingDays);

  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  let count = 0;
  const current = new Date(start);

  while (current <= end) {
    const dayName = dayNames[current.getDay()];
    const dateStr = current.toISOString().split('T')[0];

    if (workingDays.has(dayName) && !holidays.has(dateStr)) {
      count++;
    }

    current.setDate(current.getDate() + 1);
  }

  return count;
}

/**
 * Generate a unique leave ID.
 */
export function generateLeaveId(): string {
  const date = new Date().toISOString().split('T')[0].replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `LV-${date}-${rand}`;
}

/**
 * Generate a unique employee ID.
 */
export function generateEmployeeId(): string {
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `EMP-${rand}`;
}

/**
 * Format a date string to a readable format.
 */
export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Check if a date is in the past (before today).
 */
export function isDateInPast(dateStr: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(dateStr);
  date.setHours(0, 0, 0, 0);
  return date < today;
}

/**
 * Get today's date as YYYY-MM-DD.
 */
export function todayStr(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Leave type display labels & colors.
 */
export const leaveTypeColors: Record<string, string> = {
  earned: 'bg-blue-100 text-blue-800',
  casual: 'bg-green-100 text-green-800',
  sick: 'bg-orange-100 text-orange-800',
  lwp: 'bg-gray-100 text-gray-800',
  maternity: 'bg-pink-100 text-pink-800',
  paternity: 'bg-purple-100 text-purple-800',
};

export const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-600',
};
