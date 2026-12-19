# CMS page editor

Goal (T2): align page authoring with the live CMS Content Studio design and make the existing server-driven widget configuration editable.

- Reference: all five 1440 editor frames, 1280 Arabic editor, loading editor, and Access and drafts, Publishing and conflict, Widget library and rollback, Releases and page actions.
- Shell: one editor header, 76 px navigation rail, 272 px outline, flexible preview and 410 px inspector at 1440. Stack panels on smaller screens.
- Editor: select, add, reorder, duplicate, delete, edit localized content, supported data sources, registered actions, layout and visibility. Use the contract's actual capabilities; design-only scheduling and unimplemented widget variants are outside the current contract.
- Preview: compose shared web widgets with deterministic simulated market data, device width, locale, audience and theme. Respect visibility/layout; never execute navigation or external actions in preview.
- Drafts: preserve unsaved edits, autosave valid changes, explicit save and publish note/confirmation, history and rollback confirmation. Use existing API and add revision preconditions for concurrent changes if needed.
- Validate targeted CMS and API tests, typecheck, lint and formatting. Compare the implemented editor with live reference at desktop and compact widths.
