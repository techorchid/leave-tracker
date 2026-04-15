'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@/context/UserContext';
import { LeaveApplication, Employee, LeaveBalances } from '@/lib/types';
import { leaveTypeColors, formatDate } from '@/lib/utils';

export default function Approvals() {
  const { currentUser, employees } = useUser();
  const [pendingLeaves, setPendingLeaves] = useState<LeaveApplication[]>([]);
  const [balancesMap, setBalancesMap] = useState<Record<string, LeaveBalances>>({});
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const fetchPending = () => {
    if (!currentUser) return;
    fetch(`/api/leaves?managerId=${currentUser.id}&status=pending`)
      .then((r) => r.json())
      .then((leaves: LeaveApplication[]) => {
        setPendingLeaves(leaves);
        // Fetch balances for all employees with pending leaves
        const empIds = [...new Set(leaves.map((l) => l.employeeId))];
        empIds.forEach((id) => {
          fetch(`/api/balances?employeeId=${id}`)
            .then((r) => r.json())
            .then((bal: LeaveBalances) => {
              setBalancesMap((prev) => ({ ...prev, [id]: bal }));
            });
        });
      });
  };

  useEffect(() => {
    fetchPending();
  }, [currentUser]);

  const handleAction = async (leaveId: string, action: 'approve' | 'reject') => {
    const res = await fetch('/api/leaves', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: leaveId,
        action,
        reviewedBy: currentUser?.id,
        reviewNote: reviewNotes[leaveId] || '',
      }),
    });

    if (res.ok) {
      fetchPending();
      setReviewNotes((prev) => {
        const next = { ...prev };
        delete next[leaveId];
        return next;
      });
    } else {
      const data = await res.json();
      alert(data.error || 'Failed');
    }
  };

  if (!currentUser) {
    return <p className="text-gray-500">Please select an employee first.</p>;
  }

  if (currentUser.role === 'employee') {
    return <p className="text-gray-500">Only managers and admins can access approvals.</p>;
  }

  const getEmployeeName = (id: string) => employees.find((e) => e.id === id)?.name || id;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Pending Approvals</h1>

      {pendingLeaves.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-4xl mb-2">✅</div>
          <p className="text-gray-500">No pending leave requests. All caught up!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingLeaves.map((leave) => {
            const empBalance = balancesMap[leave.employeeId];
            const balKey = leave.type as keyof LeaveBalances;
            const remaining = empBalance && balKey in empBalance ? empBalance[balKey] : '—';

            return (
              <div key={leave.id} className="bg-white border border-gray-200 rounded-lg p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-semibold text-gray-800">
                        {getEmployeeName(leave.employeeId)}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${leaveTypeColors[leave.type]}`}>
                        {leave.type.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500">
                      {formatDate(leave.startDate)} → {formatDate(leave.endDate)} &middot; {leave.days} day{leave.days > 1 ? 's' : ''}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">{leave.reason}</p>
                    {leave.type !== 'lwp' && (
                      <p className="text-xs text-gray-400 mt-1">
                        Balance after approval: {typeof remaining === 'number' ? remaining - leave.days : '—'} days
                      </p>
                    )}
                  </div>
                  <p className="text-xs text-gray-400">
                    Applied: {formatDate(leave.appliedOn.split('T')[0])}
                  </p>
                </div>

                <div className="flex items-center gap-3 mt-3 pt-3 border-t border-gray-100">
                  <input
                    type="text"
                    placeholder="Add a note (optional)..."
                    value={reviewNotes[leave.id] || ''}
                    onChange={(e) => setReviewNotes((prev) => ({ ...prev, [leave.id]: e.target.value }))}
                    className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    onClick={() => handleAction(leave.id, 'approve')}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleAction(leave.id, 'reject')}
                    className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
                  >
                    Reject
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
