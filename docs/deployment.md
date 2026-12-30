# Deployment and recovery

## Vercel without a database

Import the repository with the Next.js preset and leave all three Supabase variables unset. Vercel serves the starter curriculum. Progress and attachments stay in IndexedDB for the current browser profile and site address. Preview URLs and custom domains each have separate storage. Export records from Data Management and download files separately before clearing site data, changing domains or enabling hosted storage. Local development still uses the loopback-only file workspace.

## Optional Supabase setup

Use separate Supabase projects and Vercel environment scopes for personal development and production. Do not attach production keys to untrusted previews. A partial configuration blocks workspace access until all three values are set or removed.

Local use requires no environment file, database or login. For a hosted instance, each browser gets a separate workspace. There is no account recovery or automatic cross-device sync. Export a backup from Data Management before changing browsers or clearing site data.

1. Create a Supabase project. Apply [workspace](../supabase/migrations/202612290001_workspace.sql) then [assurance](../supabase/migrations/202612290002_assurance.sql) once in SQL Editor, or use the linked Supabase CLI and run `supabase db push`. Keep the evidence bucket private.
2. Enable [anonymous sessions](https://supabase.com/docs/guides/auth/auth-anonymous) in Supabase. The server provisions a guest on the first visit. Email, OAuth, callback URLs and MFA setup are unnecessary. Use provider rate limits and restrict deployment access if you do not want outside visitors creating their own workspaces.
3. The first visit seeds the private curriculum. The workspace and its files are associated with the resulting anonymous subject.

## Configuration

Copy `.env.example` to ignored `.env.local` for local cloud development. Set the same three cloud values in [Vercel environment settings](https://vercel.com/docs/environment-variables) before building.

| Name | Purpose |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | Project API origin, e.g. https://PROJECT.supabase.co |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Browser-safe project publishable key |
| SUPABASE_SERVICE_ROLE_KEY | Server-only service role or corresponding privileged project secret for validated writes and uploads. Keep in the host secret store. |

## Release

1. Review the Git changes. Ensure `.env.local`, logs, browser output and `.local` are ignored. Keep personal data out of the GitHub repository. Use branch protection and require the Quality workflow before merging.
2. Import that repository into Vercel using its Next.js preset. Select Node 22, install with `npm ci` and build with `npm run build`. No custom output directory is needed. Set production variables and redeploy after changes. Open the deployed URL over HTTPS.
3. Test with two separate browser profiles. The same profile should keep its progress after a reload and the other profile should open a fresh workspace. Run the [security checklist](security.md) before entering personal data.

## Backups, rollback and restoration

Export Workspace JSON regularly and before imports. Store encrypted backups outside the app, including a separate copy of evidence objects with their owner-relative filenames. For a full service backup, follow the provider's database backup procedure and include authentication identities, storage metadata, migrations and configuration. SQL backups alone do not contain file bytes. Verify recovery in a disposable project.

For individual recovery, use Data Management → Import, inspect duplicates and choose Keep existing, Overwrite matches or Replace workspace. Only use Replace for a complete compatible backup. It removes current records. Re-upload files separately or restore the matching object paths. Large workspaces above the import limit require database-level restoration.

If a release fails, disable writes and preserve a fresh backup. Promote the previous compatible Vercel deployment. Keep additive migrations in place when compatible. Otherwise restore to a separate Supabase project or use a reviewed forward repair migration. Validate schema, policies, user identities and objects before changing environment values and redeploying. Verify guest access, reads, writes and isolation again. Never run a database reset against production.
