import { clsx, type ClassValue } from 'clsx';

/** shadcn's class composition boundary, backed by the package's prefixed token utilities. */
export function cn(...inputs: ClassValue[]) {
  // The token stylesheet uses semantic utility names (for example `ui:text-body-md`) that
  // tailwind-merge cannot distinguish from native Tailwind utilities. Keep all explicit token
  // classes and let the variant definitions control conflicts at their source.
  return clsx(inputs);
}

export { cva, type VariantProps } from 'class-variance-authority';
