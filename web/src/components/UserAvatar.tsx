/** The signed-in person's picture, or their initial when they haven't added one. */
export default function UserAvatar({ url, name, size = 28, className = '' }: { url?: string | null; name: string; size?: number; className?: string }) {
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  // Old builds could save a data: URL when storage failed; only show real stored images.
  const src = url && /^https?:\/\//.test(url) ? url : null;
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 rounded-full overflow-hidden bg-surface-3 text-main font-semibold ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.4)) }}
      aria-hidden
    >
      {src ? <img src={src} alt="" className="w-full h-full object-cover" draggable={false} /> : initial}
    </span>
  );
}
