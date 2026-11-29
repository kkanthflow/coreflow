import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BRAND } from '../brand';
import { FOX_PRESENTING } from '../lib/mascot';

/**
 * Brand intro: the original fox rises in and presents the Auvryn mark, the name and tagline
 * reveal, then the panel lifts away to show the app, which has been loading underneath the
 * whole time. Nothing waits on it.
 *
 * When it plays:
 *  - first visit on this browser: the full intro (about 2.6 s)
 *  - a returning visitor's first page in a new browser session: a short version (about 1.2 s)
 *  - every other page load or navigation in the session: never
 *  - reduced motion: a still brand card for a moment on the first visit only, then a fade
 *  - never on links that carry auth state or join a call (reset links, invites, meeting rooms)
 * Click, tap or any key skips it.
 */
const SEEN = 'auvryn_intro_seen';
const SESSION = 'auvryn_intro_session';
const SKIP_PATHS = /^\/(reset-password|accept-invite|invite\/|meetings\/[^/]+\/room)/;

type Mode = 'full' | 'short' | 'still' | null;

// Decided once per page load (React may call state initialisers twice in development).
let decided: Mode | undefined;
function decide(): Mode {
  if (decided === undefined) decided = decideOnce();
  return decided;
}
function decideOnce(): Mode {
  try {
    if (sessionStorage.getItem(SESSION)) return null;
    sessionStorage.setItem(SESSION, '1');
    const { pathname, hash, search } = window.location;
    if (SKIP_PATHS.test(pathname) || /access_token|error_description|type=recovery/.test(hash + search)) return null;
    const seen = !!localStorage.getItem(SEEN);
    localStorage.setItem(SEEN, '1');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return seen ? null : 'still';
    return seen ? 'short' : 'full';
  } catch {
    return null; // storage blocked: don't risk showing it on every load
  }
}

const EASE = [0.16, 1, 0.3, 1] as const;

