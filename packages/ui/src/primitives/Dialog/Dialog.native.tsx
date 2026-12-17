import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { InsideRow } from '../../internal/InsideRow';
import { useReducedMotion } from '../../internal/useReducedMotion.native';
import { mediumWidth } from '../../theme/layout';
import { useTheme } from '../../theme/ThemeProvider.native';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';
import { Text } from '../Text';
import type { DialogProps } from './Dialog.types';

export function Dialog({
  open,
  onClose,
  closeLabel,
  title,
  icon,
  children,
  actions,
  testID,
}: DialogProps) {
  const { theme } = useTheme();
  const { color, radius, space } = theme;
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const centred = width >= mediumWidth;

  return (
    <Modal
      visible={open}
      onRequestClose={onClose}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={reduced ? 'none' : centred ? 'fade' : 'slide'}
      supportedOrientations={['portrait', 'landscape']}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.screen, centred && styles.centred, { backgroundColor: color.bgOverlay }]}
      >
        {/* Screen readers use the close button instead. */}
        <Pressable
          testID={testID && `${testID}-outside`}
          onPress={onClose}
          accessible={false}
          importantForAccessibility="no"
          style={StyleSheet.absoluteFill}
        />
        <View
          testID={testID}
          accessibilityViewIsModal
          style={{
            width: '100%',
            maxWidth: centred ? 462 : undefined,
            maxHeight: height * 0.85,
            backgroundColor: color.bgSurfaceRaised,
            borderTopStartRadius: radius.lg,
            borderTopEndRadius: radius.lg,
            borderBottomStartRadius: centred ? radius.lg : 0,
            borderBottomEndRadius: centred ? radius.lg : 0,
          }}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              gap: space[16],
              padding: space[24],
              // A sheet ends at the edge of the screen, where the home bar is.
              paddingBottom: centred ? space[24] : space[40],
            }}
          >
            <View style={[styles.header, { gap: space[12] }]}>
              {icon && <Icon name={icon} size="lg" tone="brand" />}
              <View style={styles.title}>
                <Text variant="titleMd" heading={2}>
                  {title}
                </Text>
              </View>
              <IconButton icon="close" accessibilityLabel={closeLabel} onPress={onClose} />
            </View>
            <InsideRow value={false}>{children}</InsideRow>
            {actions && <View style={[centred && styles.row, { gap: space[12] }]}>{actions}</View>}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'flex-end' },
  centred: { justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
});
