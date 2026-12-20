import type { PageContent } from '@mini/contracts';
import { Button, Input, Stack, Text } from '@sarwa/ui';
import { useEffect, useRef, useState } from 'react';
import { slugInputSchema } from '@/api/client';

export function CreatePageDialog({
  open,
  loading,
  error,
  onClose,
  onCreate,
}: {
  open: boolean;
  loading: boolean;
  error: Error | null;
  onClose: () => void;
  onCreate: (content: PageContent) => void;
}) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugError, setSlugError] = useState<string | undefined>();
  const dialog = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const closeDialog = useRef(onClose);
  closeDialog.current = onClose;

  useEffect(() => {
    if (!open) return;
    previousFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const element = dialog.current;
    const first = element?.querySelector<HTMLElement>('input, select, textarea, button');
    first?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDialog.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const controls = element?.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      );
      if (!controls?.length) return;
      const firstControl = controls[0];
      const lastControl = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === firstControl) {
        event.preventDefault();
        lastControl?.focus();
      } else if (!event.shiftKey && document.activeElement === lastControl) {
        event.preventDefault();
        firstControl?.focus();
      }
    };
    element?.addEventListener('keydown', onKeyDown);
    return () => {
      element?.removeEventListener('keydown', onKeyDown);
      previousFocus.current?.focus();
    };
  }, [open]);

  if (!open) return null;
  const submit = () => {
    const result = slugInputSchema.safeParse(slug);
    if (!result.success) {
      setSlugError(result.error.issues[0]?.message);
      return;
    }
    if (!name.trim()) return;
    onCreate({
      schemaVersion: 1,
      slug: result.data,
      kind: 'custom',
      title: { en: name.trim(), ar: name.trim() },
      sections: [],
    });
  };
  return (
    <div className="cms-modal-backdrop" role="presentation">
      <div
        ref={dialog}
        className="cms-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-page-title"
      >
        <Stack gap={20}>
          <Text variant="titleMd" heading={2} id="create-page-title">
            Create page
          </Text>
          <Text tone="secondary">
            A page starts as a validated draft. Add sections in the editor, then publish it to both
            clients.
          </Text>
          <Input
            label="Page name"
            value={name}
            onChange={setName}
            placeholder="e.g. Investing 101"
            required
          />
          <Input
            label="Slug"
            value={slug}
            onChange={(value) => {
              setSlug(value);
              setSlugError(undefined);
            }}
            placeholder="investing-101"
            error={slugError}
            ltr
            required
          />
          <div className="cms-modal__actions">
            <Button label="Cancel" variant="ghost" onPress={onClose} />
            <Button
              label="Create draft"
              onPress={submit}
              loading={loading}
              disabled={!name.trim() || !slug.trim()}
            />
          </div>
          {error && (
            <div role="alert">
              <Text tone="danger">{error.message}</Text>
            </div>
          )}
        </Stack>
      </div>
    </div>
  );
}
