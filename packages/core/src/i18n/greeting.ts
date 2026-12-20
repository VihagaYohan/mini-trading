/** The Home greeting for the hour of the day (0–23), in the person's own time zone. */
export function greetingKeyFor(hour: number) {
  if (hour < 12) return 'home.greeting.morning' as const;
  if (hour < 18) return 'home.greeting.afternoon' as const;
  return 'home.greeting.evening' as const;
}
