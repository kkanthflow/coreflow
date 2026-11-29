import fs from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';

/**
 * Guards the invariants of the Auvryn design system and app shell.
 * These check behaviour-bearing structure (tokens, shell wiring, honest data),
 * not incidental class strings, so routine styling changes don't break them.
 */
const webSrc = path.join(process.cwd(), 'web', 'src');
const read = (...p: string[]) => fs.readFileSync(path.join(webSrc, ...p), 'utf-8').replace(/\r\n/g, '\n');
const tailwind = fs.readFileSync(path.join(process.cwd(), 'web', 'tailwind.config.js'), 'utf-8');

describe('Design tokens', () => {
  const css = read('index.css');

  it('defines every colour token as an RGB triplet for both themes', () => {
    for (const t of ['bg', 'surface', 'surface-2', 'line', 'ink', 'muted', 'accent', 'success', 'warning', 'danger']) {
      const matches = css.match(new RegExp(`--c-${t}:\\s*\\d+ \\d+ \\d+;`, 'g')) || [];
      expect(matches.length, `--c-${t} in light and dark`).toBeGreaterThanOrEqual(2);
    }
  });

  it('maps Tailwind colours to tokens with alpha support', () => {
    expect(tailwind).toContain("rgb(var(--c-${name}) / <alpha-value>)");
    expect(tailwind).toMatch(/accent:\s*\{\s*DEFAULT: token\('accent'\)/);
  });

  it('keeps hex-style aliases used by inline styles', () => {
    for (const v of ['--accent:', '--line:', '--text-main:', '--bg-app:', '--surface-2:']) {
      expect(css).toContain(v);
    }
  });

  it('respects reduced motion and has a visible focus style', () => {
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline: 2px solid/);
  });
});

describe('App shell', () => {
  const shell = read('components', 'AppShell.tsx');
  const sidebar = read('components', 'Sidebar.tsx');
  const topbar = read('components', 'Topbar.tsx');
  const palette = read('components', 'CommandPalette.tsx');

  it('does not re-render on pointer movement', () => {
    expect(shell).not.toContain('onPointerMove');
    expect(shell).not.toContain('setMousePos');
  });

  it('has a skip link and a focusable main landmark', () => {
    expect(shell).toContain('href="#main"');
    expect(shell).toContain('id="main"');
  });

  it('supports a mobile navigation drawer', () => {
    expect(sidebar).toContain('mobileOpen');
    expect(topbar).toContain('aria-controls="app-sidebar"');
  });

  it('renders Settings with the same nav item renderer as every other item', () => {
    expect(sidebar).toContain('renderItem(settingsItem)');
    expect(sidebar).toContain("aria-current={isActive ? 'page' : undefined}");
  });

  it('shows no keyboard-shortcut badges that are not wired up', () => {
    expect(sidebar).not.toContain('shortcut:');
    expect(palette).not.toContain('shortcut:');
  });

  it('lets only the shell own the Cmd/Ctrl+K toggle', () => {
    expect(shell).toMatch(/e\.key\.toLowerCase\(\) === 'k'/);
    expect(palette).not.toMatch(/addEventListener\('keydown'/);
  });
});

describe('Honest data', () => {
  it('does not fabricate dashboard figures', () => {
    const dash = read('pages', 'Dashboard.tsx');
    expect(dash).not.toContain('Math.random');
    expect(dash).not.toContain('sampleActivities');
  });

  it('does not show hard-coded health or velocity percentages', () => {
    for (const f of [['pages', 'Projects.tsx'], ['pages', 'Tasks.tsx'], ['pages', 'Analytics.tsx'], ['pages', 'Invoices.tsx'], ['pages', 'Payments.tsx']]) {
      const src = read(...f);
      expect(src, f.join('/')).not.toMatch(/value: '\d+(\.\d+)?%'/);
      expect(src, f.join('/')).not.toMatch(/'100% (Synced|Immutable Ledger)'/);
    }
  });
});
