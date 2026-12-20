import { Icon, Stack, Text } from '@sarwa/ui';

/** A row's current value, with a chevron when the row opens a sheet. */
export function SettingValue({ text, chevron = false }: { text: string; chevron?: boolean }) {
  return (
    <Stack direction="row" align="center" gap={4}>
      <Text variant="label" tone="muted">
        {text}
      </Text>
      {chevron && <Icon name="forward" tone="muted" size="sm" />}
    </Stack>
  );
}
