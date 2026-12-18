# Phase 4 PR7: Markets and Stock Detail

## Decision

The mobile screens own presentation composition and navigation; `@mini/core` owns market contracts,
query options, quote derivation and the Redux quote stream; `@sarwa/ui` owns all trading widgets and
accessible state visuals. The app owns the two platform adapters because core must remain free of
React Native and browser APIs.

Markets subscribes to the symbols currently shown by its query, while Stock Detail adds a symbol
subscription. The socket provider unions those subscriptions and delegates batching, reconnection
and stale snapshot handling to the existing core stream. REST data remains TanStack Query state;
live prices remain Redux state and are overlaid at render time.

The compact and medium routes use Expo Router stack navigation. On expanded layouts the markets
layout renders the existing `SplitView`, keeps the selected symbol in `/markets/:symbol`, and
replaces the detail pane when a row is selected. This avoids a second copy of the detail screen and
keeps rotation/deep links stable.

PR7 deliberately keeps the authenticated session adapter out of scope. Stars use the existing core
watchlist client with a native SecureStore-backed guest adapter, so the guest list is durable and
ready for PR8/PR9 to connect to sign-in and merge.

## States covered

- Markets: loading skeletons, successful list, search empty, REST error with retry, offline/reconnecting banner.
- Detail: loading header/chart, REST error with retry, chart loading, chart error with retry, chart empty range, live quote overlay, and stale-price messaging.
- Both screens use the existing translated English/Arabic keys, numeric LTR formatting and accessible labels.

## Verification gap

The Android development build and iOS simulator still need the on-device Arabic, dynamic-type,
light/dark and rotation pass described in `docs/specs/mobile-app.md`. CI remains device-free by
ADR 0014; the PR includes the automated checks that can run in this checkout.
