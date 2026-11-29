import { useEffect, useRef, type ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { FOX_PRESENTING, type FoxArt } from '../../lib/mascot';

/**
 * The original fox artwork on a small 3D stage: the ground shadow, the fox and its speech bubble sit
 * at different depths, so the fox turns towards the pointer and the layers separate. Mouse only;
 * still under reduced motion and on touch.
 */
export default function FoxStage({
  say,
  className = '',
  imgClassName = 'w-48',
  bubbleClassName = '',
  priority = false,
  art = FOX_PRESENTING,
}: {
  say?: ReactNode;
  className?: string;
  imgClassName?: string;
  bubbleClassName?: string;
  priority?: boolean;
  /** Which approved pose to show: the presenting fox unless the context calls for another. */
  art?: FoxArt;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 140, damping: 16 });
  const sy = useSpring(py, { stiffness: 140, damping: 16 });
  const rotateY = useTransform(sx, [-0.5, 0.5], [-14, 14]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [8, -8]);
  const shadowX = useTransform(sx, [-0.5, 0.5], [10, -10]);

  // Track the pointer across the whole surrounding panel, not just the image.
  useEffect(() => {
    const host = ref.current?.parentElement;
    if (reduce || !host) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      px.set(Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5)));
      py.set(Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5)));
    };
    const onLeave = () => {
      px.set(0);
      py.set(0);
    };
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    return () => {
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
    };
  }, [reduce, px, py]);

  return (
    <div
      ref={ref}
      className={`relative [perspective:900px] ${className}`}
      aria-hidden="true"
    >
      <motion.div
        style={reduce ? undefined : { rotateX, rotateY }}
        className="relative [transform-style:preserve-3d]"
        initial={reduce ? false : { opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <motion.span
          style={reduce ? undefined : { x: shadowX }}
          className="absolute left-[12%] right-[12%] bottom-[2%] h-[9%] rounded-[50%] bg-umber/25 blur-md"
        />
        <img
          src={art.src}
          srcSet={art.srcSet}
          sizes="(min-width: 1536px) 288px, 224px"
          width={art.width}
          height={art.height}
          alt=""
          draggable={false}
          fetchPriority={priority ? 'high' : 'auto'}
          className={`relative h-auto object-contain select-none [transform:translateZ(40px)] ${imgClassName}`}
        />
        {say && (
          <span className={`absolute [transform:translateZ(80px)] ${bubbleClassName}`}>
            <motion.span
              initial={reduce ? false : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6, duration: 0.3 }}
              className="block rounded-xl rounded-bl-sm border border-line bg-surface px-3 py-2 text-xs sm:text-sm text-main shadow-md leading-snug"
            >
              {say}
            </motion.span>
          </span>
        )}
      </motion.div>
    </div>
  );
}
