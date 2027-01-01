# Website database migration record · 2027-01-02 Tehran

## Scope and result

Phase A covered only the existing nonproduction Supabase project `kikiz-studio` on PostgreSQL 17.12. The source was [review commit f8fad01](https://github.com/stampitehran-ux/Kikiz.ir/commit/f8fad01793108f92bea01d5de64779f805ac588f) with [CI 234](https://github.com/stampitehran-ux/Kikiz.ir/actions/runs/53168935622) green. No preview deployment, publication, domain, production, Auth configuration, Edge activation, traffic collection or cleanup was performed. Package 25 is **Implemented — Pending Operational Verification**. Development completion stays at 17/27.

## History and replay precautions

The starting history matched the first eight filenames through `20261231112709_editorial_media_covers`. The first three historical SQL texts differed in formatting, statement order or existence guards. The corresponding objects, columns, access policies and dependencies were checked. Entries four through eight matched byte for byte. There were no conflicting new tables or functions, waiting locks on the affected tables, or published projects.

The Supabase migration tool takes a name and SQL, assigning a new UTC version at execution. Each file below was sent unchanged in repository order. After each operation the previous history was checked for changes and the SHA-256 of the recorded SQL was compared with the exact GitHub file. All 12 matched. Final history contains 20 entries. The table maps the two version namespaces. **Do not blindly push the repository timestamps to this project or reapply these migrations.** Before any future migration compare actual names and hashes with this mapping. Reconcile history under separate review if a deployment tool requires identical numeric IDs.

| Repository version | Recorded UTC version | Name | SQL SHA-256 |
|---|---|---|---|
| `20261231113116` | `20270101230555` | `team_members_cms` | `caf7662d9db46e4c3e5327b4a9ec5140ecd13e0d8abf26a0aae446eebecaf6eb` |
| `20261231113532` | `20270101230600` | `cms_least_privilege_and_fk_indexes` | `d72c338ecf02c6b97557d40d45f5756df5c822f0f6a6abcf4e4c4fbeadcd087c` |
| `20261231115238` | `20270101230604` | `secure_submission_foundation` | `a9691be850bb38de76a8dcefeaa1c77de59e8d8986153ab2af8b7c1806ffccf5` |
| `20261231123200` | `20270101230606` | `admin_analytics_summary` | `fffc2cfb3596e27116a9a6d93888b4fbeee819c66d5a0227f6b0dcd5c74efd17` |
| `20261231124000` | `20270101230610` | `privacy_traffic_aggregates` | `b342fae0de3bffec05caf214d5ac59255c438e48726d50dc746e796fafed1458` |
| `20261231133700` | `20270101230612` | `project_locale_records` | `e2ac63b10abcb2672da4fd0dc8a1003336f490a191d14b796443f4f5894e1b05` |
| `20261231134900` | `20270101230617` | `project_translation_editor` | `f22124ef29ed9ef1c75aa8555c04f197c0178d69984a90fe6ec1a39af6c7072c` |
| `20261231150044` | `20270101230620` | `analytics_cohort_and_retention` | `2066b20f4262ed4978df39421230543b9af0c2c35add776a8dec20cdc1650d8c` |
| `20261231150954` | `20270101230622` | `manager_search_console_import` | `d19853aff0770e9818c64bfea55f3313f1efba57d0b9bae6ec046b05fffa22a0` |
| `20261231201913` | `20270101230625` | `public_cms_read_columns` | `7099d583579a4e57566118ad7bf1c5766dacae0e1ced9426c917404a6839eb12` |
| `20270101013143` | `20270101230705` | `form_altcha_replay` | `16b81beaede76687c51f49aa093d44b98b77c49b631db163a467733d335d1430` |
| `20270101140000` | `20270101230709` | `website_settings` | `c660ecd5d31b2aedd04c9f84e8db6cec8fc5598883a0eff64129e0eaf0c27dc7` |

## Safety and verification

- Only schema definitions, indexes, policies and grants were applied. The migration introducing retention defines a maintenance function without executing or scheduling it. The new foreign key cascades apply to future parent deletions. No existing row or object was copied, deleted or edited. The original eight SQL records remain in database history. No separate data or media backup was exported and no restore was attempted. Each migration was a separate checkpoint, so the twelve operations do not form one rollback unit.
- Before and after counts agreed for 15 projects, 22 project audit entries, zero editorial records and editorial audit entries, and one object in the private project-media bucket. All 15 projects remain drafts. Team, translation, settings, contacts, submissions, daily traffic, imported search, challenge and proof tables were empty after migration. Counts are aggregate checks only.
- All 19 application tables in the three application schemas had RLS enabled. All 46 indexes were valid and ready. The six anonymous CMS column sets exactly matched the repository grants. All six policies require published status. Translation visibility also requires a published parent at the same revision. Anonymous roles have no write privileges. The team portrait policy requires a published reference and the allowed download operation.
- On the hosted database, transaction-local `anon` saw zero projects, drafts, contact/settings records and object metadata. Actual zero-row projection probes caught SQL insufficient-privilege errors for project actor identifiers, contact revision and settings audit actor. Before the change the anonymous project actor grant was present. Both browser roles now lack those actor columns. No positive published-row HTTP claim is possible with the empty published set.
- An authenticated transaction with only spoofed user metadata failed the trusted-manager predicate and saw no drafts, audit records or submissions. The public publish wrapper allows authenticated execution and denies anonymous execution. The private function has an empty search path and checks trusted manager status and subject. No hosted write RPC or manager impersonation was used. Submission, challenge and collector functions are service-only. No Edge functions were listed.
- The project remained ACTIVE_HEALTHY. Health advisor returned no findings. Security advisor retained the prior leaked-password protection warning. Its four informational RLS-without-policy findings cover the private form rate and traffic quota tables and the issuance and proof tables. Client access is intentionally denied. No login or security settings were changed.

## Next gate and recovery

Keep writes and public publication gated. Phase B may update only the existing restricted preview to the verified application commit. Verify access controls and caching before testing real manager and ordinary-user sessions, localized preview and the device journey. Require separate approval for controlled publication and withdrawal. A stale client requesting all columns may fail after the grant restriction. Use the compatible client or keep the preview unavailable. Never reopen actor columns. If drift appears, stop subsequent changes, preserve history and records, and review a forward correction using the exact migration and grant state. Do not drop populated tables or restore over existing data.
