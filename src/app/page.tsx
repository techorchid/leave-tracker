'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@/context/UserContext';
import { BalanceCards } from '@/components/BalanceCards';
import { LeaveBalances, LeaveApplication, AppConfig } from '@/lib/types';
import { leaveTypeColors, statusColors } from '@/lib/utils';
import Link from 'next/link';

export default function Dashboard() {
  const { currentUser } = useUser();
  const [balances, setBalances] = useState<LeaveBalances | null>(null);
  const [recentLeaves, setRecentLeaves] = useState<LeaveApplication[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [config, setConfig] = useState<AppConfig | null>(null);

  useEffect(() => {
    if (!currentUser) return;

    fetch(`/api/balances?employeeId=${currentUser.id}`)
      .then((r) => r.json())
      .then(setBalances);

    fetch(`/api/leaves?employeeId=${currentUser.id}`)
      .then((r) => r.json())
      .then((leaves: LeaveApplication[]) => setRecentLeaves(leaves.slice(0, 5)));

    fetch('/api/config')
      .then((r) => r.json())
      .then(setConfig);

    if (currentUser.role !== 'employee') {
      fetch(`/api/leaves?managerId=${currentUser.id}&status=pending`)
        .then((r) => r.json())
        .then((leaves: LeaveApplication[]) => setPendingCount(leaves.length));
    }
  }, [currentUser]);

  if (!currentUser) return null;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Hello, {currentUser.name.split(' ')[0]}!
          </h1>
          <p className="text-gray-500 text-sm">
            {currentUser.department} &middot; {currentUser.role}
          </p>
        </div>
        <Link
          href="/apply"
          className="bg-indigo-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          + Apply Leave
        </Link>
      </div>

      {/* Balance Cards */}
      <div>
        <h2 className="text-lg font-semibold text-gray-700 mb-3">Leave Balances</h2>
        <BalanceCards balances={balances} config={config} />
      </div>

      {/* Pending Approvals Banner */}
      {currentUser.role !== 'employee' && pendingCount > 0 && (
        <Link
          href="/approvals"
          className="block bg-yellow-50 border border-yellow-200 rounded-lg p-4 hover:bg-yellow-100 transition-colors"
        >
          <span className="text-yellow-800 font-medium">
            You have {pendingCount} pending leave request{pendingCount > 1 ? 's' : ''} to review
          </span>
        </Link>
      )}

      {/* Recent Applications */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-700">Recent Applications</h2>
          <Link href="/my-leaves" className="text-sm text-indigo-600 hover:underline">
            View all
          </Link>
        </div>
        {recentLeaves.length === 0 ? (
          <p className="text-gray-400 text-sm">No leave applications yet.</p>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Dates</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Days</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentLeaves.map((leave) => (
                  <tr key={leave.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${leaveTypeColors[leave.type]}`}>
                        {leave.type.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {leave.startDate} to {leave.endDate}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{leave.days}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[leave.status]}`}>
                        {leave.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
