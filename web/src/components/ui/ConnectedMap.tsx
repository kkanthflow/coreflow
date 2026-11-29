import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import type { LucideIcon } from 'lucide-react';

/**
 * A workspace drawn as what it is: one organisation at the centre, its areas connected to it.
 * Layers sit at different depths (CSS 3D) and the whole plane tilts gently with the pointer.
 * Nodes are real links when given a `to`; counts are passed in by the caller from real data.
 */
export interface MapNode {
  key: string;
  label: string;
  icon: LucideIcon;
  /** Position in percent of the stage (0–100). */
  x: number;
  y: number;
  to?: string;
  value?: ReactNode;
  hint?: string;
  /** Draws attention to this node (e.g. something overdue). */
  alert?: boolean;
}

const CX = 50;
const CY = 50;

export default function ConnectedMap({
  nodes,
  center,
  className = '',
  ariaLabel,
}: {
  nodes: MapNode[];
  center: ReactNode;
  className?: string;
  ariaLabel: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [hot, setHot] = useState<string | null>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 120, damping: 18 });
  const sy = useSpring(py, { stiffness: 120, damping: 18 });
  const rotateY = useTransform(sx, [-0.5, 0.5], [-7, 7]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [6, -6]);
  // Lines are drawn in pixels so strokes and dashes keep their shape at any size.
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
    setHot(null);
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`relative [perspective:1100px] ${className}`}
      role="group"
      aria-label={ariaLabel}
    >
      <motion.div style={reduce ? undefined : { rotateX, rotateY }} className="relative w-full h-full [transform-style:preserve-3d]">
        {/* Links: curved, with a slow flow of light from the centre outwards */}
        <svg viewBox={`0 0 ${size.w || 1} ${size.h || 1}`} className="absolute inset-0 w-full h-full overflow-visible" aria-hidden>
          {size.w > 0 && nodes.map((n, i) => {
            const X = (v: number) => (v / 100) * size.w;
            const Y = (v: number) => (v / 100) * size.h;
            const [x0, y0, x1, y1] = [X(CX), Y(CY), X(n.x), Y(n.y)];
            const mx = (x0 + x1) / 2 + (y1 - y0) * 0.18;
            const my = (y0 + y1) / 2 - (x1 - x0) * 0.18;
            const d = `M ${x0} ${y0} Q ${mx} ${my} ${x1} ${y1}`;
            const dim = hot && hot !== n.key;
            return (
              <g key={n.key} style={{ opacity: dim ? 0.25 : 1, transition: 'opacity 200ms' }}>
                <motion.path
                  d={d}
                  fill="none"
                  className={n.alert ? 'stroke-accent' : 'stroke-line-strong'}
                  strokeWidth={hot === n.key ? 2 : 1.25}
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, delay: 0.15 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                />
                {!reduce && (
                  <path
                    d={d}
                    pathLength={100}
                    fill="none"
                    className="stroke-accent connected-flow"
                    strokeWidth={hot === n.key ? 2.5 : 1.75}
                    strokeLinecap="round"
                    style={{ animationDelay: `${1.1 + i * 0.6}s` }}
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Centre: the organisation */}
        <div className="absolute" style={{ left: `${CX}%`, top: `${CY}%`, transform: 'translate(-50%, -50%) translateZ(60px)' }}>
          <motion.div
            initial={reduce ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          >
            {center}
          </motion.div>
        </div>

        {/* Areas */}
        {nodes.map((n, i) => {
          const Icon = n.icon;
          const body = (
            <>
              <span
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
 n.alert ? 'bg-accent text-accent-fg border-accent' : 'bg-surface-2 text-accent border-line'
                }`}
                aria-hidden
              >
                <Icon size={15} strokeWidth={1.9} />
              </span>
              <span className="min-w-0 text-left">
                {n.value !== undefined && <span className="block text-base font-semibold tabular-nums leading-tight text-main">{n.value}</span>}
                <span className={`block leading-tight ${n.value !== undefined ? 'text-2xs text-muted' : 'text-xs font-medium text-main'}`}>{n.label}</span>
                {n.hint && <span className="block text-2xs text-accent font-medium leading-tight mt-0.5">{n.hint}</span>}
              </span>
            </>
          );
          const cls =
            'flex items-center gap-2 rounded-xl border border-line bg-surface/95 px-2.5 py-2 shadow-sm whitespace-nowrap transition-[transform,box-shadow,border-color] duration-200';
          return (
            <div
              key={n.key}
              className="absolute"
              style={{ left: `${n.x}%`, top: `${n.y}%`, transform: 'translate(-50%, -50%) translateZ(30px)' }}
              onPointerEnter={() => setHot(n.key)}
              onPointerLeave={() => setHot(null)}
            >
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.35 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
            >
              {n.to ? (
                <Link
                  to={n.to}
                  onFocus={() => setHot(n.key)}
                  onBlur={() => setHot(null)}
                  className={`${cls} hover:-translate-y-0.5 hover:shadow-md hover:border-accent/50 focus-visible:border-accent`}
                >
                  {body}
                </Link>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </motion.div>
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}
