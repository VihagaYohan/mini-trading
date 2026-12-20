import type { SocketStatus } from '@/providers/socket';

/** What the list says about live prices: a cached list stays usable while the socket is down. */
export function connectionStatus(socket: SocketStatus, hasData: boolean) {
  if (socket === 'connected') return 'connected' as const;
  return hasData ? ('offline' as const) : ('reconnecting' as const);
}
