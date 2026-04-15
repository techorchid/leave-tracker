export type Role = 'employee' | 'manager' | 'admin';

export type LeaveType = 'earned' | 'casual' | 'sick' | 'lwp' | 'maternity' | 'paternity';

export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface Employee {
  id: string;
  name: string;
  email: string;
  password: string;
  department: string;
  managerId: string | null;
  joiningDate: string; // YYYY-MM-DD
  role: Role;
  isActive: boolean;
}

/** Employee data without password — safe to send to client */
export type SafeEmployee = Omit<Employee, 'password'>;

export interface LeaveApplication {
  id: string;
  employeeId: string;
  type: LeaveType;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  days: number;
  reason: string;
  status: LeaveStatus;
  appliedOn: string; // ISO datetime
  reviewedBy: string | null;
  reviewedOn: string | null;
  reviewNote: string | null;
}

export interface LeaveBalances {
  earned: number;
  casual: number;
  sick: number;
  maternity: number;
  paternity: number;
}

// balances.json shape: { [employeeId]: { [year]: LeaveBalances } }
export type BalancesData = Record<string, Record<string, LeaveBalances>>;

export interface LeaveTypeConfig {
  label: string;
  monthlyCredit: number;
  maxAccumulation: number | null;
  carryForward: boolean;
  totalDays?: number;
  oneTime?: boolean;
}

export interface AppConfig {
  leaveTypes: Record<string, LeaveTypeConfig>;
  workingDays: string[];
  holidays: string[]; // YYYY-MM-DD
}
