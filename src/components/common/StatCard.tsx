import { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: {
    value: number;
    isUp: boolean;
  };
  color?: 'cyan' | 'green' | 'orange' | 'red';
  className?: string;
}

const colorStyles = {
  cyan: 'from-techcyan-500/20 to-techcyan-600/5 text-techcyan-400',
  green: 'from-success-500/20 to-success-600/5 text-success-400',
  orange: 'from-warning-500/20 to-warning-600/5 text-warning-400',
  red: 'from-danger-500/20 to-danger-600/5 text-danger-400',
};

export function StatCard({ title, value, icon, trend, color = 'cyan', className }: StatCardProps) {
  return (
    <div className={cn(
      'glass-card p-5 relative overflow-hidden group',
      'hover:shadow-glow-cyan transition-all duration-300',
      className
    )}>
      <div className={cn(
        'absolute inset-0 bg-gradient-to-br opacity-50 group-hover:opacity-70 transition-opacity',
        colorStyles[color]
      )} />
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <p className="text-sm text-white/60 font-medium">{title}</p>
          <div className={cn(
            'w-10 h-10 rounded-lg flex items-center justify-center bg-white/5',
            color === 'cyan' && 'text-techcyan-400',
            color === 'green' && 'text-success-400',
            color === 'orange' && 'text-warning-400',
            color === 'red' && 'text-danger-400',
          )}>
            {icon}
          </div>
        </div>
        <p className="text-3xl font-bold text-white font-display mb-2">{value}</p>
        {trend && (
          <div className={cn(
            'text-xs font-medium flex items-center gap-1',
            trend.isUp ? 'text-success-400' : 'text-danger-400'
          )}>
            <span>{trend.isUp ? '↑' : '↓'}</span>
            <span>{Math.abs(trend.value).toFixed(1)}%</span>
            <span className="text-white/40">较上周</span>
          </div>
        )}
      </div>
    </div>
  );
}
