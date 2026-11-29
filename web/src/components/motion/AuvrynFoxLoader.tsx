interface FoxLoaderProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  className?: string;
}

/** Quiet loading indicator: a thin accent spinner with an optional status line. */
export default function AuvrynFoxLoader({ size = 'md', text, className = '' }: FoxLoaderProps) {
  const dim = { sm: 'w-4 h-4 border-2', md: 'w-5 h-5 border-2', lg: 'w-6 h-6 border-[2.5px]' }[size];
  const label = text ? text.charAt(0).toUpperCase() + text.slice(1).toLowerCase().replace(/\.+$/, '…') : undefined;

  return (
    <div role="status" aria-live="polite" className={`inline-flex flex-col items-center justify-center gap-3 ${className}`}>
      <span className={`${dim} rounded-full border-line-strong border-t-accent animate-spin`} aria-hidden />
      <span className={label ? 'text-sm text-muted' : 'sr-only'}>{label ?? 'Loading'}</span>
    </div>
  );
}
