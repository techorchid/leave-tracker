import { NextRequest, NextResponse } from 'next/server';
import { prisma, getConfig } from '@/lib/data';
import { countWorkingDays, isDateInPast } from '@/lib/utils';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const employeeId = searchParams.get('employeeId');
  const managerId = searchParams.get('managerId');
  const status = searchParams.get('status');

  const where: Record<string, unknown> = {};

  if (employeeId) {
    where.employeeId = employeeId;
  }

  if (managerId) {
    const reports = await prisma.employee.findMany({
      where: { managerId },
      select: { id: true },
    });
    where.employeeId = { in: reports.map((r) => r.id) };
  }

  if (status) {
    where.status = status;
  }

  const leaves = await prisma.leave.findMany({
    where,
    orderBy: { appliedOn: 'desc' },
  });

  // Convert dates to strings for the frontend
  return NextResponse.json(
    leaves.map((l) => ({
      ...l,
      startDate: l.startDate.toISOString().split('T')[0],
      endDate: l.endDate.toISOString().split('T')[0],
      appliedOn: l.appliedOn.toISOString(),
      reviewedOn: l.reviewedOn?.toISOString() || null,
    }))
  );
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { employeeId, type, startDate, endDate, reason } = body;

  if (!employeeId || !type || !startDate || !endDate || !reason) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  if (isDateInPast(startDate)) {
    return NextResponse.json({ error: 'Cannot apply leave for past dates' }, { status: 400 });
  }

  if (new Date(endDate) < new Date(startDate)) {
    return NextResponse.json({ error: 'End date must be after start date' }, { status: 400 });
  }

  const config = await getConfig();
  const days = countWorkingDays(startDate, endDate, config);

  if (days === 0) {
    return NextResponse.json({ error: 'No working days in the selected range' }, { status: 400 });
  }

  // Check balance (except LWP)
  if (type !== 'lwp') {
    const year = new Date(startDate).getFullYear();
    const balance = await prisma.balance.findUnique({
      where: { employeeId_year: { employeeId, year } },
    });

    if (balance && type in balance) {
      const available = balance[type as keyof typeof balance] as number;
      if (available < days) {
        return NextResponse.json(
          { error: `Insufficient ${type} leave balance. Available: ${available}, Requested: ${days}` },
          { status: 400 }
        );
      }
    }
  }

  // Check overlapping leaves
  const overlapping = await prisma.leave.findFirst({
    where: {
      employeeId,
      status: { in: ['pending', 'approved'] },
      startDate: { lte: new Date(endDate) },
      endDate: { gte: new Date(startDate) },
    },
  });

  if (overlapping) {
    return NextResponse.json({ error: 'Overlapping leave application exists' }, { status: 400 });
  }

  const leave = await prisma.leave.create({
    data: {
      employeeId,
      type,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      days,
      reason,
    },
  });

  return NextResponse.json(
    {
      ...leave,
      startDate: leave.startDate.toISOString().split('T')[0],
      endDate: leave.endDate.toISOString().split('T')[0],
      appliedOn: leave.appliedOn.toISOString(),
    },
    { status: 201 }
  );
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, action, reviewedBy, reviewNote } = body;

  if (!id || !action) {
    return NextResponse.json({ error: 'Leave ID and action required' }, { status: 400 });
  }

  const leave = await prisma.leave.findUnique({ where: { id } });
  if (!leave) {
    return NextResponse.json({ error: 'Leave not found' }, { status: 404 });
  }

  if (action === 'approve' || action === 'reject') {
    if (leave.status !== 'pending') {
      return NextResponse.json({ error: 'Can only approve/reject pending leaves' }, { status: 400 });
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected';

    // On approval, deduct balance (except LWP)
    if (action === 'approve' && leave.type !== 'lwp') {
      const year = leave.startDate.getFullYear();
      await prisma.balance.update({
        where: { employeeId_year: { employeeId: leave.employeeId, year } },
        data: { [leave.type]: { decrement: leave.days } },
      });
    }

    const updated = await prisma.leave.update({
      where: { id },
      data: {
        status: newStatus,
        reviewedBy: reviewedBy || null,
        reviewedOn: new Date(),
        reviewNote: reviewNote || null,
      },
    });

    return NextResponse.json({
      ...updated,
      startDate: updated.startDate.toISOString().split('T')[0],
      endDate: updated.endDate.toISOString().split('T')[0],
    });
  }

  if (action === 'cancel') {
    if (leave.status !== 'pending' && leave.status !== 'approved') {
      return NextResponse.json({ error: 'Can only cancel pending or approved leaves' }, { status: 400 });
    }

    if (isDateInPast(leave.startDate.toISOString().split('T')[0])) {
      return NextResponse.json({ error: 'Cannot cancel a leave that has already started' }, { status: 400 });
    }

    // Refund balance if approved
    if (leave.status === 'approved' && leave.type !== 'lwp') {
      const year = leave.startDate.getFullYear();
      await prisma.balance.update({
        where: { employeeId_year: { employeeId: leave.employeeId, year } },
        data: { [leave.type]: { increment: leave.days } },
      });
    }

    const updated = await prisma.leave.update({
      where: { id },
      data: { status: 'cancelled' },
    });

    return NextResponse.json({
      ...updated,
      startDate: updated.startDate.toISOString().split('T')[0],
      endDate: updated.endDate.toISOString().split('T')[0],
    });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
