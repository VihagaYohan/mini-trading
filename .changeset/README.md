# Changesets

Versions and changelog of `@sarwa/ui`, the only package that is published.

1. With each change to the library: `pnpm changeset` (patch for a fix, minor for a new component).
2. To release: `pnpm changeset version` in a pull request, then run the workflow **Publish UI package** on `main`. It does a dry run unless you switch that off.
