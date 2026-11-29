/**
 * The approved Auvryn fox artwork. Every mascot placement reads its paths from here, so a pose is
 * swapped in one place. The files in public/ are the supplied artwork; the -520 / -880 / -head
 * versions are straight resizes and a crop of the same file (no recolouring or redrawing).
 * The presenting fox is served as WebP (quality 85, full-quality alpha) converted from those PNGs,
 * which stay in public/ unchanged: about 64 KB instead of 330 KB for the 520 px hero.
 *
 * presenting — standing, welcoming pose (green hoodie): homepage hero, dashboard welcome,
 *              sign-in / setup, brand intro, and the small head avatar used across the product.
 * thinking   — seated, thoughtful pose (green hoodie, paw at chin): welcome tour, help panel,
 *              contact / support, and guidance-style empty states.
 */

export interface FoxArt {
  src: string;
  srcSet?: string;
  /** Intrinsic size, so the browser reserves the right box and the fox never stretches. */
  width: number;
  height: number;
}

export const FOX_PRESENTING: FoxArt = {
  src: '/auvryn-fox-presenting-520.webp',
  srcSet: '/auvryn-fox-presenting-520.webp 520w, /auvryn-fox-presenting-880.webp 880w, /auvryn-fox-presenting.webp 1218w',
  width: 520,
  height: 552,
};

/** The presenting fox's head, for avatars and small marks. */
export const FOX_HEAD = '/auvryn-fox-presenting-head.webp';

export const FOX_THINKING: FoxArt = {
  src: '/auvryn-fox-thinking-520.png',
  srcSet: '/auvryn-fox-thinking-520.png 520w, /auvryn-fox-thinking-880.png 880w, /auvryn-fox-thinking.png 1230w',
  width: 520,
  height: 540,
};
