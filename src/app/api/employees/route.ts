import { NextRequest, NextResponse } from 'next/server';
import { prisma, getConfig } from '@/lib/data';
import { initializeBalance, allocateMonthly } from '@/lib/leave-calculator';

export async function GET() {
  const employees = await prisma.employee.findMany({
    orderBy: { name: 'asc' },
  });
  // Strip passwords
  return NextResponse.json(employees.map(({ password: _, ...e }) => e));
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, email, password, department, managerId, joiningDate, role } = body;

  if (!name || !email || !password || !department || !joiningDate || !role) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  // Check duplicate email
  const existing = await prisma.employee.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
  });
  if (existing) {
    return NextResponse.json({ error: 'An employee with this email already exists' }, { status: 400 });
  }

  const employee = await prisma.employee.create({
    data: {
      name,
      email,
      password,
      department,
      managerId: managerId || null,
      joiningDate: new Date(joiningDate),
      role,
    },
  });

  // Initialize balance
  const config = await getConfig();
  const now = new Date();
  const year = now.getFullYear();

  let balance = initializeBalance(config);

  const joinDate = new Date(joiningDate);
  const startYear = joinDate.getFullYear();
  const startMonth = joinDate.getMonth();

  for (let y = startYear; y <= year; y++) {
    const mStart = y === startYear ? startMonth : 0;
    const mEnd = y === year ? now.getMonth() : 11;
    for (let m = mStart; m <= mEnd; m++) {
      balance = allocateMonthly(
        { joiningDate: joinDate.toISOString().split('T')[0] },
        balance,
        config,
        y,
        m,
      );
    }
  }

  await prisma.balance.create({
    data: {
      employeeId: employee.id,
      year,
      ...balance,
    },
  });

  const { password: _, ...safe } = employee;
  return NextResponse.json(safe, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, ...updates } = body;

  if (!id) {
    return NextResponse.json({ error: 'Employee ID required' }, { status: 400 });
  }

  // Don't overwrite password with empty string
  if ('password' in updates && !updates.password) {
    delete updates.password;
  }

  // Convert joiningDate string to Date if present
  if (updates.joiningDate && typeof updates.joiningDate === 'string') {
    updates.joiningDate = new Date(updates.joiningDate);
  }

  const updated = await prisma.employee.update({
    where: { id },
    data: updates,
  });

  const { password: _, ...safe } = updated;
  return NextResponse.json(safe);
}
