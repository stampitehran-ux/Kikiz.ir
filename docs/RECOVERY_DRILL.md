# KIKIZ recovery and rollback drill

**Scope.** This is a synthetic, disposable development exercise for package 23. It never connects to a supplied database, reads an external archive, uses a provider API or produces a reusable backup. No scheduled job or hosted backup exists as a result of this change.

## Reproduce the exercise

Use an unprivileged Linux account with Node 22+ and a single PostgreSQL server and client toolchain including pgcrypto. The local reference run used PostgreSQL 17.12. From the review branch root, with that toolchain on PATH, run

```sh
node scripts/recovery-drill.mjs
```

No arguments are accepted. The script owns two new PostgreSQL clusters in a private `/tmp/kikiz-recovery-*` directory. Only loopback is enabled, each cluster gets a different random SCRAM password, and no ambient PostgreSQL settings are forwarded. The database job runs this command independently of its service database. A nonzero exit blocks acceptance.

1. Build a clean source from the minimal test Auth/Storage schema and repository migrations, skipping the empty brand seed. Insert one synthetic Auth ID, one public and one draft project with corresponding audit entries and private bucket metadata. Store two distinct generated one-pixel PNGs as separate local objects. No other writers are present.
2. Take a custom-format `pg_dump`. Encrypt the dump, both objects and a versioned manifest separately with authenticated AES-256-GCM, fresh nonces and a per-run key. Bind each item to the run ID and fixed name. Record byte lengths, SHA-256 and a digest of ordered project, Auth, audit, bucket and object rows. Stop the source before recovery.
3. Corrupt each artifact class in turn. Reject invalid authentication before restore. Reopen only the original artifacts, check the manifest and hashes, then create a **new** target with reviewed NOLOGIN roles. Restore with `pg_restore --single-transaction --exit-on-error`. The dump restores grants, policies and schema. Cluster passwords and global role dumps are excluded.
4. Reconcile the exact bucket keys, project references, bytes and database digest. Deliberately omit an object, substitute one and change a metadata key inside a rolled-back transaction. Require rejection each time and then require a clean comparison.
5. Exercise anonymous, ordinary and trusted manager access under actual database roles. Check published-only reads, hidden actor fields, private media and list denial, unauthorized writes, manager withdrawal and audit attribution. Roll back the withdrawal and compare the original data and object hashes again. PostgreSQL sequence increments need not roll back.
6. Stop the target and discard the temporary directory and in-memory key. On abnormal termination, quarantine the private directory, check the exact data directory and process owner before stopping any orphan, and never use a wildcard cleanup. A failed drill provides no recovery point.

### Limits and repository hygiene

The database engine, dump, restore, transactions, grants, encrypted files and PNG bytes are real. Auth identities, JWT claims, Storage operations and content are test fixtures. The local filesystem models private object storage. This does not prove provider recovery, network transfer, production capacity, key escrow, real user login, backup freshness or recovery time. The small dataset intentionally fits in memory.

Never commit or upload actual records, dumps, manifests, object files, key material, credentials, session data or raw server logs to Git, chat, CI artifacts or screenshots. Keep the drill outside the working tree. Ignore patterns are a secondary guard. Review the exact staged paths and additions before pushing. If a secret or real record appears, stop, restrict access and escalate to the owner for incident handling. Never supply live secrets to this test.

## Proposed controls requiring owner approval

| Decision | Initial proposal and evidence required |
|---|---|
| Maximum data loss (RPO) | 24 hours for a coherent database and media checkpoint. Consider a tighter target before collecting applications. Alert on missing or stale verified checkpoints. |
| Recovery time (RTO) | Four hours from incident declaration through validated critical journeys. Measure a representative isolated rehearsal before making any service commitment. |
| Retention | Propose seven daily and four weekly versions with a maximum age of 28 days, subject to a shorter applicable privacy limit. Confirm deletion obligations and any legal hold before activation. |
| Custody | Owner approves location, jurisdiction, cost and operators. Separate write-only backup access from audited restore access. Encrypt transfers and storage, isolate keys from snapshots and verify independent recovery of keys. Keep an independent protected copy outside the primary failure domain. |
| Testing | Propose monthly integrity checks and a quarterly isolated restore, plus a rehearsal before high-risk migrations. No timers, accounts, external storage or paid services were created. |

Record the checkpoint ID, UTC cut, schema/migration versions, app commit, tool versions, object versions, sizes, digests, access approvals and expiry in the protected inventory. Include Auth configuration, role definitions, grants and policy versions via the supported provider procedure. A database dump alone cannot recover object bytes. Coordinate snapshot time with a write freeze or a verified object-version ledger. Reconcile writes during the cut before accepting the checkpoint. Apply approved erasure records and retention limits before exposing restored data. Verify expiry of all replicas and document failures. Never silently reintroduce deleted applications or valid old sessions.

## Incident procedure for a separately authorized environment

1. **Contain and record.** Name the incident lead and owner approver. Record start time, last known-good application and checkpoint, suspected compromise and data-loss window. With authorization suspend writes, publication, outbound integrations and background processing. Preserve evidence. Do not overwrite the affected environment.
2. **Choose a recovery point.** Use the last verified complete version before the incident. Validate access, keys, authenticated manifest, hashes, schema compatibility and the matching object versions. Reject missing, stale or unexpected items. Escalate RPO breaches rather than improvising a mixed restore.
3. **Restore in isolation.** Provision an empty, owner-approved target with no public ingress or outbound notifications. Use supported provider procedures for managed Auth, database and Storage. Recreate reviewed roles, restore the matching database and private objects, then verify policy, grants and references. Do not replay the fixture SQL or manually write provider metadata on a hosted service. Review session invalidation and credential rotation with the owner.
4. **Validate before switching.** Check row and audit counts, object hashes and access by role. Verify restricted draft and object reads, manager sign-in, revocation and an approved synthetic edit. Test the compatible application, privacy controls, private noindex and representative journeys. Keep the original protected. A discrepancy, unauthorized read or failed write stops the switch.
5. **Roll back safely.** For an app-only defect, first verify backward compatibility of the last known-good build against the current schema and permissions. Never widen grants to support an older client. For a data incident or incompatible migration, retain both copies, test a forward repair or recover a separate known-good pair. Reconcile post-checkpoint writes under review. Avoid unreviewed down migrations or destructive replacement.
6. **Owner decision.** Obtain explicit sign-off for any cutover and fallback. Keep writes paused until validation. If a switch fails, isolate the failed target and return only to a verified safe environment after reconciling any new writes. Otherwise stay in maintenance. Record elapsed time, actual loss, security exceptions, rollback outcome, assigned follow-ups and approval for cleanup. This drill authorizes none of these live actions.
