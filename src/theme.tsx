import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Tone } from './data';

export interface Palette {
  ink: string;
  muted: string;
  worse: string;
  better: string;
  band: string;
  rule: string;
  gridLine: string;
  /** Feed card colors when selected (inverted). */
  selLine: string;
  selAccent: string;
  selBand: string;
}

// Keep in sync with the CSS tokens in styles.css.
export const LIGHT: Palette = {
  ink: '#1B2A41', muted: '#56637A', worse: '#B4470F', better: '#1F5FBF',
  band: '#E3E9F0', rule: '#C5CCD6', gridLine: '#EBEEF2',
  selLine: '#C9D2DE', selAccent: '#FFB98A', selBand: 'rgba(255,255,255,0.14)',
};

export const DARK: Palette = {
  ink: '#E6EBF2', muted: '#A3AFC0', worse: '#F0905A', better: '#8DB0F0',
  band: '#26344A', rule: '#3A475A', gridLine: '#243041',
  selLine: '#3B4A60', selAccent: '#B4470F', selBand: 'rgba(17,25,35,0.10)',
};

export const toneColor = (c: Palette, t: Tone) => (t === 'worse' ? c.worse : t === 'better' ? c.better : c.muted);

function prefersDark(): boolean {
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'dark') return true;
  if (attr === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

interface ThemeValue {
  dark: boolean;
  c: Palette;
}

const ThemeContext = createContext<ThemeValue>({ dark: false, c: LIGHT });

/** Follows the OS setting, or data-theme="light|dark" on <html> when a host sets it. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(prefersDark);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setDark(prefersDark());
    mq.addEventListener('change', update);
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      mq.removeEventListener('change', update);
      mo.disconnect();
    };
  }, []);

  useEffect(() => {
    // Syncfusion's Tailwind 3 theme switches its own variables on this class.
    document.body.classList.toggle('e-dark-mode', dark);
  }, [dark]);

  return <ThemeContext.Provider value={{ dark, c: dark ? DARK : LIGHT }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
