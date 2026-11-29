import { useEffect, useState } from 'react';

/**
 * The palette's chart colours as concrete rgb() strings. SVG chart libraries write colours into
 * presentation attributes, where CSS variables don't resolve, so read them and follow theme changes.
 */
const read = () => {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string) => `rgb(${cs.getPropertyValue(`--c-${n}`).trim().split(/\s+/).join(',')})`;
  return {
    series: [1, 2, 3, 4, 5, 6].map((i) => v(`chart-${i}`)),
    success: v('success'),
    danger: v('danger'),
    warning: v('warning'),
    info: v('info'),
    accent: v('accent'),
    grid: v('line'),
    axis: v('faint'),
  };
};

export function useChartColors() {
  const [c, setC] = useState(read);
  useEffect(() => {
    const mo = new MutationObserver(() => setC(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-zone'] });
    return () => mo.disconnect();
  }, []);
  return c;
}
