import { expect, it, jest } from '@jest/globals';
import { DevSettings, I18nManager } from 'react-native';

import { syncLayoutDirection } from './direction';

jest.mock('expo-updates', () => ({ reloadAsync: jest.fn() }));

it('keeps the layout when it already matches the language', () => {
  const forceRTL = jest.spyOn(I18nManager, 'forceRTL');
  expect(syncLayoutDirection(I18nManager.isRTL ? 'ar' : 'en')).toBe(false);
  expect(forceRTL).not.toHaveBeenCalled();
});

it('mirrors the layout and reloads when the language needs the other direction', () => {
  const forceRTL = jest.spyOn(I18nManager, 'forceRTL').mockImplementation(() => {});
  const reload = jest.spyOn(DevSettings, 'reload').mockImplementation(() => {});
  const other = I18nManager.isRTL ? 'en' : 'ar';
  expect(syncLayoutDirection(other)).toBe(true);
  expect(forceRTL).toHaveBeenCalledWith(other === 'ar');
  expect(reload).toHaveBeenCalledTimes(1);
});
