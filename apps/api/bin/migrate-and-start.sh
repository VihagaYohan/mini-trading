#!/bin/sh
# Start for a single-instance host such as Render (ADR 0021): migrate, add missing demo CMS pages,
# then run the API. Both database steps are safe to run again.
set -e
node --import tsx src/database.ts migrate
node --import tsx src/database.ts seed-cms
exec node --import tsx src/main.ts
