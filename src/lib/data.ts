import { prisma } from './prisma';
import { AppConfig } from './types';

const DEFAULT_CONFIG: AppConfig = {
  leaveTypes: {
    earned: { label: 'Earned Leave', monthlyCredit: 1.25, maxAccumulation: 30, carryForward: true },
    casual: { label: 'Casual Leave', monthlyCredit: 1, maxAccumulation: 12, carryForward: false },
    sick: { label: 'Sick Leave', monthlyCredit: 0.5, maxAccumulation: 6, carryForward: false },
    lwp: { label: 'Leave Without Pay', monthlyCredit: 0, maxAccumulation: null, carryForward: false },
    maternity: { label: 'Maternity Leave', monthlyCredit: 0, totalDays: 182, maxAccumulation: 182, carryForward: false, oneTime: true },
    paternity: { label: 'Paternity Leave', monthlyCredit: 0, totalDays: 15, maxAccumulation: 15, carryForward: false, oneTime: true },
  },
  workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
  holidays: [],
};

// --- Config ---

export async function getConfig(): Promise<AppConfig> {
  const row = await prisma.config.findUnique({ where: { id: 'default' } });
  if (!row) return DEFAULT_CONFIG;
  return row.data as unknown as AppConfig;
}

export async function saveConfig(config: AppConfig): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jsonData = JSON.parse(JSON.stringify(config)) as any;
  await prisma.config.upsert({
    where: { id: 'default' },
    update: { data: jsonData },
    create: { id: 'default', data: jsonData },
  });
}

export { prisma };
