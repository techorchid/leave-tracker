import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/data';

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password required' }, { status: 400 });
  }

  const employee = await prisma.employee.findFirst({
    where: {
      email: { equals: email, mode: 'insensitive' },
      password,
    },
  });

  if (!employee) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }

  if (!employee.isActive) {
    return NextResponse.json({ error: 'Account is deactivated' }, { status: 403 });
  }

  const { password: _, ...safe } = employee;
  return NextResponse.json(safe);
}