export default function BrandIntro() {
  const [mode] = useState<Mode>(decide);
  const [open, setOpen] = useState(mode !== null);
  // index.html covers the pre-built homepage until this mounts (see the intro-pending class there).
  // By now the intro, if any, is on screen, so the cover can go.
  useEffect(() => {
    document.documentElement.classList.remove('intro-pending');
  }, []);
  const full = mode === 'full';
  const still = mode === 'still';
  // Timeline (seconds). The short version runs the same beats, compressed.
  const k = full ? 1 : 0.5;
  const total = still ? 0.9 : full ? 2.3 : 1.2; // plus the exit wipe (about 0.6 s)

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => setOpen(false), total * 1000);
    const skip = () => setOpen(false);
    window.addEventListener('keydown', skip, { once: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', skip);
    };
  }, [open, total]);

  if (mode === null) return null;

  const dark = document.documentElement.classList.contains('dark');
  const c = dark
    ? { bg: '#121614', ink: '#EEECE4', muted: '#B0B2A8', copper: '#7AA88A', glow: 'rgba(110,154,125,0.24)' }
    : { bg: '#F5F5F0', ink: '#1E2420', muted: '#575E59', copper: '#5D866C', glow: 'rgba(194,166,140,0.32)' };
  const words = BRAND.tagline.split(' ');
  const name = BRAND.productName.toUpperCase().split('');

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="intro"
          aria-hidden="true"
          onPointerDown={() => setOpen(false)}
          className="fixed inset-0 z-[1000] flex items-center justify-center overflow-hidden cursor-pointer select-none"
          style={{ background: c.bg }}
          initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          // Exit: the panel lifts away from the bottom, revealing the page underneath.
          exit={still ? { opacity: 0, transition: { duration: 0.35 } } : { clipPath: 'inset(0% 0% 100% 0%)', transition: { duration: 0.6 * Math.max(k, 0.75), ease: [0.7, 0, 0.2, 1] } }}
        >
          {/* A soft copper light behind the fox, growing as it arrives */}
          <motion.div
            className="absolute w-[56vmin] h-[56vmin] rounded-full blur-3xl"
            style={{ background: c.glow }}
            initial={still ? false : { scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.2 * k, ease: EASE }}
          />

          <motion.div
            className="relative flex items-center gap-4 sm:gap-8 px-6"
            exit={{ y: -24, opacity: 0, transition: { duration: 0.35 } }}
          >
            {/* The fox enters from below and turns to present the mark */}
            <motion.img
              src={FOX_PRESENTING.src}
              alt=""
              width={520}
              height={552}
              draggable={false}
              className="w-28 sm:w-40 md:w-48 h-auto shrink-0"
              style={{ filter: 'drop-shadow(0 18px 24px rgba(30,36,32,0.16))', transformOrigin: '50% 90%' }}
              initial={still ? false : { y: 70, opacity: 0, rotate: -8, scale: 0.9 }}
              animate={still ? {} : { y: [70, -6, 0], opacity: 1, rotate: [-8, 3, 0], scale: 1 }}
              transition={{
                default: { duration: 0.85 * k, ease: EASE, times: [0, 0.7, 1] },
                opacity: { duration: 0.3 * k, ease: 'easeOut' },
                scale: { duration: 0.85 * k, ease: EASE },
              }}
            />

            <div className="min-w-0">
              <div className="flex items-center gap-3 sm:gap-4">
                {/* The Auvryn mark: the A draws itself, the swoosh sweeps through, the spark lands */}
                <svg viewBox="0 0 100 100" className="w-11 h-11 sm:w-16 sm:h-16 shrink-0" aria-hidden>
                  <motion.path
                    d="M50 12L15 78H28L50 34L72 78H85L50 12Z"
                    stroke={c.copper}
                    strokeWidth={2}
                    fill={c.copper}
                    initial={still ? false : { pathLength: 0, fillOpacity: 0 }}
                    animate={{ pathLength: 1, fillOpacity: 1 }}
                    transition={{ pathLength: { duration: 0.6 * k, delay: 0.45 * k, ease: 'easeInOut' }, fillOpacity: { duration: 0.3 * k, delay: 0.9 * k } }}
                  />
                  <motion.path
                    d="M15 78C30 74 48 55 80 50C55 51 35 62 20 74"
                    fill={c.copper}
                    style={{ transformOrigin: '15px 78px' }}
                    initial={still ? false : { scaleX: 0, opacity: 0 }}
                    animate={{ scaleX: 1, opacity: 1 }}
                    transition={{ duration: 0.4 * k, delay: 1.0 * k, ease: EASE }}
                  />
                  <motion.path
                    d="M50 58Q50 64 44 64Q50 64 50 70Q50 64 56 64Q50 64 50 58Z"
                    fill={c.copper}
                    style={{ transformOrigin: '50px 64px' }}
                    initial={still ? false : { scale: 0, rotate: -90 }}
                    animate={{ scale: [0, 1.5, 1], rotate: 0 }}
                    transition={{ duration: 0.45 * k, delay: 1.25 * k }}
                  />
                </svg>

                {/* The name, letter by letter */}
                <div className="flex text-[2.4rem] sm:text-6xl md:text-7xl font-semibold tracking-[0.08em] leading-none" style={{ color: c.ink }}>
                  {name.map((ch, i) => (
                    <span key={i} className="inline-block overflow-hidden pb-1">
                      <motion.span
                        className="inline-block"
                        initial={still ? false : { y: '105%' }}
                        animate={{ y: '0%' }}
                        transition={{ duration: 0.5 * k, delay: (0.75 + i * 0.05) * k, ease: EASE }}
                      >
                        {ch}
                      </motion.span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Unite. Evolve. Rise. — one word at a time, each rising a little higher */}
              <p className="mt-3 sm:mt-4 flex gap-2.5 sm:gap-3 text-sm sm:text-lg font-medium tracking-[0.16em] uppercase" style={{ color: c.muted }}>
                {words.map((w, i) => (
                  <motion.span
                    key={w}
                    initial={still ? false : { opacity: 0, y: 10 + i * 4 }}
                    animate={{ opacity: 1, y: -i * 1.5 }}
                    transition={{ duration: 0.45 * k, delay: (1.3 + i * 0.16) * k, ease: EASE }}
                    style={i === words.length - 1 ? { color: c.copper } : undefined}
                  >
                    {w}
                  </motion.span>
                ))}
              </p>

              {/* A copper rule sweeps under the tagline as the intro resolves */}
              <motion.span
                className="mt-3 block h-[2px] rounded-full origin-left"
                style={{ background: c.copper }}
                initial={still ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.7 * k, delay: 1.6 * k, ease: EASE }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
