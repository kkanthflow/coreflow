import React from 'react';

interface SettingsRowProps {
  icon?: React.ComponentType<{ size?: number; className?: string }> | React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  badge?: string;
  iconClassName?: string;
}

export default function SettingsRow({
  icon,
  title,
  description,
  children,
  action,
  disabled = false,
  className = '',
  badge,
  iconClassName = '',
}: SettingsRowProps) {
  const renderIcon = () => {
    if (!icon) return null;
    
    if (React.isValidElement(icon)) {
      return icon;
    }
    
    const IconComponent = icon as React.ComponentType<{ size?: number; className?: string }>;
    return <IconComponent size={16} className={`text-muted ${iconClassName}`} />;
  };

  return (
    <div
      className={`
 py-4 px-[18px] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-colors
        ${disabled ? 'opacity-55 pointer-events-none' : 'hover:bg-surface-2/30'}
        ${className}
      `}
    >
      {/* Left side: Icon + Title & Description (Gap 14px) */}
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        {icon && (
          <div className="w-8 h-8 rounded-lg bg-surface-2 flex items-center justify-center shrink-0 text-muted">
            {renderIcon()}
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-text text-sm leading-tight">
              {title}
            </span>
            {badge && (
              <span className="px-2 py-0.5 text-2xs tabular-nums font-medium rounded bg-surface-2 border border-line text-muted">
                {badge}
              </span>
            )}
          </div>

          {description && (
            <div className="text-xs text-muted leading-relaxed break-words">
              {description}
            </div>
          )}
        </div>
      </div>

      {/* Right side control area */}
      {(children || action) && (
        <div className="flex items-center gap-2 self-start sm:self-center shrink-0 pt-1 sm:pt-0 pl-12 sm:pl-0">
          {children}
          {action}
        </div>
      )}
    </div>
  );
}
