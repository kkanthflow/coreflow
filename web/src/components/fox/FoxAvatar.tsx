import { FOX_HEAD } from '../../lib/mascot';

/**
 * The fox's head, cropped from the approved presenting artwork. It sits on a fixed beige disc so
 * the fox keeps its own colours whichever theme is on.
 */
export default function FoxAvatar({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <span
      className={`inline-block shrink-0 rounded-full overflow-hidden bg-beige ring-1 ring-sand/60 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img src={FOX_HEAD} alt="" width={size} height={size} className="w-full h-full object-cover" draggable={false} />
    </span>
  );
}
