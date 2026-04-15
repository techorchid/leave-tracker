import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/data';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const employeeId = searchParams.get('employeeId');
  const year = parseInt(searchParams.get('year') || new Date().getFullYear().toString());

  if (employeeId) {
    const balance = await prisma.balance.findUnique({
      where: { employeeId_year: { employeeId, year } },
    });
    return NextResponse.json(
      balance
        ? { earned: balance.earned, casual: balance.casual, sick: balance.sick, maternity: balance.maternity, paternity: balance.paternity }
        : { earned: 0, casual: 0, sick: 0, maternity: 0, paternity: 0 }
    );
  }

  // Return all balances keyed by employeeId
  const balances = await prisma.balance.findMany({ where: { year } });
  const result: Record<string, Record<string, { earned: number; casual: number; sick: number; maternity: number; paternity: number }>> = {};

  for (const b of balances) {
    if (!result[b.employeeId]) result[b.employeeId] = {};
    result[b.employeeId][b.year.toString()] = {
      earned: b.earned,
      casual: b.casual,
      sick: b.sick,
      maternity: b.maternity,
      paternity: b.paternity,
    };
  }

  return NextResponse.json(result);
}
