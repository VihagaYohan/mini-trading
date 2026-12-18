# API release runbook

Preparation only. Phase 2.6 still needs an authorized deployment and a public live tick. Merging runs CI only. Deployment, database writes and public access need explicit authorization and can incur charges.

## Local checks

From the root with Node 22, the pinned pnpm, Docker with BuildKit (Linux amd64) and curl 7.71+:

```sh
pnpm install --frozen-lockfile
docker build -f apps/api/Dockerfile -t mini-api .
bash scripts/smoke-api.sh
bash scripts/smoke-migrations.sh
```

The first check overrides PORT, binds a random loopback port and checks health, AAPL detail, a subscription snapshot and a live tick. The second uses disposable Postgres 16 and runs migrations twice through a volume mounted like Cloud SQL. Neither needs cloud credentials. For a managed build proxy, pass proxy build arguments and a complete CA bundle as a BuildKit secret named `ca`.

## Prerequisites for an authorized release

Use dedicated resources in one project and region. Check billing, backups and point-in-time recovery. Have the platform owner verify enabled Run, Artifact Registry, Cloud SQL Admin, Secret Manager, IAM, IAM Credentials and Security Token Service APIs, a Docker repository, Cloud SQL Postgres 16 with public IP for the built-in connector, and a database. No authorized public database networks are needed. Private-only IP needs additional VPC routing.

Protect the GitHub `production` environment with required reviewers and main-only deployments. Protect main and review workflow edits. Configure GitHub OIDC issuer `https://token.actions.githubusercontent.com`, map google.subject to assertion.sub and map repository_id. Restrict the provider by numeric owner and repository IDs, ref `refs/heads/main`, environment `production`, event `workflow_dispatch` and workflow_ref `VihagaYohan/mini-trading/.github/workflows/deploy-api.yml@refs/heads/main`. Grant only that repository principal set Workload Identity User on the deploy account. No JSON key.

Set these **environment variables in GitHub** (Settings → Environments → production):

| Variable                                          | Value                                                                                                                                                       |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GCP_PROJECT_ID, GCP_REGION                        | Project ID and region                                                                                                                                       |
| AR_REPOSITORY, RUN_SERVICE, MIGRATION_JOB         | Short names for the Docker repository, dedicated API service and dedicated migration job                                                                    |
| WIF_PROVIDER                                      | `projects/NUMBER/locations/global/workloadIdentityPools/POOL/providers/PROVIDER`                                                                            |
| DEPLOY_SA                                         | Deployer email. Artifact Registry Writer on the repository, Run Developer with job execution permission, and Service Account User on both workload accounts |
| RUNTIME_SA, MIGRATION_SA                          | Separate service account emails. Each needs Cloud SQL Client and Secret Manager Secret Accessor on its own secret                                           |
| CLOUD_SQL_CONNECTION_NAME                         | `project:region:instance`. Keep the full path including `/cloudsql/` and `/.s.PGSQL.5432` under 108 bytes                                                   |
| DATABASE_SECRET, MIGRATION_SECRET                 | Separate Secret Manager references like `api-db:3` and `migration-db:2`. Pin numeric versions                                                               |
| GOOGLE_CLIENT_IDS, CMS_ADMIN_EMAILS, CORS_ORIGINS | Comma-separated Google OAuth client IDs, lower-case CMS admin emails, and exact HTTPS web origins respectively. No pipes or trailing slashes                |

Both secret payloads supply DATABASE_URL in the form `postgres://USER:PERCENT_ENCODED_PASSWORD@localhost:5432/DATABASE`. Use URL-safe usernames and database names. The host placeholder passes URL validation. The mounted socket overrides it and the connector encrypts the remote connection. Use a migration role able to create the Drizzle schema and own application tables. Keep DDL out of the runtime role. The service accepts 500 concurrent requests per instance, of which 400 may be open price sockets (`MAX_SOCKETS`). Keep the second number lower, or sockets can block REST and health checks. There is no rate limit per client yet: add one before opening public access. Budget for ten connections per service instance plus migrations and overlap during rollouts.

## Release and acceptance

1. The workflow refuses a commit without a green CI run on main and smoke tests the image first. Record the current traffic split, healthy revision, image digest and secret versions. Back up the database. Require additive migrations compatible with the running revision. Confirm no migration is active.
2. After approval, choose Actions → Deploy API → Run workflow → main. Verify the SHA before environment approval. The workflow replaces env, secret and SQL bindings. It pushes a unique tag, runs the digest with `node --import tsx src/database.ts migrate` once with retries disabled, waits for success and deploys the digest. Inspect job execution logs and revision readiness. Keep the first service private. The workflow does not grant public access or change existing invoker IAM.
3. The migration job also adds and updates the stock rows that watchlists need. Candles are optional: no route reads them yet. To store them, with separate approval, an operator with job execution override permission runs the following once from a configured shell using the same variable names. This seeds historical candles with the default seed 42. There is no continuous candle writer.

   ```sh
   gcloud run jobs execute "$MIGRATION_JOB" --region="$GCP_REGION" --project="$GCP_PROJECT_ID" \
     --args=--import,tsx,src/database.ts,seed --wait
   ```

4. Have the database owner grant runtime schema usage, SELECT on stock, required DML on app_user, refresh_token and watchlist_item, and usage on required sequences. Check sign-in and add/remove a seeded symbol with a test account. Health and quotes alone cannot verify database access.
5. Verify traffic points at the intended revision, especially after a pinned rollback. Only after public access is separately authorized and configured, set API_URL to the public HTTPS service origin and run `pnpm --filter @mini/api exec tsx test/smoke.ts "$API_URL"`. Record URL, SHA and results. Clients must reconnect and resubscribe after disconnects. The request timeout is one hour and open sockets can keep instances billable even with minimum zero.

## Recovery

On migration failure, inspect job logs and the Drizzle ledger before retrying. Cancellation may leave an execution running. If the service fails, restore the recorded traffic split (example for one healthy revision):

```sh
gcloud run services update-traffic "$RUN_SERVICE" --project="$GCP_PROJECT_ID" \
  --region="$GCP_REGION" --to-revisions="$PREVIOUS_REVISION=100"
```

Repeat smoke and account checks. For a failed first release keep access closed. Traffic rollback preserves database changes and service-level settings. Prefer a reviewed forward repair. For corruption, coordinate a write freeze and approved point-in-time recovery to a separate instance, validate data and update bindings before resuming. After recovery and a verified new revision, use the same traffic command with `--to-latest` to resume latest tracking.

## References

[GitHub dispatch](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) · [OIDC](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-google-cloud-platform) · [Google auth](https://github.com/google-github-actions/auth) · [Registry](https://docs.cloud.google.com/artifact-registry/docs/docker/authentication) · [Cloud SQL](https://docs.cloud.google.com/sql/docs/postgres/connect-run) · [Jobs](https://docs.cloud.google.com/sdk/gcloud/reference/run/jobs/deploy) · [Service](https://docs.cloud.google.com/sdk/gcloud/reference/run/deploy) · [WebSockets](https://docs.cloud.google.com/run/docs/triggering/websockets)
