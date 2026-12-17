import { z } from 'zod';
import { httpsUrlSchema, symbolSchema } from './primitives';
import { createRouteSchema } from './routes';

/** In item events: the symbol of the stock that was tapped. */
export const ITEM_SYMBOL = '$item.symbol';

const createActionSchema = <S extends z.ZodType<string>>(symbol: S) =>
  z.discriminatedUnion('type', [
    /** Opening another CMS page is `navigate` to the `page` route. */
    z.object({ type: z.literal('navigate'), route: createRouteSchema(symbol) }),
    z.object({ type: z.literal('openStock'), symbol }),
    z.object({ type: z.literal('toggleWatchlist'), symbol }),
    /** The API also checks the domain against the CMS allowlist on publish. */
    z.object({ type: z.literal('openUrl'), url: httpsUrlSchema }),
  ]);

export const actionSchema = createActionSchema(symbolSchema);
export type Action = z.infer<typeof actionSchema>;

/** For events that happen on one stock of a list, where the symbol can be bound to it. */
export const itemActionSchema = createActionSchema(z.union([z.literal(ITEM_SYMBOL), symbolSchema]));
export type ItemAction = z.infer<typeof itemActionSchema>;
