import { useAnnounce } from '../../internal/useAnnounce';
import { Button } from '../Button';
import { Card } from '../Card';
import { Icon, type IconName } from '../Icon';
import { Stack } from '../Stack';
import { Text } from '../Text';

interface StateAction {
  label: string;
  onPress: () => void;
  /** Web: makes it a link. */
  href?: string;
  loading?: boolean;
}

export interface EmptyStateProps {
  icon: IconName;
  /** Translated, like all texts here. */
  title: string;
  body?: string;
  action?: StateAction;
  secondaryAction?: StateAction;
  /** Default: `card`, in place of one section. `page` is centred and has no frame. */
  layout?: 'card' | 'page';
  /** Level of the title. Default: 2. */
  heading?: 1 | 2 | 3 | 4;
  testID?: string;
}

export interface ErrorStateProps extends Omit<EmptyStateProps, 'icon'> {
  /** Default: `error`. */
  icon?: IconName;
  /**
   * Default: true, read aloud when it appears. False when something else already says it, such as
   * the offline banner above a page whose sections all failed for the same reason.
   */
  announce?: boolean;
}

function Message({
  icon,
  title,
  body,
  action,
  secondaryAction,
  layout = 'card',
  heading = 2,
  testID,
  failed,
  announce = true,
}: EmptyStateProps & { failed?: boolean; announce?: boolean }) {
  const alert = failed && announce;
  useAnnounce(alert ? [title, body].filter(Boolean).join('. ') : undefined);
  const page = layout === 'page';
  const align = page ? 'center' : 'start';
  const content = (
    <Stack
      gap={page ? 20 : 12}
      padding={page ? 24 : 0}
      align={align}
      testID={page ? testID : undefined}
    >
      <Icon name={icon} size="lg" tone={failed ? 'danger' : 'brand'} />
      <Stack gap={8} role={alert ? 'alert' : undefined}>
        <Text variant="titleMd" heading={heading} align={align}>
          {title}
        </Text>
        {body && (
          <Text variant="label" tone="secondary" align={align}>
            {body}
          </Text>
        )}
      </Stack>
      {(action || secondaryAction) && (
        <Stack direction="row" gap={12} wrap justify={align}>
          {action && <Button {...action} />}
          {secondaryAction && <Button variant="ghost" {...secondaryAction} />}
        </Stack>
      )}
    </Stack>
  );
  return page ? content : <Card testID={testID}>{content}</Card>;
}

/** There is nothing to show yet: an empty watchlist, a search without results. */
export const EmptyState = (props: EmptyStateProps) => <Message {...props} />;

/** Something could not be loaded. Read aloud when it appears. */
export const ErrorState = ({ icon = 'error', ...props }: ErrorStateProps) => (
  <Message {...props} icon={icon} failed />
);
