import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useAnimate, useReducedMotion } from 'motion/react';
import ProjectRecord from './ProjectRecord';
import { FOX_PRESENTING } from '../../lib/mascot';

/** What the fox says about each record entry, in the same order as ProjectRecord's entries. */
const LINES = [
  'Both sides agreed the scope. That’s the baseline.',
  'A change, priced and approved before anyone did the work.',
  'Now it’s waiting on the client — and the clock shows it.',
  'Delivered, with the evidence attached.',
  'The invoice already includes the approved change.',
  'Paid. The client’s receipt, checked by your team.',
];

function Fox({ className, sizes }: { className?: string; sizes: string }) {
  return (
    <img
      src={FOX_PRESENTING.src}
      srcSet={FOX_PRESENTING.srcSet}
      sizes={sizes}
      width={FOX_PRESENTING.width}
      height={FOX_PRESENTING.height}
      alt="The Auvryn fox, presenting the project record"
      className={`w-full h-auto object-contain select-none ${className || ''}`}
      draggable={false}
      fetchPriority="high"
    />
  );
}

export default function HeroStage() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [scope, animate] = useAnimate();
  const first = useRef(true);
  const onActive = useCallback((i: number) => setActive(i), []);

  // A small nod towards the record whenever a new entry is shown.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduce || !scope.current) return;
    animate(scope.current, { rotate: [0, -3.5, 0], y: [0, -4, 0] }, { duration: 0.55, ease: 'easeOut' });
  }, [active, reduce, animate, scope]);

  const bubble = (
    <motion.p
      key={active}
      initial={reduce ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      aria-hidden="true"
      className="relative rounded-xl rounded-br-sm border border-line bg-surface px-3 py-2 text-xs sm:text-sm text-main shadow-sm leading-snug"
    >
      {LINES[active]}
    </motion.p>
  );

  return (
    <div className="relative">
      {/* Small and medium screens: the fox peeks over the top of the record and narrates */}
      <div className="xl:hidden relative z-0 flex items-end gap-2 -mb-8 sm:-mb-10 pl-1">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
          className="w-32 sm:w-40 shrink-0"
        >
          <Fox sizes="160px" />
        </motion.div>
        <div className="mb-14 sm:mb-16 max-w-[15rem]">{bubble}</div>
      </div>

      {/* Large screens: the fox stands beside the record, presenting it */}
      <div className="relative xl:pl-[12.5rem] 2xl:pl-[15rem]">
        <div className="hidden xl:block absolute left-0 bottom-6 w-[15rem] 2xl:w-[18rem] z-0">
          {/* The fox stands on a soft beige floor, so it reads as placed rather than pasted */}
          <span aria-hidden className="absolute -bottom-2 left-[8%] right-[18%] h-6 rounded-[50%] bg-sand/35 dark:bg-umber/60 blur-md" />
          <div className="absolute -top-14 -left-10 2xl:-left-4 w-52 z-[1]">{bubble}</div>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 36, rotate: -6 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
          >
            <div ref={scope} style={{ transformOrigin: '50% 90%' }}>
              <Fox sizes="(min-width: 1536px) 288px, 240px" className="drop-shadow-[0_18px_28px_rgba(30,36,32,0.16)]" />
            </div>
          </motion.div>
        </div>
        <div className="relative z-10">
          <ProjectRecord onActiveChange={onActive} />
        </div>
      </div>
    </div>
  );
}
