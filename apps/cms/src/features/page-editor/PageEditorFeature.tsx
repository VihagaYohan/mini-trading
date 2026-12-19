import {
  pageContentSchema,
  pageReleaseIssues,
  type CmsPage,
  type PageContent,
  type PageVersion,
  type Section,
  type WidgetName,
} from '@mini/contracts';
import { ApiError } from '@mini/core/auth';
import { Badge, Button, Input, Text } from '@sarwa/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CloudCheck, Ellipsis, EyeOff, GripVertical, Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CmsApi } from '@/api/client';
import { isPagePublished } from '@/pages';
import {
  DialogActions,
  EditorIconButton,
  EditorLoading,
  StudioDialog,
  WidgetLibrary,
} from './components/EditorPrimitives';
import { useEditorLeaveGuard, type EditorLeaveGuard } from './hooks/useEditorLeaveGuard';
import { InspectorPanel } from './inspector/InspectorPanel';
import { PreviewPanel } from './preview/PreviewPanel';
import { defaultSection, sectionChanges, widgetIcon, widgetLabel } from './model';

function revisionOf(page: CmsPage) {
  const { draftVersion, publishedVersion } = page.summary;
  return draftVersion === undefined ? undefined : { draftVersion, publishedVersion };
}
type EditorProps = {
  slug: string;
  api: CmsApi;
  header: HTMLDivElement | null;
  leaveGuard: EditorLeaveGuard;
  onBack: () => void;
};

export function PageEditorFeature(props: EditorProps) {
  const page = useQuery({
    queryKey: ['cms-page', props.slug],
    queryFn: () => props.api.getPage(props.slug),
    refetchOnWindowFocus: false,
  });
  if (!page.data || (page.isFetching && !page.isFetchedAfterMount))
    return (
      <>
        {props.header &&
          createPortal(
            <button type="button" className="cms-editor-back" onClick={props.onBack}>
              <ArrowLeft size={18} /> Pages
            </button>,
            props.header,
          )}
        {page.isError ? (
          <div className="cms-editor-error" role="alert">
            <Text variant="titleMd" heading={2}>
              Could not load page
            </Text>
            <Text tone="danger">{page.error.message}</Text>
            <Button label="Retry" onPress={() => void page.refetch()} />
          </div>
        ) : (
          <EditorLoading />
        )}
      </>
    );
  return <Editor {...props} initial={page.data} />;
}

type Modal =
  'library' | 'publish' | 'history' | 'rollback' | 'leave' | 'conflict' | 'success' | null;
type ConflictOperation = 'save' | 'publish' | 'rollback';

