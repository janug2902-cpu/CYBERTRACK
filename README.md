# CyberTrack

CyberTrack helps you plan your cybersecurity studies, track hands-on labs and organize your career goals. Start with the 30-Day Foundations plan or explore 850 learning items across 22 domains. The workspace opens directly without a login.

[Run locally](#run-locally) · [Start studying](#start-studying) · [Edit and recover records](#edit-delete-and-recover-records) · [Feature matrix](docs/acceptance.md)

## Install the app and get reminders

Open [CyberTrack](https://cybertrackjg.vercel.app/) and select the **bell → Install app**. On iPhone or iPad, use Safari → Share → Add to Home Screen, then launch CyberTrack from its icon. Apple supports Web Push for Home Screen web apps from iOS and iPadOS 16.4.

1. Open the bell on each device, select **Enable**, allow notifications, then use **Send test**. Due items and finished study timers can alert you while the app is running. Browser suspension may delay these alerts.
2. For a check-in even when the app is closed, choose a time outside quiet hours and select **Set daily reminder**. The daily check-in replaces the open-app due alert. It uses your profile time zone. **Stop daily reminder** cancels it. **Turn off** disables both types on that device.
3. Tap a notification to open your reminders. Select an item to go to its original record.

The default Vercel workspace saves progress on this device. After the first online load, you can reopen it and study offline. Export a backup before clearing storage or switching browsers. The phone app may have its own storage.

Daily reminders use Vercel Queues and Web Push. The queue holds the device push endpoint, per-installation delivery keys and schedule. No task names or notes are sent. The operating system can delay or suppress delivery. Local file workspaces and optional cloud workspaces need a connection to save and only offer open-app alerts.

## Screenshots

The desktop dashboard shows today's tasks, study time, lab completions and progress by domain.

![CyberTrack desktop dashboard on day one of the 30-Day Foundations plan](docs/screenshots/overview.png)

On mobile, browse the curriculum, edit a resource or move it to the trash. You can restore deleted items in **Data Management**.

| Knowledge Tree | Learning Resources | Delete confirmation |
| :---: | :---: | :---: |
| ![Mobile Knowledge Tree with expandable domains](docs/screenshots/tree-mobile.png) | ![Mobile resource list with Edit and Delete buttons](docs/screenshots/resources-mobile.png) | ![Confirmation to move a resource to the trash](docs/screenshots/delete-confirmation-mobile.png) |

*These screenshots were captured from CyberTrack running locally with a fresh workspace.*

## Run locally

CyberTrack uses the Next.js App Router and strict TypeScript. On Vercel, progress and attachments are stored in the current browser using IndexedDB by default. Use Data Management to export a backup and save attachments separately before clearing site data or switching devices. Supabase is optional. See the [acceptance matrix](docs/acceptance.md) for tested workflows and limitations.

Use Node 22 (tested with 22.16.0) and npm. In PowerShell, from this repository, run the following.

```powershell
npm ci
npm run dev
```

Open [the workspace](http://127.0.0.1:3000). CyberTrack opens directly. The default stores one personal workspace in `.local/workspace.json` with attachments in `.local/files`. Both `npm run dev` and `npm start` bind to this computer. For production mode run `npm run build` before `npm start`. All browsers that reach this server can view and edit the same data. Do not expose it through port forwarding. See [Deployment](docs/deployment.md) for optional cloud guest storage.

## Start studying

1. Open the dashboard. Edit Settings to personalize it.
2. Start with the 30-Day Foundations plan. Use Study Planner → Edit plan and Preview schedule after changing availability. Applying the preview replaces unfinished tasks for the selected plan after confirmation.
3. In Knowledge Tree, expand a category and domain, or search a concept. Select a title to edit it. Drag the handle to a title to nest it or to an adjacent row to reorder it. The parent chooser is the keyboard alternative. Select multiple items for bulk changes.
4. Mark a topic complete to schedule a review. Mark separate checkpoints for reading, practice and recall. Use Study Activity for manual time, or start a timer.
5. Use Ctrl/Cmd + K for commands and search. Use Data Management before large changes. An exported JSON file contains private records. Protect it accordingly.

## Edit, delete and recover records

Choose **Edit** (pencil) beside a record, update its fields and choose **Save changes**. On compact screens and dashboard rows the icons remain visible without text. Use **Delete** (trash can) to review the affected records before confirming **Move to trash**. The knowledge tree also supports selecting multiple rows and choosing **Delete selected**.

Deleting a parent includes its active descendants. Deleting a plan includes its tasks. Independently linked notes and resources remain available. Open **Data Management → Archive & trash** to restore a group together. Items deleted separately stay in their own recovery groups. Edit your personal profile in Settings.

## Maintain and extend

- Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and `npm run e2e`. On Windows the browser tests use Chrome. On Linux run `npx playwright install --with-deps chromium` first. Use a clean checkout with no cloud keys for the browser suite. Each run sets a unique header for a disposable local file.
- Run `npm run format` before review. The GitHub workflow also checks production dependency advisories and runs a secrets scan.
- Edit [curriculum.md](data/curriculum.md), [links.json](data/links.json) and [seed.ts](lib/seed.ts) for new workspaces. The versioned template is kept in the repository. The first visit creates one owner-specific copy. Changing the template does not rewrite existing workspaces. Keep numbered domains and directory indices stable or update their mappings in the seed and planner.
- Add validated record types in [model.ts](lib/model.ts), field definitions in [fields.ts](lib/fields.ts) and appropriate interaction logic in the module. Add a new versioned SQL migration for relational changes. Never edit a migration already applied to a shared database.
- Local saves use an atomic file replacement. Hosted saves use a private SQL transaction. A conflict asks you to refresh. Copy any unsaved text first. Background editing and offline merging are unsupported.

## Delivery

[Architecture](docs/architecture.md) · [Design system](docs/design.md) · [Deployment and recovery](docs/deployment.md) · [Security](docs/security.md) · [Test report](docs/test-report.md) · [Feature matrix](docs/acceptance.md) · [Database migrations](supabase/migrations)
