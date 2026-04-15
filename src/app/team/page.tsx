'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@/context/UserContext';
import { LeaveApplication, Employee } from '@/lib/types';
import { leaveTypeColors } from '@/lib/utils';

export default function TeamCalendar() {
  const { currentUser, employees } = useUser();
  const [leaves, setLeaves] = useState<LeaveApplication[]>([]);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  useEffect(() => {
    // Fetch all approved leaves
    fetch('/api/leaves?status=approved')
      .then((r) => r.json())
      .then(setLeaves);
  }, []);

  if (!currentUser) {
    return <p className="text-gray-500">Please select an employee first.</p>;
  }

  const { year, month } = currentMonth;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = new Date(year, month).toLocaleString('en', { month: 'long', year: 'numeric' });

  // Filter leaves that overlap with current month
  const monthStart = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const monthEnd = `${year}-${String(month + 1).padStart(2, '0')}-${daysInMonth}`;

  const monthLeaves = leaves.filter(
    (l) => l.startDate <= monthEnd && l.endDate >= monthStart
  );

  // Group by employee
  const employeeLeaves: Record<string, LeaveApplication[]> = {};
  monthLeaves.forEach((l) => {
    if (!employeeLeaves[l.employeeId]) employeeLeaves[l.employeeId] = [];
    employeeLeaves[l.employeeId].push(l);
  });

  const activeEmployees = employees.filter((e) => e.isActive);

  const prevMonth = () => {
    setCurrentMonth((prev) => {
      if (prev.month === 0) return { year: prev.year - 1, month: 11 };
      return { ...prev, month: prev.month - 1 };
    });
  };

  const nextMonth = () => {
    setCurrentMonth((prev) => {
      if (prev.month === 11) return { year: prev.year + 1, month: 0 };
      return { ...prev, month: prev.month + 1 };
    });
  };

  const isOnLeave = (employeeId: string, day: number): LeaveApplication | null => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const empLeaves = employeeLeaves[employeeId] || [];
    return empLeaves.find((l) => l.startDate <= dateStr && l.endDate >= dateStr) || null;
  };

  const isWeekend = (day: number): boolean => {
    const date = new Date(year, month, day);
    return date.getDay() === 0 || date.getDay() === 6;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Team Calendar</h1>
        <div className="flex items-center gap-3">
          <button onClick={prevMonth} className="px-3 py-1.5 bg-gray-100 rounded-lg hover:bg-gray-200 text-sm">
            Prev
          </button>
          <span className="font-semibold text-gray-700 min-w-[160px] text-center">{monthName}</span>
          <button onClick={nextMonth} className="px-3 py-1.5 bg-gray-100 rounded-lg hover:bg-gray-200 text-sm">
            Next
          </button>
        </div>
      </div>

      {activeEmployees.length === 0 ? (
        <p className="text-gray-400 text-sm">No employees found.</p>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-3 py-2 font-medium text-gray-600 sticky left-0 bg-gray-50 min-w-[140px]">
                  Employee
                </th>
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => (
                  <th
                    key={day}
                    className={`px-1 py-2 text-center font-medium min-w-[28px] ${
                      isWeekend(day) ? 'text-gray-300 bg-gray-50' : 'text-gray-600'
                    }`}
                  >
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {activeEmployees.map((emp) => (
                <tr key={emp.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium text-gray-700 sticky left-0 bg-white">
                    {emp.name}
                  </td>
                  {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                    const leave = isOnLeave(emp.id, day);
                    const weekend = isWeekend(day);
                    return (
                      <td
                        key={day}
                        className={`px-0.5 py-2 text-center ${
                          weekend ? 'bg-gray-50' : ''
                        }`}
                        title={leave ? `${leave.type} leave` : ''}
                      >
                        {leave && !weekend && (
                          <div
                            className={`w-5 h-5 rounded-sm mx-auto ${leaveTypeColors[leave.type].replace('text-', 'bg-').split(' ')[0]}`}
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Legend */}
      <div className="flex gap-4 mt-4 text-xs text-gray-500">
        {Object.entries(leaveTypeColors).map(([type, cls]) => (
          <div key={type} className="flex items-center gap-1">
            <span className={`inline-block w-3 h-3 rounded-sm ${cls}`} />
            {type.toUpperCase()}
          </div>
        ))}
      </div>
    </div>
  );
}
