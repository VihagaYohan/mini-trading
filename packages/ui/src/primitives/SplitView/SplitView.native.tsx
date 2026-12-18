import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider.native';
import { EmptyState } from '../EmptyState';
import { SPLIT_LIST_WIDTH, type SplitViewProps } from './SplitView.types';

/** Two panes side by side. Each one scrolls by itself: the screens put a list or a ScrollView in. */
// The pane labels are for the web's regions: React Native has no landmarks, and a label on a
// container that is not one element is not read.
export function SplitView({ list, detail, empty, testID }: SplitViewProps) {
  const { theme } = useTheme();
  return (
    <View testID={testID} style={{ flex: 1, flexDirection: 'row' }}>
      <View
        style={{
          width: SPLIT_LIST_WIDTH,
          maxWidth: '45%',
          borderEndWidth: 1,
          borderEndColor: theme.color.borderSubtle,
        }}
      >
        {list}
      </View>
      <View style={{ flex: 1, minWidth: 0, backgroundColor: theme.color.bgSurface }}>
        {detail ?? (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <EmptyState icon="markets" layout="page" title={empty.title} body={empty.body} />
          </View>
        )}
      </View>
    </View>
  );
}
