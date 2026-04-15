'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/context/UserContext';
import { AppConfig, BalancesData, LeaveBalances, SafeEmployee } from '@/lib/types';
import { formatDate } from '@/lib/utils';

export default function Admin() {
  const { currentUser, employees, refreshEmployees } = useUser();
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [balances, setBalances] = useState<BalancesData>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [showConfigEditor, setShowConfigEditor] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<SafeEmployee | null>(null);
  const [allocateMsg, setAllocateMsg] = useState('');
  const [activeTab, setActiveTab] = useState<'employees' | 'balances' | 'config' | 'allocate'>('employees');

  // Form state
  const [form, setForm] = useState({
    name: '', email: '', password: '', department: '', managerId: '', joiningDate: '', role: 'employee' as string,
  });

  useEffect(() => {
    fetch('/api/config').then((r) => r.json()).then(setConfig);
    fetch('/api/balances').then((r) => r.json()).then(setBalances);
  }, []);

  const resetForm = () => {
    setForm({ name: '', email: '', password: '', department: '', managerId: '', joiningDate: '', role: 'employee' });
    setEditingEmployee(null);
    setShowAddForm(false);
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });

    if (res.ok) {
      await refreshEmployees();
      // Refresh balances
      fetch('/api/balances').then((r) => r.json()).then(setBalances);
      resetForm();
    } else {
      const data = await res.json();
      alert(data.error || 'Failed to add employee');
    }
  };

  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;

    const res = await fetch('/api/employees', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: editingEmployee.id, ...form }),
    });

    if (res.ok) {
      await refreshEmployees();
      resetForm();
    } else {
      const data = await res.json();
      alert(data.error || 'Failed to update employee');
    }
  };

  const startEdit = (emp: SafeEmployee) => {
    setForm({
      name: emp.name,
      email: emp.email,
      password: '',
      department: emp.department,
      managerId: emp.managerId || '',
      joiningDate: emp.joiningDate,
      role: emp.role,
    });
    setEditingEmployee(emp);
    setShowAddForm(true);
  };

  const handleAllocate = async () => {
    const now = new Date();
    const res = await fetch('/api/allocate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year: now.getFullYear(), month: now.getMonth() }),
    });
    const data = await res.json();
    setAllocateMsg(data.message || 'Done');
    // Refresh balances
    fetch('/api/balances').then((r) => r.json()).then(setBalances);
  };

  const handleSaveConfig = async () => {
    if (!config) return;
    const res = await fetch('/api/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });
    if (res.ok) {
      setShowConfigEditor(false);
      alert('Config saved!');
    }
  };

  const year = new Date().getFullYear().toString();

  const tabs = [
    { id: 'employees' as const, label: 'Employees' },
    { id: 'balances' as const, label: 'Balances' },
    { id: 'config' as const, label: 'Leave Policy' },
    { id: 'allocate' as const, label: 'Allocation' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Admin Panel</h1>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Employees Tab */}
      {activeTab === 'employees' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-500">{employees.length} employees</p>
            <button
              onClick={() => { resetForm(); setShowAddForm(true); }}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700"
            >
              + Add Employee
            </button>
          </div>

          {/* Add/Edit Form */}
          {showAddForm && (
            <form
              onSubmit={editingEmployee ? handleUpdateEmployee : handleAddEmployee}
              className="bg-white border border-gray-200 rounded-lg p-5 mb-4 space-y-4"
            >
              <h3 className="font-semibold text-gray-700">
                {editingEmployee ? 'Edit Employee' : 'Add New Employee'}
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Name *</label>
                  <input
                    type="text" required value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Email *</label>
                  <input
                    type="email" required value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Password {editingEmployee ? '(leave blank to keep)' : '*'}
                  </label>
                  <input
                    type="password" required={!editingEmployee} value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={editingEmployee ? 'Leave blank to keep current' : 'Set a password'}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Department *</label>
                  <input
                    type="text" required value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Joining Date *</label>
                  <input
                    type="date" required value={form.joiningDate}
                    onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Role *</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="employee">Employee</option>
                    <option value="manager">Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Manager</label>
                  <select
                    value={form.managerId}
                    onChange={(e) => setForm({ ...form, managerId: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">None</option>
                    {employees
                      .filter((e) => e.role === 'manager' || e.role === 'admin')
                      .map((e) => (
                        <option key={e.id} value={e.id}>{e.name}</option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">
                  {editingEmployee ? 'Update' : 'Add Employee'}
                </button>
                <button type="button" onClick={resetForm} className="bg-gray-100 text-gray-600 px-4 py-2 rounded-lg text-sm hover:bg-gray-200">
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Employee List */}
          {employees.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">No employees yet. Add your first employee above.</p>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Department</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Role</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Manager</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Joined</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{emp.name}</td>
                      <td className="px-4 py-3 text-gray-600">{emp.email}</td>
                      <td className="px-4 py-3 text-gray-600">{emp.department}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          emp.role === 'admin' ? 'bg-red-100 text-red-700' :
                          emp.role === 'manager' ? 'bg-blue-100 text-blue-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {emp.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {emp.managerId ? employees.find((e) => e.id === emp.managerId)?.name || '—' : '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{formatDate(emp.joiningDate)}</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => startEdit(emp)}
                          className="text-indigo-600 hover:underline text-xs font-medium"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Balances Tab */}
      {activeTab === 'balances' && (
        <div>
          <h3 className="font-semibold text-gray-700 mb-4">Leave Balances — {year}</h3>
          {employees.length === 0 ? (
            <p className="text-gray-400 text-sm">No employees yet.</p>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Employee</th>
                    <th className="text-center px-4 py-3 font-medium text-blue-600">EL</th>
                    <th className="text-center px-4 py-3 font-medium text-green-600">CL</th>
                    <th className="text-center px-4 py-3 font-medium text-orange-600">SL</th>
                    <th className="text-center px-4 py-3 font-medium text-pink-600">Maternity</th>
                    <th className="text-center px-4 py-3 font-medium text-purple-600">Paternity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {employees.map((emp) => {
                    const bal = balances[emp.id]?.[year] as LeaveBalances | undefined;
                    return (
                      <tr key={emp.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{emp.name}</td>
                        <td className="px-4 py-3 text-center">{bal?.earned ?? 0}</td>
                        <td className="px-4 py-3 text-center">{bal?.casual ?? 0}</td>
                        <td className="px-4 py-3 text-center">{bal?.sick ?? 0}</td>
                        <td className="px-4 py-3 text-center">{bal?.maternity ?? 0}</td>
                        <td className="px-4 py-3 text-center">{bal?.paternity ?? 0}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Config Tab */}
      {activeTab === 'config' && config && (
        <div>
          <h3 className="font-semibold text-gray-700 mb-4">Leave Policy Configuration</h3>
          <div className="bg-white rounded-lg border border-gray-200 p-5 space-y-4">
            {Object.entries(config.leaveTypes).map(([key, tc]) => (
              <div key={key} className="grid grid-cols-5 gap-4 items-center border-b border-gray-100 pb-3">
                <div className="font-medium text-gray-700">{tc.label}</div>
                <div>
                  <label className="block text-xs text-gray-500">Monthly Credit</label>
                  <input
                    type="number" step="0.25" value={tc.monthlyCredit}
                    onChange={(e) => {
                      const updated = { ...config };
                      updated.leaveTypes[key].monthlyCredit = parseFloat(e.target.value) || 0;
                      setConfig(updated);
                    }}
                    className="w-full border border-gray-300 rounded px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500">Max Accumulation</label>
                  <input
                    type="number" value={tc.maxAccumulation ?? ''}
                    onChange={(e) => {
                      const updated = { ...config };
                      updated.leaveTypes[key].maxAccumulation = e.target.value ? parseFloat(e.target.value) : null;
                      setConfig(updated);
                    }}
                    placeholder="No limit"
                    className="w-full border border-gray-300 rounded px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox" checked={tc.carryForward}
                    onChange={(e) => {
                      const updated = { ...config };
                      updated.leaveTypes[key].carryForward = e.target.checked;
                      setConfig(updated);
                    }}
                    className="rounded"
                  />
                  <label className="text-xs text-gray-500">Carry Forward</label>
                </div>
                {tc.oneTime && (
                  <div>
                    <label className="block text-xs text-gray-500">Total Days</label>
                    <input
                      type="number" value={tc.totalDays ?? ''}
                      onChange={(e) => {
                        const updated = { ...config };
                        updated.leaveTypes[key].totalDays = parseInt(e.target.value) || 0;
                        setConfig(updated);
                      }}
                      className="w-full border border-gray-300 rounded px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}
              </div>
            ))}
            <button
              onClick={handleSaveConfig}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700"
            >
              Save Configuration
            </button>
          </div>
        </div>
      )}

      {/* Allocate Tab */}
      {activeTab === 'allocate' && (
        <div>
          <h3 className="font-semibold text-gray-700 mb-4">Monthly Leave Allocation</h3>
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <p className="text-sm text-gray-600 mb-4">
              Click the button below to credit monthly leave balances for all active employees
              for the current month ({new Date().toLocaleString('en', { month: 'long', year: 'numeric' })}).
            </p>
            <p className="text-xs text-gray-400 mb-4">
              Pro-rata applies only for employees joining in the current month. Carry-forward limits are enforced.
            </p>
            <button
              onClick={handleAllocate}
              className="bg-green-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
            >
              Run Monthly Allocation
            </button>
            {allocateMsg && (
              <p className="mt-3 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">
                {allocateMsg}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
