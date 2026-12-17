import { createContext } from 'react';

/**
 * Native only: whether the parent lays its content out in a row. There a Stack may shrink, so that
 * long text wraps. Every component that places children in a View of its own has to set it.
 */
export const InsideRow = createContext(false);
