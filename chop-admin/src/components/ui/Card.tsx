import * as React from 'react';
import { ArrowUp, ArrowDown, Minus } from 'lucide-react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
}

function Card({ className, title, children }: CardProps) {
  return (
    <div className={`rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm ${className}`}>
      {title && (
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-neutral-900">{title}</h3>
        </div>
      )}
      {children}
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  trend?: string;
  trendType?: 'positive' | 'negative' | 'neutral';
}

function StatCard({ label, value, icon, trend, trendType }: StatCardProps) {
  const trendIcons = {
    positive: <ArrowUp className="h-3 w-3" />,
    negative: <ArrowDown className="h-3 w-3" />,
    neutral: <Minus className="h-3 w-3" />,
  };

  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">{label}</p>
          <p className="mt-1 text-xl font-semibold text-neutral-900">{value}</p>
          {trend && (
            <p className={`mt-1 text-xs flex items-center gap-1 ${trendType === 'positive' ? 'text-green-600 bg-green-50' : trendType === 'negative' ? 'text-red-600 bg-red-50' : 'text-neutral-600 bg-neutral-50'}`}>
              {trendIcons[trendType || 'neutral']} {trend}
            </p>
          )}
        </div>
        <div className="rounded-lg bg-neutral-100 p-2.5">{icon}</div>
      </div>
    </div>
  );
}

export { Card, StatCard };
