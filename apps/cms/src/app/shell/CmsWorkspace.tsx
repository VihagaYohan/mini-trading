import {
  ChevronDown,
  CircleHelp,
  Files,
  History,
  Languages,
  Leaf,
  Menu,
  Settings2,
  Waypoints,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Badge, Button, Text } from '@sarwa/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PageEditorPage } from '@/features/page-editor';
import { PageListPage } from '@/features/page-list';
import { TranslationsPage } from '@/features/translations';
import { NavigationPage } from '@/features/navigation';
import { ActivityPage } from '@/features/activity';
import { SettingsPage } from '@/features/settings';
import { auth, useCms } from '../providers';

export function CmsWorkspace({
  user,
}: {
  user: { name: string; email: string; pictureUrl: string | null };
}) {
  const { api } = useCms();
  const [screen, setScreen] = useState<
    'pages' | 'translations' | 'navigation' | 'activity' | 'settings'
  >('pages');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [editorHeader, setEditorHeader] = useState<HTMLDivElement | null>(null);
  const leaveEditor = useRef<((proceed: () => void) => void) | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const navigationToggle = useRef<HTMLButtonElement>(null);
  const navigationClose = useRef<HTMLButtonElement>(null);
  const navigationDrawer = useRef<HTMLElement>(null);
  const signOut = () => {
    const proceed = () => void auth.signOut();
    if (leaveEditor.current) leaveEditor.current(proceed);
    else proceed();
  };

  const closeNavigation = useCallback(() => {
    setMobileNavOpen(false);
    if (mobileNavOpen) requestAnimationFrame(() => navigationToggle.current?.focus());
  }, [mobileNavOpen]);

  function navigate(next: typeof screen) {
    const proceed = () => {
      setScreen(next);
      setSelectedSlug(null);
      closeNavigation();
    };
    closeNavigation();
    if (leaveEditor.current) leaveEditor.current(proceed);
    else proceed();
  }

  useEffect(() => {
    if (!mobileNavOpen) return;
    navigationClose.current?.focus();
    const compactViewport = window.matchMedia('(max-width: 1100px)');
    const onViewportChange = (event: MediaQueryListEvent) => {
      if (!event.matches) setMobileNavOpen(false);
    };
    const onDrawerKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeNavigation();
        return;
      }
      if (event.key !== 'Tab') return;
      const controls =
        navigationDrawer.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    compactViewport.addEventListener('change', onViewportChange);
    window.addEventListener('keydown', onDrawerKey);
    return () => {
      compactViewport.removeEventListener('change', onViewportChange);
      window.removeEventListener('keydown', onDrawerKey);
    };
  }, [mobileNavOpen, closeNavigation]);

  useEffect(() => {
    if (!selectedSlug || !editorHeader) return;
    const frame = requestAnimationFrame(() => {
      editorHeader.querySelector<HTMLButtonElement>('.cms-editor-back')?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [editorHeader, selectedSlug]);

  return (
    <>
      <div className={selectedSlug ? 'cms-shell cms-shell--editor' : 'cms-shell'}>
        {mobileNavOpen && (
          <button
            type="button"
            className="cms-drawer-backdrop"
            aria-hidden="true"
            tabIndex={-1}
            onClick={closeNavigation}
          />
        )}
        <aside
          id="cms-navigation"
          ref={navigationDrawer}
          role={mobileNavOpen ? 'dialog' : undefined}
          aria-modal={mobileNavOpen || undefined}
          aria-label={mobileNavOpen ? 'Content Studio navigation' : undefined}
          className={`${mobileNavOpen ? 'cms-sidebar cms-sidebar--open' : 'cms-sidebar'}${selectedSlug ? ' cms-sidebar--editor' : ''}`}
        >
          <div className="cms-sidebar__brand">
            <div className="cms-brand-mark cms-brand-mark--small">
              <Leaf size={28} aria-hidden="true" />
            </div>
            <Text variant="titleMd" weight="semibold" tone="onBrand">
              Mini Trade
            </Text>
            <button
              type="button"
              ref={navigationClose}
              className="cms-drawer-close"
              aria-label="Close navigation drawer"
              onClick={closeNavigation}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="cms-sidebar__eyebrow">
            <Text variant="caption" weight="bold" tone="onBrand">
              CONTENT STUDIO
            </Text>
          </div>
          <nav aria-label="CMS sections" className="cms-nav">
            <NavButton
              active={screen === 'pages'}
              icon={Files}
              label="Pages"
              onPress={() => {
                navigate('pages');
              }}
            />
            <NavButton
              active={screen === 'translations'}
              icon={Languages}
              label="Translations"
              onPress={() => {
                navigate('translations');
              }}
            />
            <NavButton
              active={screen === 'navigation'}
              icon={Waypoints}
              label="Navigation"
              onPress={() => {
                navigate('navigation');
              }}
            />
            <NavButton
              active={screen === 'activity'}
              icon={History}
              label="Activity"
              onPress={() => {
                navigate('activity');
              }}
            />
            <NavButton
              active={screen === 'settings'}
              icon={Settings2}
              label="Settings"
              onPress={() => {
                navigate('settings');
              }}
            />
          </nav>
          <div className="cms-sidebar__footer">
            <div className="cms-sidebar__help">
              <CircleHelp size={20} aria-hidden="true" />
              <span>Help centre</span>
            </div>
          </div>
        </aside>
        <div className="cms-main" inert={mobileNavOpen}>
          <header className="cms-topbar">
            <button
              type="button"
              ref={navigationToggle}
              className="cms-drawer-toggle"
              aria-label="Open navigation"
              aria-expanded={mobileNavOpen}
              aria-controls="cms-navigation"
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              <Menu size={22} aria-hidden="true" />
            </button>
            {selectedSlug ? (
              <div className="cms-editor-topbar" ref={setEditorHeader} />
            ) : (
              <Text variant="titleMd" heading={1}>
                Content Studio
              </Text>
            )}
            <span className="cms-topbar__spacer" />
            <span className="cms-preview-badge">
              <Badge label="Preview" tone="info" />
            </span>
            <details className="cms-user-menu">
              <summary aria-label={`Account menu for ${user.name}`}>
                <span className="cms-avatar" aria-hidden="true">
                  {user.name
                    .split(/\s+/)
                    .filter(Boolean)
                    .map((part) => part[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <div className="cms-user-menu__popover">
                <Text weight="semibold">{user.name}</Text>
                <Text variant="caption" tone="muted">
                  {user.email}
                </Text>
                <Button label="Sign out" variant="ghost" icon="signOut" onPress={signOut} />
              </div>
            </details>
          </header>
          <main className="cms-content">
            {screen === 'pages' &&
              (selectedSlug ? (
                <PageEditorPage
                  key={selectedSlug}
                  slug={selectedSlug}
                  api={api}
                  header={editorHeader}
                  leaveGuard={leaveEditor}
                  onBack={() => navigate('pages')}
                />
              ) : (
                <PageListPage api={api} onOpen={setSelectedSlug} onSignOut={signOut} />
              ))}
            {screen === 'translations' && (
              <TranslationsPage
                api={api}
                onOpenPage={(slug) => {
                  setScreen('pages');
                  setSelectedSlug(slug);
                  closeNavigation();
                }}
                onOpenActivity={() => navigate('activity')}
                onOpenPages={() => navigate('pages')}
              />
            )}
            {screen === 'navigation' && <NavigationPage api={api} />}
            {screen === 'activity' && <ActivityPage api={api} />}
            {screen === 'settings' && <SettingsPage api={api} onSignOut={signOut} />}
          </main>
        </div>
      </div>
    </>
  );
}
export function NavButton({
  active,
  icon: Glyph,
  label,
  onPress,
}: {
  active: boolean;
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      className={active ? 'cms-nav__item cms-nav__item--active' : 'cms-nav__item'}
      aria-current={active ? 'page' : undefined}
      aria-label={label}
      onClick={onPress}
    >
      <Glyph size={20} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
