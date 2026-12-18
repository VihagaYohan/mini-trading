import { useAnnounce } from '../../internal/useAnnounce';
import { Banner } from '../../primitives/Banner';
import { Stack } from '../../primitives/Stack';

export interface ConnectionStatusProps {
  /** `connected` shows nothing. `stale`: connected, but the prices are old. */
  status: 'connected' | 'reconnecting' | 'offline' | 'stale';
  /** Translated: "Prices may be delayed · Updated 14:32". */
  message: string;
  /** Translated. For a button to try again. */
  retry?: { label: string; onPress: () => void };
  testID?: string;
}

const ICON = { reconnecting: 'refresh', offline: 'wifiOff', stale: 'clock' } as const;

/** Keep it on the page all the time: screen readers only notice changes in what is there. */
export function ConnectionStatus({ status, message, retry, testID }: ConnectionStatusProps) {
  const connected = status === 'connected';
  useAnnounce(connected ? undefined : message);
  return (
    <Stack role="status" testID={testID}>
      {!connected && (
        <Banner tone="warning" icon={ICON[status]} message={message} action={retry} quiet />
      )}
    </Stack>
  );
}
