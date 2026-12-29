# Security model

Local mode is a single workspace with no authentication. The supplied start commands bind to 127.0.0.1. Anyone who can reach that server can view or change its data. Local mode is unavailable on Vercel or with partial cloud configuration.

Optional hosted mode uses Supabase guest sessions without an interactive login. The opening POST creates a guest only when there is no current session. Ordinary saves and file requests never create a guest. Browser requests cannot choose a database owner. The server passes the verified subject into a privileged, execute-restricted transactional RPC. A workspace row lock and expected revision prevent lost updates. Direct user grants permit only owner-scoped reads. The second migration adds assurance checks for direct table and Storage reads. See [row security](https://supabase.com/docs/guides/database/postgres/row-level-security) and [MFA](https://supabase.com/docs/guides/auth/auth-mfa).

The user ID is part of the parent and related-item foreign keys. Recursive SQL rejects cyclic and excessively deep hierarchies. Topic order, status, evidence, attempts and note versions are scoped to owner records. Soft deletion retains history. The operator must handle permanent guest data removal in Supabase, including private objects.

JSON writes require same origin and expected content type. Input is parsed with Zod. Resource links are limited to HTTP(S), rendered text uses React escaping and the editor stores Markdown. The UI does not inject arbitrary user HTML. Keep the editor and its schema up to date. The response policy rejects framing, foreign script hosts and object embeds. Inline scripts and styles are allowed for framework compatibility. The server manages the hosted session via HTTP-only cookies. Never put private secrets in NEXT_PUBLIC variables.

Uploads are limited to 3 MiB. The server checks type and signature, assigns a random filename under the signed-in user's UUID and issues a 60-second signed download via a private bucket. Type checks do not replace malware scanning. Treat downloaded evidence as untrusted. See [Storage access control](https://supabase.com/docs/guides/storage/security/access-control). A database audit stores action, count and timestamp. Database commits and uploads have per-owner rate limits. Configure authentication throttling and monitoring in Supabase. No account or password screens are included.

## Release checks requiring real infrastructure

- Confirm anonymous REST, RPC and workspace requests fail. Check user B cannot read or update A’s IDs, parent references, private objects or audit events. Use separate guest browser profiles for these checks.
- Create an attachment as A. Attempt to read the same filename as B and verify that an expired signed URL fails. Verify the bucket has no permissive policies from earlier deployments.
- Confirm a reload preserves progress and a new browser opens a different workspace. Verify the workspace API and private files cannot be accessed without a guest session.
- Test a malicious Markdown import and inspect rendering in supported browsers. Check headers, secret redaction, bundle contents and provider logs. Do not upload sensitive evidence until the tests pass.
