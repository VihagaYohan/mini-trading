import { createContext, useContext, type PropsWithChildren } from 'react';

export type SocketStatus = 'disconnected' | 'connecting' | 'connected';
const SocketContext = createContext<SocketStatus>('disconnected');

/** PR4 reserves the live-price boundary without opening a connection before the market shell exists. */
export function SocketProvider({ children }: PropsWithChildren) {
  return <SocketContext value="disconnected">{children}</SocketContext>;
}

export const useSocketStatus = () => useContext(SocketContext);
