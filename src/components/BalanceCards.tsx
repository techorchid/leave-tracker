'use client';

import { LeaveBalances, AppConfig } from '@/lib/types';

interface BalanceCardsProps {
  balances: LeaveBalances | null;
  config: AppConfig | null;
}

const cardColors: Record<string, { bg: string; border: string; text: string; icon: string }> = {
  earned: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', icon: '📘' },
  casual: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700', icon: '🌿' },
  sick: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700', icon: '🏥' },
  maternity: { bg: 'bg-pink-50', border: 'border-pink-200', text: 'text-pink-700', icon: '👶' },
  paternity: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', icon: '👨‍👧' },
};

export function BalanceCards({ balances, config }: BalanceCardsProps) {
  if (!balances) {
    return (
      <div className="text-gray-500 text-sm">No balance data available. Ask admin to run monthly allocation.</div>
    );
  }

  const types = Object.keys(balances) as (keyof LeaveBalances)[];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {types.map((type) => {
        const colors = cardColors[type] || cardColors.earned;
        const label = config?.leaveTypes[type]?.label || type;
        return (
          <div
            key={type}
            className={`${colors.bg} ${colors.border} border rounded-xl p-4 transition-shadow hover:shadow-md`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-lg">{colors.icon}</span>
              <span className={`text-xs font-semibold uppercase tracking-wide ${colors.text}`}>
                {label}
              </span>
            </div>
            <div className={`text-3xl font-bold ${colors.text}`}>{balances[type]}</div>
            <div className="text-xs text-gray-500 mt-1">days available</div>
          </div>
        );
      })}
    </div>
  );
}
