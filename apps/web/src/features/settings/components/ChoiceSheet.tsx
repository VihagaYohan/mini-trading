import { Dialog, Icon, List, ListItem, Stack, Text, type IconName } from '@sarwa/ui';

import { useAppI18n } from '@/providers/i18n';

/** `Account sheets`: one setting's choices, with a check on the current one. */
export function ChoiceSheet<T extends string>({
  open,
  onClose,
  title,
  icon,
  hint,
  options,
  value,
  onChoose,
  testID,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  icon: IconName;
  hint?: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChoose: (value: T) => void;
  testID: string;
}) {
  const { t } = useAppI18n();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      closeLabel={t('common.close')}
      title={title}
      icon={icon}
      testID={`${testID}-sheet`}
    >
      <Stack gap={16}>
        {hint && <Text tone="secondary">{hint}</Text>}
        <List accessibilityLabel={title}>
          {options.map((option) => (
            <ListItem
              key={option.value}
              title={option.label}
              selected={option.value === value}
              meta={option.value === value ? <Icon name="success" tone="brand" /> : undefined}
              onPress={() => onChoose(option.value)}
              accessibilityLabel={option.label}
              testID={`${testID}-${option.value}`}
            />
          ))}
        </List>
      </Stack>
    </Dialog>
  );
}
