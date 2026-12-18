import { Avatar } from '../../primitives/Avatar';
import { Icon } from '../../primitives/Icon';
import { List, ListItem } from '../../primitives/List';

/** The fields of the signed-in person, as the API sends them. */
export interface AccountUser {
  name: string;
  email: string;
  pictureUrl: string | null;
}

interface AccountMenuBase {
  /** Translated: "Account". Names the group for screen readers. */
  accessibilityLabel: string;
  /** While signing in or out: the rows cannot be pressed. */
  busy?: boolean;
  testID?: string;
}

export interface SignedOutAccountMenuProps extends AccountMenuBase {
  user: null;
  /** Translated: "Guest account". */
  guestTitle: string;
  /** Translated: "Sign in to sync your watchlist". */
  guestHint: string;
  /** Opens the sign-in sheet. */
  onSignIn: () => void;
}

export interface SignedInAccountMenuProps extends AccountMenuBase {
  user: AccountUser;
  /** Translated: "Sign out". */
  signOutLabel: string;
  /** Asks first: the app shows the confirm sheet. */
  onSignOut: () => void;
}

export type AccountMenuProps = SignedOutAccountMenuProps | SignedInAccountMenuProps;

/** The account card at the top of Settings: a guest row that signs in, or the person and Sign out. */
export function AccountMenu(props: AccountMenuProps) {
  const { accessibilityLabel, busy = false, testID } = props;
  if (props.user === null) {
    return (
      <List accessibilityLabel={accessibilityLabel} testID={testID}>
        <ListItem
          size="lg"
          leading={<Avatar />}
          title={props.guestTitle}
          subtitle={props.guestHint}
          meta={<Icon name="forward" tone="muted" />}
          onPress={props.onSignIn}
          disabled={busy}
        />
      </List>
    );
  }
  const { user } = props;
  return (
    <List accessibilityLabel={accessibilityLabel} testID={testID}>
      <ListItem
        size="lg"
        leading={<Avatar name={user.name} imageUrl={user.pictureUrl} />}
        title={user.name}
        subtitle={user.email}
      />
      <ListItem
        leading={<Icon name="signOut" tone="danger" />}
        title={props.signOutLabel}
        onPress={props.onSignOut}
        disabled={busy}
      />
    </List>
  );
}
