'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@/context/UserContext';
import { LeaveApplication } from '@/lib/types';
import { leaveTypeColors, statusColors, formatDate } from '@/lib/utils';

export default function MyLeaves() {
  const { currentUser } = useUser();
  const [leaves, setLeaves] = useState<LeaveApplication[]>([]);
  const [filter, setFilter] = useState<string>('all');

  const fetchLeaves = () => {
    if (!currentUser) return;
    fetch(`/api/leaves?employeeId=${currentUser.id}`)
      .then((r) => r.json())
      .then(setLeaves);
  };

  useEffect(() => {
    fetchLeaves();
  }, [currentUser]);

  const handleCancel = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this leave?')) return;

    const res = await fetch('/api/leaves', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action: 'cancel' }),
    });

    if (res.ok) {
      fetchLeaves();
    } else {
      const data = await res.json();
      alert(data.error || 'Failed to cancel');
    }
  };

  if (!currentUser) {
    return <p className="text-gray-500">Please select an employee first.</p>;
  }

  const filtered = filter === 'all' ? leaves : leaves.filter((l) => l.status === filter);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">My Leaves</h1>

      {/* Filters */}
      <div className="flex gap-2 mb-4">
        {['all', 'pending', 'approved', 'rejected', 'cancelled'].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              filter === s
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="text-gray-400 text-sm">No leave applications found.</p>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Start</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">End</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Days</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Reason</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((leave) => {
                const canCancel =
                  (leave.status === 'pending' || leave.status === 'approved') &&
                  new Date(leave.startDate) > new Date();

                return (
                  <tr key={leave.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${leaveTypeColors[leave.type]}`}>
                        {leave.type.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{formatDate(leave.startDate)}</td>
                    <td className="px-4 py-3 text-gray-600">{formatDate(leave.endDate)}</td>
                    <td className="px-4 py-3 text-gray-600">{leave.days}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-[200px] truncate">{leave.reason}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[leave.status]}`}>
                        {leave.status}
                      </span>
                      {leave.reviewNote && (
                        <p className="text-xs text-gray-400 mt-1">Note: {leave.reviewNote}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {canCancel && (
                        <button
                          onClick={() => handleCancel(leave.id)}
                          className="text-red-600 hover:text-red-800 text-xs font-medium hover:underline"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
