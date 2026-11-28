import { type CSSProperties } from 'react';
import { type Initiative } from '@/domain/initiative';

/** Gives a subtree the initiative's colour through the --c custom property. */
export const colorStyle = (initiative: Pick<Initiative, 'color'>): CSSProperties =>
  ({ '--c': `var(--p${initiative.color})` }) as CSSProperties;