function Editor({
  initial,
  slug,
  api,
  header,
  leaveGuard,
  onBack,
}: EditorProps & { initial: CmsPage }) {
  const queryClient = useQueryClient();
  const [server, setServer] = useState(initial);
  const [draft, setDraft] = useState(initial.draft);
  const [selectedId, setSelectedId] = useState(initial.draft.sections[0]?.id ?? null);
  const [modal, setModal] = useState<Modal>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [problem, setProblem] = useState('');
  const [conflict, setConflict] = useState(false);
  const [conflictOperation, setConflictOperation] = useState<ConflictOperation>('save');
  const [note, setNote] = useState('');
  const [historyVersion, setHistoryVersion] = useState<PageVersion | null>(null);
  const [success, setSuccess] = useState('');
  const pendingLeave = useRef<(() => void) | null>(null);
  const latest = useRef(draft);
  const baseline = useRef(server);
  const pages = useQuery({ queryKey: ['cms-pages'], queryFn: api.listPages });
  const settings = useQuery({ queryKey: ['cms-settings'], queryFn: api.settings });
  const valid = pageContentSchema.safeParse(draft);
  const releaseIssues =
    valid.success && settings.data && pages.data
      ? pageReleaseIssues(
          valid.data,
          settings.data.allowedExternalDomains,
          pages.data
            .filter((page) => page.kind === 'custom' && page.publishedVersion !== null)
            .map((page) => page.slug),
        )
      : [];
  const canPublish = valid.success && releaseIssues.length === 0;
  const dirty = JSON.stringify(draft) !== JSON.stringify(server.draft);
  const selected = draft.sections.find((section) => section.id === selectedId) ?? null;
  const selectedIndex = draft.sections.findIndex((section) => section.id === selectedId);

  const accept = useCallback(
    (page: CmsPage, submitted?: PageContent) => {
      baseline.current = page;
      setServer(page);
      if (!submitted || JSON.stringify(latest.current) === JSON.stringify(submitted)) {
        latest.current = page.draft;
        setDraft(page.draft);
        setSelectedId((id) =>
          page.draft.sections.some((section) => section.id === id)
            ? id
            : (page.draft.sections[0]?.id ?? null),
        );
      }
      queryClient.setQueryData(['cms-page', slug], page);
      void queryClient.invalidateQueries({ queryKey: ['cms-pages'] });
      void queryClient.invalidateQueries({ queryKey: ['cms-versions', slug] });
      void queryClient.invalidateQueries({ queryKey: ['cms-navigation'] });
      void queryClient.invalidateQueries({ queryKey: ['cms-activity'] });
    },
    [queryClient, slug],
  );

  const perform = useCallback(
    async (
      operation: () => Promise<CmsPage>,
      submitted?: PageContent,
      failedOperation: ConflictOperation = 'save',
    ) => {
      if (busyRef.current) return null;
      busyRef.current = true;
      setBusy(true);
      setProblem('');
      try {
        const page = await operation();
        accept(page, submitted);
        setConflict(false);
        setConflictOperation('save');
        return page;
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          setConflict(true);
          setConflictOperation(failedOperation);
          setModal('conflict');
        }
        setProblem(
          error instanceof ApiError
            ? (error.detail?.message ?? error.message)
            : error instanceof Error
              ? error.message
              : 'The request failed. Try again.',
        );
        return null;
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [accept],
  );

  const save = useCallback(
    async (overwrite = false, failedOperation: ConflictOperation = 'save') => {
      const snapshot = latest.current;
      const parsed = pageContentSchema.safeParse(snapshot);
      if (!parsed.success) {
        setProblem('Fix validation errors before saving.');
        return null;
      }
      return perform(
        () =>
          api.saveDraft(slug, parsed.data, overwrite ? undefined : revisionOf(baseline.current)),
        snapshot,
        failedOperation,
      );
    },
    [api, perform, slug],
  );

  useEffect(() => {
    if (!dirty || !valid.success || busy || conflict || problem || modal) return;
    const timeout = window.setTimeout(() => void save(), 900);
    return () => window.clearTimeout(timeout);
  }, [dirty, draft, valid.success, busy, conflict, problem, modal, save]);

  const onBlockedLeave = useCallback((proceed: () => void) => {
    pendingLeave.current = proceed;
    setModal('leave');
  }, []);
  useEditorLeaveGuard({ guard: leaveGuard, dirty, busy, onBlocked: onBlockedLeave });

  useEffect(() => {
    if (!dirty && !busy) return;
    const prevent = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', prevent);
    return () => window.removeEventListener('beforeunload', prevent);
  }, [dirty, busy]);

  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || modal || busy) return;
      if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        if (dirty) void save();
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        setModal('publish');
      }
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, [busy, dirty, modal, save]);

  function update(next: PageContent) {
    latest.current = next;
    setDraft(next);
    setProblem('');
  }
  function updateSections(sections: Section[]) {
    update({ ...latest.current, sections });
  }
  function add(widget: WidgetName) {
    if (draft.sections.length >= 50) return;
    const section = defaultSection(widget, draft.kind);
    updateSections([...draft.sections, section]);
    setSelectedId(section.id);
    setModal(null);
  }
  function move(direction: -1 | 1) {
    const next = [...draft.sections];
    const target = selectedIndex + direction;
    if (selectedIndex < 0 || !next[target]) return;
    [next[selectedIndex], next[target]] = [next[target]!, next[selectedIndex]!];
    updateSections(next);
  }
  function duplicate() {
    if (!selected || draft.sections.length >= 50) return;
    const copy = { ...selected, id: crypto.randomUUID() };
    const next = [...draft.sections];
    next.splice(selectedIndex + 1, 0, copy);
    updateSections(next);
    setSelectedId(copy.id);
  }
  function remove() {
    const next = draft.sections.filter((section) => section.id !== selectedId);
    updateSections(next);
    setSelectedId(next[Math.min(selectedIndex, next.length - 1)]?.id ?? null);
  }

  async function publish(overwrite = false): Promise<CmsPage | null> {
    if (!note.trim() || !canPublish || (conflict && !overwrite)) return null;
    if (dirty && !(await save(overwrite, 'publish'))) return null;
    const page = await perform(
      () => api.publish(slug, note.trim(), overwrite ? undefined : revisionOf(baseline.current)),
      undefined,
      'publish',
    );
    if (page) {
      setSuccess(`Version ${page.summary.publishedVersion} published`);
      setModal('success');
      setNote('');
    }
    return page;
  }
  async function rollback(overwrite = false): Promise<CmsPage | null> {
    if (!historyVersion) return null;
    const page = await perform(
      () =>
        api.rollback(
          slug,
          historyVersion.version,
          overwrite ? undefined : revisionOf(baseline.current),
        ),
      undefined,
      'rollback',
    );
    if (page) {
      setHistoryVersion(null);
      setSuccess(`Version ${page.summary.publishedVersion} published`);
      setModal('success');
    }
    return page;
  }
  function leave() {
    const proceed = pendingLeave.current;
    pendingLeave.current = null;
    setModal(null);
    proceed?.();
  }
  async function saveAndLeave() {
    if (!dirty || (await save())) leave();
  }
  function overwriteConflict() {
    if (conflictOperation === 'publish') {
      void publish(true).then((page) => {
        if (page) setModal(null);
      });
      return;
    }
    if (conflictOperation === 'rollback') {
      void rollback(true).then((page) => {
        if (page) setModal(null);
      });
      return;
    }
    void save(true).then((page) => {
      if (page) setModal(null);
    });
  }
  const validationIssues = valid.success
    ? releaseIssues
    : valid.error.issues.map((issue) => ({ path: issue.path, message: issue.message }));
  const status = dirty || !isPagePublished(server.summary) ? 'Draft changes' : 'Published';

  return (
    <>
      {header &&
        createPortal(
          <>
            <div className="cms-editor-breadcrumb">
              <button className="cms-editor-back" type="button" onClick={onBack}>
                <ArrowLeft size={18} aria-hidden="true" /> Pages
              </button>
              <span aria-hidden="true">/</span>
              <Text variant="titleMd" heading={1}>
                {draft.kind === 'home' ? 'Home' : draft.title.en}
              </Text>
              <Badge tone={status === 'Published' ? 'success' : 'warning'} label={status} />
            </div>
            <div className="cms-editor-release-controls">
              <button
                className="cms-editor-save"
                type="button"
                disabled={!dirty || busy || !valid.success || conflict}
                onClick={() => void save()}
              >
                <CloudCheck size={17} aria-hidden="true" />
                <span role="status">
                  {busy ? 'Saving…' : conflict ? 'Conflict' : dirty ? 'Save draft' : 'Draft saved'}
                </span>
              </button>
              <Button
                label="History"
                icon="clock"
                variant="secondary"
                onPress={() => {
                  setHistoryVersion(null);
                  setModal('history');
                }}
              />
              <Button
                label="Publish"
                disabled={busy || conflict}
                onPress={() => setModal('publish')}
              />
            </div>
          </>,
          header,
        )}
      <div className="cms-editor__layout">
        <aside className="cms-editor-outline" aria-label="Sections">
          <div className="cms-editor-panel-title">
            <Text variant="titleMd" heading={2}>
              Sections
            </Text>
            <span className="cms-editor-count">{draft.sections.length}</span>
          </div>
          <div className="cms-editor-section-list" role="group" aria-label="Page sections">
            {draft.sections.map((section, index) => {
              const Icon = widgetIcon(section.widget);
              const invalid = validationIssues.some(
                (issue) => issue.path[0] === 'sections' && issue.path[1] === index,
              );
              return (
                <button
                  type="button"
                  key={section.id}
                  className="cms-editor-section"
                  aria-pressed={selectedId === section.id}
                  data-invalid={invalid}
                  onClick={() => setSelectedId(section.id)}
                >
                  <GripVertical size={16} aria-hidden="true" />
                  <Icon size={17} aria-hidden="true" />
                  <span>{widgetLabel(section.widget)}</span>
                  {invalid ? (
                    <span aria-label="Invalid section">!</span>
                  ) : section.visibility?.flag || section.layout?.compact?.hidden ? (
                    <EyeOff size={15} aria-label="Conditionally hidden" />
                  ) : (
                    selectedId === section.id && <Ellipsis size={17} aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
          <button
            className="cms-editor-add"
            type="button"
            disabled={draft.sections.length >= 50}
            onClick={() => setModal('library')}
          >
            <Plus size={16} /> Add section
          </button>
          <div className="cms-editor-outline-footer">
            <EditorIconButton
              label="Move section up"
              icon="arrowUp"
              disabled={selectedIndex <= 0}
              onClick={() => move(-1)}
            />
            <EditorIconButton
              label="Move section down"
              icon="arrowDown"
              disabled={selectedIndex < 0 || selectedIndex === draft.sections.length - 1}
              onClick={() => move(1)}
            />
            <span />
            <EditorIconButton
              label="Duplicate section"
              icon="copy"
              disabled={!selected || draft.sections.length >= 50}
              onClick={duplicate}
            />
            <EditorIconButton
              label="Delete section"
              icon="trash"
              danger
              disabled={!selected}
              onClick={remove}
            />
          </div>
        </aside>
        <PreviewPanel page={draft} selectedId={selectedId} onSelect={setSelectedId} />
        <InspectorPanel
          section={selected}
          pages={pages.data ?? []}
          onChange={(section) =>
            updateSections(
              latest.current.sections.map((item) => (item.id === section.id ? section : item)),
            )
          }
          issues={validationIssues
            .filter((issue) => issue.path[0] === 'sections' && issue.path[1] === selectedIndex)
            .map((issue) => issue.message)}
        />
      </div>
      {problem && !modal && (
        <div className="cms-editor-problem" role="alert">
          {problem}
          {conflict && (
            <Button
              label="Resolve conflict"
              variant="secondary"
              onPress={() => setModal('conflict')}
            />
          )}
        </div>
      )}
      {modal === 'library' && (
        <WidgetLibrary api={api} onAdd={add} onClose={() => setModal(null)} />
      )}
      {modal === 'publish' && (
        <StudioDialog
          title={
            canPublish
              ? `Publish ${draft.kind === 'home' ? 'Home' : draft.title.en}`
              : 'Publish blocked'
          }
          onClose={() => setModal(null)}
          busy={busy}
        >
          {canPublish ? (
            <>
              <p>
                {(() => {
                  const changes = sectionChanges(draft, server.published);
                  return `${changes.edited} sections edited, ${changes.added} added and ${changes.removed} removed.`;
                })()}
              </p>
              <div className="cms-editor-dialog-check">
                <strong>Validation passed</strong>
                <p>Widget configuration and translations are valid.</p>
              </div>
              <Input
                label="Release note · Required"
                value={note}
                onChange={setNote}
                required
                maxLength={500}
              />
              <DialogActions>
                <Button
                  label="Cancel"
                  variant="ghost"
                  disabled={busy}
                  onPress={() => setModal(null)}
                />
                <Button
                  label="Publish"
                  loading={busy}
                  disabled={!note.trim()}
                  onPress={() => void publish()}
                />
              </DialogActions>
            </>
          ) : (
            <>
              <p>Fix the following issues before publishing.</p>
              <div className="cms-editor-validation">
                {validationIssues.map((issue, index) => (
                  <p key={index}>
                    {issue.path.join('.')} · {issue.message}
                  </p>
                ))}
              </div>
              <DialogActions>
                <Button label="Close" onPress={() => setModal(null)} />
              </DialogActions>
            </>
          )}
          {problem && <p role="alert">{problem}</p>}
        </StudioDialog>
      )}
      {modal === 'history' && (
        <StudioDialog
          title="Version history"
          onClose={() => {
            setModal(null);
            setHistoryVersion(null);
          }}
        >
          <p>{draft.title.en} · Choose a version to preview or restore.</p>
          <div className="cms-editor-dialog-list">
            {server.versions.length ? (
              server.versions.map((version) => (
                <button
                  type="button"
                  key={version.version}
                  aria-pressed={historyVersion?.version === version.version}
                  onClick={() => setHistoryVersion(version)}
                >
                  <strong>
                    v{version.version} · {new Date(version.publishedAt).toLocaleString()}
                  </strong>
                  <span>{version.note ?? 'No release note'}</span>
                </button>
              ))
            ) : (
              <p>No published versions yet.</p>
            )}
          </div>
          {historyVersion && (
            <div className="cms-history-preview">
              <PreviewPanel
                page={historyVersion.content}
                selectedId={null}
                onSelect={() => undefined}
              />
            </div>
          )}
          <DialogActions>
            <Button
              label="Close"
              variant="ghost"
              onPress={() => {
                setModal(null);
                setHistoryVersion(null);
              }}
            />
            <Button
              label="Roll back"
              disabled={!historyVersion}
              onPress={() => setModal('rollback')}
            />
          </DialogActions>
        </StudioDialog>
      )}
      {modal === 'rollback' && historyVersion && (
        <StudioDialog
          title={`Roll back to version ${historyVersion.version}?`}
          onClose={() => setModal('history')}
          busy={busy}
        >
          <p>
            This creates a new published version and keeps your existing history.
            {dirty ? ' Your unsaved changes will be discarded.' : ''}
          </p>
          {problem && <p role="alert">{problem}</p>}
          <DialogActions>
            <Button
              label="Cancel"
              variant="ghost"
              disabled={busy}
              onPress={() => setModal('history')}
            />
            <Button label="Roll back" loading={busy} onPress={() => void rollback()} />
          </DialogActions>
        </StudioDialog>
      )}
      {modal === 'leave' && (
        <StudioDialog title="Unsaved changes" onClose={() => setModal(null)} busy={busy}>
          <p>Save your edits before leaving the page.</p>
          {problem && <p role="alert">{problem}</p>}
          <DialogActions>
            <Button label="Discard" variant="ghost" disabled={busy} onPress={leave} />
            <Button
              label="Save and leave"
              loading={busy}
              disabled={!valid.success || conflict}
              onPress={() => void saveAndLeave()}
            />
          </DialogActions>
        </StudioDialog>
      )}
      {modal === 'conflict' && (
        <StudioDialog
          title="A newer version is available"
          onClose={() => setModal(null)}
          busy={busy}
        >
          <p>
            Another editor changed this page. Reload the latest draft or overwrite it with your
            changes.
          </p>
          {problem && <p role="alert">{problem}</p>}
          <DialogActions>
            <Button
              label="Overwrite"
              variant="secondary"
              disabled={!valid.success || busy}
              onPress={overwriteConflict}
            />
            <Button
              label="Reload latest"
              loading={busy}
              onPress={() =>
                void perform(() => api.getPage(slug)).then((page) => {
                  if (page) setModal(null);
                })
              }
            />
          </DialogActions>
        </StudioDialog>
      )}
      {modal === 'success' && (
        <StudioDialog title={success} onClose={() => setModal(null)}>
          <p>Apps updated live.</p>
          <DialogActions>
            <Button label="Done" onPress={() => setModal(null)} />
          </DialogActions>
        </StudioDialog>
      )}
    </>
  );
}
