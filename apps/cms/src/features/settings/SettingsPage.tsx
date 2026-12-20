import { CMS_CONNECTED_SERVICES, cmsServiceLinkSchema, type CmsSettings } from '@mini/contracts';
import { ApiError } from '@mini/core/auth';
import { Badge, Card, ErrorState, Skeleton, Stack, Text } from '@sarwa/ui';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import type { CmsApi } from '@/api/client';

export function SettingsPage({
  api,
  onSignOut,
}: {
  api: Pick<CmsApi, 'settings'>;
  onSignOut: () => void;
}) {
  const settings = useQuery({ queryKey: ['cms-settings'], queryFn: api.settings });
  if (settings.isPending) return <SettingsLoading />;
  if (settings.error) {
    const denied = settings.error instanceof ApiError && settings.error.status === 403;
    return (
      <div className="cms-page-frame">
        <ErrorState
          layout="page"
          title={denied ? "You don't have access" : 'Could not load settings'}
          body={denied ? 'Your account is not on the CMS admin allowlist.' : settings.error.message}
          action={{ label: 'Retry', onPress: () => void settings.refetch() }}
          secondaryAction={denied ? { label: 'Sign out', onPress: onSignOut } : undefined}
        />
      </div>
    );
  }

  return (
    <div className="cms-page-frame cms-settings">
      <div className="cms-heading cms-readonly-heading">
        <Stack gap={8}>
          <Text variant="titleLg" heading={2}>
            Settings
          </Text>
          <Text tone="secondary">Manage access, approved destinations and preview links.</Text>
        </Stack>
        <span className="cms-readonly-badge">
          <Badge label="Read only" tone="neutral" />
        </span>
      </div>
      <div className="cms-settings-grid">
        <SettingsPanel
          id="settings-admins"
          title="Admin allowlist"
          subtitle="Read only · Environment configuration"
        >
          <SettingsValues values={settings.data.adminEmails} empty="No admin emails configured" />
        </SettingsPanel>
        <SettingsPanel
          id="settings-domains"
          title="Allowed domains"
          subtitle="External URL actions"
        >
          <SettingsValues
            values={settings.data.allowedExternalDomains}
            empty="No external domains configured"
          />
        </SettingsPanel>
        <SettingsPanel
          id="settings-services"
          title="Connected services"
          subtitle="Preview builds and feature flags"
        >
          <ConnectedServices services={settings.data.connectedServices} />
        </SettingsPanel>
      </div>
    </div>
  );
}

function SettingsPanel({
  id,
  title,
  subtitle,
  children,
}: {
  id: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="cms-settings-panel" aria-labelledby={id}>
      <Card padding={24}>
        <div className="cms-settings-panel__content">
          <Text id={id} variant="bodyLg" heading={3} weight="bold">
            {title}
          </Text>
          <Text variant="caption" tone="muted">
            {subtitle}
          </Text>
          <div className="cms-settings-panel__divider" aria-hidden="true" />
          {children}
        </div>
      </Card>
    </section>
  );
}

function SettingsValues({ values, empty }: { values: readonly string[]; empty: string }) {
  if (!values.length)
    return (
      <Text variant="caption" tone="muted">
        {empty}
      </Text>
    );
  return (
    <ul className="cms-settings-values">
      {[...new Set(values)].map((value) => (
        <li key={value}>
          <Text variant="label" tone="brand" weight="semibold" ltr>
            {value}
          </Text>
        </li>
      ))}
    </ul>
  );
}

function ConnectedServices({ services }: { services: CmsSettings['connectedServices'] }) {
  return (
    <ul className="cms-settings-values cms-settings-services">
      {CMS_CONNECTED_SERVICES.map((name) => {
        const service = services.find((item) => item.name === name);
        const link =
          service?.status === 'configured'
            ? cmsServiceLinkSchema.safeParse(service.href).data
            : undefined;
        return (
          <li key={name}>
            {link ? (
              <a
                className="cms-settings-service-link"
                href={link}
                target="_blank"
                rel="noreferrer noopener"
              >
                <Text variant="label" tone="brand" weight="semibold">
                  {name}
                </Text>
                <ArrowUpRight size={14} aria-hidden="true" />
                <span className="cms-sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              <div className="cms-settings-service-unavailable">
                <Text variant="label" tone="secondary" weight="semibold">
                  {name}
                </Text>
                <Text variant="caption" tone="muted">
                  Not configured
                </Text>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function SettingsLoading() {
  return (
    <div className="cms-page-frame">
      <Stack gap={16}>
        <Skeleton width="35%" height={32} />
        <Skeleton width="55%" height={20} />
      </Stack>
      <div className="cms-settings-grid" aria-label="Loading settings" aria-busy="true">
        {[1, 2, 3].map((item) => (
          <Skeleton key={item} height={258} />
        ))}
      </div>
    </div>
  );
}
