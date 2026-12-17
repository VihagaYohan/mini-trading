import type { Quote, Tick } from '@mini/contracts';
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type QuotesState = Partial<Record<string, Quote>>;
const initialState: QuotesState = {};
const slice = createSlice({
  name: 'quotes',
  initialState,
  reducers: {
    snapshot(state, { payload }: PayloadAction<Quote[]>) {
      for (const quote of payload) {
        const current = state[quote.symbol];
        if (!current || current.time <= quote.time) state[quote.symbol] = quote;
      }
    },
    ticks(state, { payload }: PayloadAction<Tick[]>) {
      for (const tick of payload) {
        const quote = state[tick.symbol];
        if (!quote || tick.time < quote.time) continue;
        Object.assign(quote, tick);
        quote.high = Math.max(quote.high, tick.price);
        quote.low = Math.min(quote.low, tick.price);
      }
    },
  },
});
export const quotesReducer = slice.reducer;
export const quoteActions = slice.actions;
export function selectQuote(state: { quotes: QuotesState }, symbol: string) {
  return Object.hasOwn(state.quotes, symbol) ? state.quotes[symbol] : undefined;
}
