import { NextRequest, NextResponse } from 'next/server';
import { prisma, getConfig } from '@/lib/data';
import { allocateMonthly, yearStartReset } from '@/lib/leave-calculator';
import { LeaveBalances } from '@/lib/types';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { year, month } = body; // month is 0-indexed

  if (year === undefined || month === undefined) {
    return NextResponse.json({ error: 'Year and month required' }, { status: 400 });
  }

  const employees = await prisma.employee.findMany({ where: { isActive: true } });
  const config = await getConfig();
  let allocatedCount = 0;

  for (const emp of employees) {
    // Get current balance for this year
    let balanceRow = await prisma.balance.findUnique({
      where: { employeeId_year: { employeeId: emp.id, year } },
    });

    let currentBalance: LeaveBalances | null = balanceRow
      ? { earned: balanceRow.earned, casual: balanceRow.casual, sick: balanceRow.sick, maternity: balanceRow.maternity, paternity: balanceRow.paternity }
      : null;

    // If January and no balance, reset from previous year
    if (month === 0 && !currentBalance) {
      const prevBalance = await prisma.balance.findUnique({
        where: { employeeId_year: { employeeId: emp.id, year: year - 1 } },
      });
      if (prevBalance) {
        currentBalance = yearStartReset(
          { earned: prevBalance.earned, casual: prevBalance.casual, sick: prevBalance.sick, maternity: prevBalance.maternity, paternity: prevBalance.paternity },
          config,
        );
      }
    }

    const joiningDate = emp.joiningDate.toISOString().split('T')[0];
    const newBalance = allocateMonthly({ joiningDate }, currentBalance, config, year, month);

    await prisma.balance.upsert({
      where: { employeeId_year: { employeeId: emp.id, year } },
      update: { ...newBalance },
      create: { employeeId: emp.id, year, ...newBalance },
    });

    allocatedCount++;
  }

  return NextResponse.json({
    message: `Allocated leave for ${allocatedCount} employees for ${year}-${String(month + 1).padStart(2, '0')}`,
    allocatedCount,
  });
}
