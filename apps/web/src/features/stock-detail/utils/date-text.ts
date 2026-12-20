/** Chart dates in the reader's language, with Latin digits as everywhere else in the app. */
export function dateText(time: number, locale: string, withTime: boolean) {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE-u-nu-latn' : 'en-US', {
    month: 'short',
    day: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  }).format(time);
}
