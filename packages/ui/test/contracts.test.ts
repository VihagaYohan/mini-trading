import type {
  Candle,
  Locale,
  Range,
  RichTextBlock,
  Stock,
  StockListItem,
  User,
} from '@mini/contracts';
import { expectTypeOf, it } from 'vitest';
import type {
  AccountUser,
  ChartPoint,
  ChartRange,
  LanguageSwitcherProps,
  RichTextProps,
  StockHeaderProps,
  StockRowProps,
} from '../src';

// The widgets write their props themselves, because the published package cannot need the private
// contracts. `pnpm typecheck` fails here when the two drift apart.
it('takes what the API sends', () => {
  type StockFields = Pick<Stock, 'symbol' | 'name' | 'logoUrl'>;
  expectTypeOf<StockFields>().toExtend<Pick<StockRowProps, keyof StockFields>>();
  expectTypeOf<Stock>().toExtend<Pick<StockHeaderProps, keyof Stock>>();
  expectTypeOf<StockListItem['sparkline']>().toExtend<StockRowProps['sparkline']>();
  expectTypeOf<Candle['time']>().toEqualTypeOf<ChartPoint['time']>();
  expectTypeOf<Candle['close']>().toEqualTypeOf<ChartPoint['price']>();
  expectTypeOf<Range>().toEqualTypeOf<ChartRange>();
  expectTypeOf<Locale>().toEqualTypeOf<LanguageSwitcherProps['value']>();
  expectTypeOf<User>().toExtend<AccountUser>();
  expectTypeOf<RichTextBlock[]>().toExtend<RichTextProps['blocks']>();
});
