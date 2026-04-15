'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { SafeEmployee } from '@/lib/types';

interface UserContextType {
  currentUser: SafeEmployee | null;
  isLoading: boolean;
  employees: SafeEmployee[];
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  refreshEmployees: () => Promise<SafeEmployee[]>;
}

const UserContext = createContext<UserContextType>({
  currentUser: null,
  isLoading: true,
  employees: [],
  login: async () => ({ ok: false }),
  logout: () => {},
  refreshEmployees: async () => [],
});

export function UserProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<SafeEmployee | null>(null);
  const [employees, setEmployees] = useState<SafeEmployee[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshEmployees = async () => {
    const res = await fetch('/api/employees');
    const data = await res.json();
    setEmployees(data);
    return data;
  };

  // Restore session on mount
  useEffect(() => {
    const saved = localStorage.getItem('currentUser');
    if (saved) {
      try {
        setCurrentUser(JSON.parse(saved));
      } catch {
        localStorage.removeItem('currentUser');
      }
    }
    setIsLoading(false);
    refreshEmployees();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      return { ok: false, error: data.error || 'Login failed' };
    }

    setCurrentUser(data);
    localStorage.setItem('currentUser', JSON.stringify(data));
    return { ok: true };
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
  };

  return (
    <UserContext.Provider value={{ currentUser, isLoading, employees, login, logout, refreshEmployees }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
