# CyberTrack verification record

The local run used Windows, Node 22.16.0, npm 10.9.2, Chrome through Playwright and embedded PostgreSQL through PGlite. The app ran at 127.0.0.1 using development files separate from personal progress. No cloud account was used. The local app opens directly without credentials.

| Check | Observed result |
| --- | --- |
| TypeScript strict mode | Passed |
| Next.js optimized production compilation | Passed, including the workspace API route and its curriculum file trace |
| Engine and database | 9 passed, including recovery groups and plan deletion. Both SQL migrations ran with Auth and Storage test schemas. Cross-owner parent references and direct writes were rejected. MFA assurance was enforced for private reads. |
| Direct access | Passed with no credentials. After completing a topic and clearing browser cookies, the local workspace retained progress. Former account and callback endpoints returned 404. |
| Browser API and restoration | Passed. Exercised bad origin, script URL, stale revision, JSON replacement and mismatched upload content. |
| Practice and search | Passed. Correct starter quiz answer, flashcard reveal and rating, command search and navigation to each main module. |
| Daily learning | Passed. Real save, reload, tree expansion, domain and nested additions, checkpoints, note autosave and reopening, resource creation, timer pause/resume/stop, completed revision and lab, plan preview, JSON download, light theme, 390 px mobile navigation. |
| Dependency advisory check | npm audit --omit=dev returned zero known vulnerabilities for the installed production dependencies. |
| Remote checks | Unverified. No connected deployment, test accounts, live bucket or production database was available. |

The edit and deletion checks used disposable workspaces. They covered cancellation, persistence through reload, grouped recovery, mobile list controls, table controls and the editor. The staging test is separate and requires STAGING_ORIGIN. See [acceptance](acceptance.md) for missing coverage and [deployment](deployment.md) for follow-up checks.

An initial browser run detected an HTTP 403 for a valid same-origin loopback write. The origin check now compares the actual Host header and request protocol with the browser Origin. The successful rerun covered both the valid case and a rejected foreign origin. Desktop and mobile screenshots were inspected. A Tailwind class collision on the progress circle was corrected.
