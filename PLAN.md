# To-Do Tracker: Implementation Plan

## 1. Goal
A simple personal page to track tasks, their priority, and their status. It runs in a browser, needs no install or server, and keeps tasks between visits.

## 2. Scope

**Version 1 (in scope):**
- Add a task with a priority: Low, Medium, or High (default Medium)
- Change a task's priority from its row
- Track each task's status: In Progress or Completed (click the checkbox to switch)
- Completed tasks stay in the list, in a Completed section below the open tasks
- Three views, selected by tabs: All, In Progress, Completed
- Delete a task
- Save automatically to `localStorage` and restore on page load
- Search tasks by text (filters both sections; Escape clears)
- Optional deadline per task (date), set when adding or changed from its row; clearable
- Overdue and due-today tasks are flagged in their row and listed in a "Needs attention" panel
- Browser notifications for overdue and due-today tasks (opt-in via "Enable notifications"; fires once per task per deadline while the page is open)
- Light and dark theme, switched with a sun/moon icon button in the header (moon to go dark, sun to go light). Until the user picks one, the page follows the system setting. The choice is saved under `todos.theme.v1`.

**Out of scope for v1:**
- Editing task text
- Counts beyond section headings (section headings do show counts, which is the limit)

**Added in v2 (section 11):** export and import of a backup file, recurring tasks, keyboard shortcuts, undo, and an installable offline app.
- Clear completed
- Tags
- Export and import
- Sync across devices or accounts

## 3. Technology
- **HTML5**, **CSS3**, and **vanilla JavaScript** (no frameworks, no build step, no dependencies)
- **Storage:** browser `localStorage`
- **Deliverable:** one file, `index.html`, in this folder (v2 adds `manifest.json`, `sw.js`, and `icon.svg`; see section 11.5)

## 4. Data model

Each task is an object:

| Field       | Type    | Notes                                   |
|-------------|---------|-----------------------------------------|
| `id`        | string  | Unique, from `crypto.randomUUID()` or `Date.now()` |
| `text`      | string  | Trimmed, non-empty, length limited      |
| `priority`  | string  | `"low"`, `"medium"`, or `"high"`; default `"medium"` |
| `due`       | string or null | Deadline as local `"YYYY-MM-DD"`; `null` = no deadline |
| `done`      | boolean | `false` = In Progress, `true` = Completed |
| `createdAt` | number  | Timestamp, used for ordering            |

The list is stored as a JSON array under one key, `todos.v1`. Tasks saved before priority existed load with priority `"medium"`. Tasks saved before deadlines existed load with `due: null`.

Notification bookkeeping is stored separately under `todos.notified.v1`: an object mapping task id to the deadline it was already notified for. It is rebuilt on each check, so it only holds tasks that are currently overdue or due today.

## 5. UI layout
- **Header:** app title
- **Tabs:** All | In Progress | Completed (the selected tab is highlighted)
- **Header:** app title, plus an "Enable notifications" button (hidden if the browser has no Notification support; disabled once granted or blocked)
- **Attention panel:** shown only when there are overdue or due-today open tasks; lists them, overdue first
- **Input row:** text field, optional deadline date, priority selector (default Medium), and "Add" button (Enter also adds)
- **Search:** text field below the tabs; filters both sections by task text, case-insensitive
- **All view:** two sections, "In Progress" first, then "Completed" below it
- **In Progress view:** only open tasks
- **Completed view:** only done tasks
- **Rows:** status checkbox, task text, deadline date input (with a × to clear), priority selector, Delete button. Completed text is struck through. Open tasks due today show amber, overdue show red.
- **Sort within a section:** High, then Medium, then Low; ties by oldest first
- **Empty states:** a short message in each empty section

## 6. Build steps

1. **Data.** Add `priority` to tasks. Default missing priorities to Medium when loading.
2. **Add form.** Add the priority selector next to the input.
3. **Row controls.** Add a priority selector to each row. Changing it saves and re-renders.
4. **Sections.** Split tasks into In Progress and Completed, and sort each by priority.
5. **Tabs.** Add the three tabs and show only the sections each one needs.
6. **Status.** The checkbox moves a task between In Progress and Completed. Completed tasks stay in the list.
7. **Delete.** Remove the task, then save and re-render.
8. **Styling.** Priority colors, section headings, tabs, and a layout that works on a narrow window.
9. **Testing** (see section 7).

## 7. Test checklist

- [ ] Add a task with each priority; it persists after reload
- [ ] Empty or whitespace-only input is rejected
- [ ] Change a task's priority; it persists and re-sorts within its section
- [ ] Check a task; it moves to the Completed section and stays visible
- [ ] Uncheck a completed task; it returns to In Progress
- [ ] All shows In Progress above Completed
- [ ] In Progress tab shows only open tasks; Completed tab shows only done tasks
- [ ] Delete a task; it stays deleted after reload
- [ ] Tasks saved in the old format (no priority) load as Medium
- [ ] Corrupted `localStorage` value doesn't crash the page
- [ ] Long task text wraps; the layout holds at a narrow window width
- [ ] Search filters both sections by text; Escape clears; "No matching tasks" shows when nothing matches
- [ ] Search does not change the stored tasks
- [ ] Add a task with a deadline; it persists after reload and shows in the row
- [ ] Change or clear a task's deadline from its row; the × removes it
- [ ] Overdue and due-today open tasks appear in the "Needs attention" panel; completed or deadline-free tasks do not
- [ ] Overdue shows red and due today shows amber in the row; completed tasks show no deadline color
- [ ] Enable notifications, then a due or overdue task fires one notification; it does not repeat on reload for the same deadline
- [ ] Tasks saved without `due` load with no deadline
- [ ] Theme button switches light and dark; the choice persists after reload
- [ ] With no saved theme, the page follows the system dark or light setting
- [ ] Text, borders, and priority and deadline colors stay readable in both themes

## 8. Acceptance criteria for v1
- All checklist items pass
- Opening the file in a browser works with no server and no internet connection
- No console errors during normal use

## 9. Risks and limits

| Risk | Mitigation |
|------|------------|
| Data is tied to one browser on one computer | Noted; export/import is a possible later addition |
| Clearing browser data deletes tasks | Noted; same as above |
| Task text containing HTML could break the page | Insert text with `textContent`, never `innerHTML` |

## 10. Later ideas (not planned)
- Editing task text
- Tags
- Notifications when the page is closed (needs a server or service worker)

## 11. Version 2 features

Version 2 extends v1. Every v1 checklist item in section 7 must still pass after each step. Build in the order in 11.6.

### 11.1 Undo
**Behavior:** After a delete or a completion toggle, a toast appears at bottom center for about 5 seconds: "Task deleted." or "Marked completed." (or "Marked in progress." when unchecked), with an **Undo** button. Undo restores the exact previous state, including the task's position in `tasks`. Only the latest action is undoable; a new action replaces the toast.

**Data:** No stored fields. In memory only: `lastAction = { kind: "delete" | "toggle", task (copy before the change), index (position in tasks), spawnedId (recurring successor id or null) }`. Lost on reload.

**UI:** `<div id="toast" role="status" aria-live="polite" class="hidden">` fixed at bottom center, with a text span and an Undo button.

**Edge cases:**
- While Undo has keyboard focus, the toast stays until Undo is pressed or focus leaves it.
- Delete under an active search: restore uses the full `tasks` index, so position is correct.
- Undoing a toggle on a recurring task also removes the spawned successor and restores the original `done` and `repeat` (see 11.4).
- Undo does not create an undo entry.

**Acceptance:**
- [ ] Delete a task in the middle of its section; Undo returns it to the same place, and it persists after reload
- [ ] Check a task; toast says "Marked completed."; Undo returns it to In Progress
- [ ] Toast hides on its own after about 5 seconds
- [ ] A second action replaces the toast; the earlier action can no longer be undone
- [ ] After a reload, no toast and no undo

### 11.2 Keyboard shortcuts
**Keys:**
- `N`: focus the add text box
- `/`: focus the search box
- `Esc`: close the help dialog if open; else if in search, clear it (if not empty) and blur; else blur any focused field
- `↓` or `J`: focus the next visible row. `↑` or `K`: the previous one. Order is In Progress then Completed; hidden sections are skipped. With no row focused, `↓` focuses the first row and `↑` the last.
- `Space`: toggle the focused row's completion
- `Delete` or `Backspace`: delete the focused row (uses the undo toast)
- `?`: open the help dialog

**Rules:**
- No shortcut fires while focus is in a text, search, date, select, or textarea field. Ctrl, Meta, and Alt combinations are ignored so browser shortcuts still work.
- `Space` and `Delete`/`Backspace` act only when the row `li` itself has focus, not a control inside it. Space on a checkbox or button keeps its native behavior (one toggle, not two).
- Rows get `tabindex="-1"` and `data-task-id`. Focus is kept by id across renders: store the id on `focusin`, and restore it after `render()` if the row still exists.
- After deleting the focused row, focus goes to the next row, else the previous, else the add box.
- `N`, `/`, `?`, arrows, and `Space` call `preventDefault()` when they act, so the key is not typed or scrolled.

**Help dialog:** native `<dialog id="help-dialog">` opened with `showModal()`, titled "Keyboard shortcuts", listing the keys above, with a Close button. Focus returns to the previous element on close. Only Esc works while it is open.

**Acceptance:**
- [ ] `N` focuses the add box and does not type an "n"; `/` focuses search and does not type a "/"
- [ ] `J`/`K` and arrows move focus through rows in order; on the In Progress tab only open rows are reached
- [ ] `Space` toggles the focused row once; `Space` on the checkbox toggles it once
- [ ] `Delete` removes the focused row and shows the undo toast; `Backspace` in the add box still edits text
- [ ] Arrow keys inside a priority select change the option, not the focused row
- [ ] `?` opens the dialog; `Esc` closes it and focus returns to where it was
- [ ] `Ctrl+N` and `Ctrl+F` still act as browser shortcuts

### 11.3 Backup (export and import)
**Export** (header button "Export"): downloads `todo-backup-YYYY-MM-DD.json` (local date) with all tasks, not just the search result. Uses a Blob and a temporary `<a download>`, so it works from `file://`.

**File format:**
```
{ "app": "todo-tracker", "version": 2, "exportedAt": "2026-12-10T09:00:00.000Z", "tasks": [ ...task objects... ] }
```

**Import** (header button "Import"): opens a file picker (JSON only; reject files over 5 MB). The app reads the file and shows "Found N tasks: X can be imported, Y skipped." Then the user picks **Replace all**, **Merge**, or **Cancel** in a native `<dialog id="import-dialog">`. Apply is disabled when X is 0.
- **File-level rejects** (no changes made): invalid JSON, "This file is not valid JSON."; missing `app: "todo-tracker"` or no `tasks` array, "This file is not a To-Do Tracker backup."; `version` above 2, "This backup was made by a newer version of the app."
- **Per task:** `normalizeTask()` is a new shared function. It applies the `loadTasks()` rules (id string, text string, done boolean, createdAt number) and its normalization (priority, due, repeat). Import also requires text that is non-empty after trim and at most 200 characters, since file contents are untrusted. Duplicate ids inside the file count as skipped. `loadTasks()` uses the same function, so the migration path stays in one place.
- **Replace all:** confirm first: "Replace your N current tasks with X imported tasks? This cannot be undone." Then set `tasks` to the imported list. Not recorded in Undo.
- **Merge:** append imported tasks whose id is not already present. Message: "Imported X tasks, skipped Y."
- Reset the file input's value after each pick so the same file can be chosen again.

**Edge cases:** An empty task list still exports. Imported tasks keep their `id` and `createdAt`, so merging the same backup twice adds nothing. A missing priority imports as Medium and a missing `due` as no deadline.

**Acceptance:**
- [ ] Export downloads `todo-backup-YYYY-MM-DD.json` with `app`, `version` 2, `exportedAt`, and `tasks`; works from `file://`
- [ ] Replace all into an empty list restores every field, including priority, due, and repeat
- [ ] Merge adds only new ids; merging the same file again adds nothing
- [ ] A file with one task missing `id` and one with empty text shows "skipped 2" in the count
- [ ] `{"foo":1}` and a plain text file show the matching rejection message and change nothing
- [ ] Cancel at either step changes nothing

### 11.4 Recurring tasks
**Data:** new field `repeat`: `null` | `"daily"` | `"weekdays"` | `"weekly"` | `"monthly"`. Default `null`. Missing or unknown values load as `null`. Included in export.

**UI:**
- A repeat select on each row, after the deadline group and before priority. Options: "No repeat", "Daily", "Weekdays", "Weekly", "Monthly". Changing it saves and re-renders; it creates nothing by itself.
- A repeating open row shows a small muted label after the task text: "↻ Daily", "↻ Weekdays", "↻ Weekly", "↻ Monthly".

**Completion behavior** (when `done` goes false to true on a task with a `repeat`):
1. The task becomes `done: true` and its `repeat` is set to `null`. It stays in Completed as the record of that occurrence, with no label.
2. A new task is created: same `text`, `priority`, and `repeat` (the old value); new `id`; `done: false`; `createdAt: Date.now()` (so it sorts after existing tasks of its priority); `due` = `nextDue(old due, repeat)`, or `nextDue(today, repeat)` if there was no deadline.
3. The new task appears in In Progress. All changes are saved, then one `render()`.

Unchecking a completed occurrence only reopens it; the successor is not removed. Deleting an open recurring task ends the series.

**`nextDue(dueStr, repeat)`:** date-only math in UTC (no DST drift); returns "YYYY-MM-DD".
- daily: +1 day. weekly: +7 days.
- weekdays: +1 day, then keep adding a day while the result is Saturday or Sunday (Friday goes to Monday).
- monthly: same day of month in the next month; if that month is shorter, use its last day (Jan 31 to Feb 28 or 29). Known limit: the original day is not stored, so Feb 28 goes to Mar 28, not Mar 31. Store a `repeatDay` field if this matters.
- Catch-up (recommended, not in the original request): if the result is still before today, keep stepping until it is today or later, so completing an old task creates one successor that is not already overdue. Reply if you want strict one-step instead.

**Acceptance:**
- [ ] Daily, due 2026-12-10, checked: original is in Completed with no label and due 2026-12-10; new task is in In Progress, due 2026-12-11, labeled "↻ Daily"
- [ ] Weekdays, due Friday 2026-12-11: successor due Monday 2026-12-14
- [ ] Monthly, due 2027-01-31: successor due 2027-02-28
- [ ] Weekly, due 2026-12-10: successor due 2026-12-17
- [ ] Recurring task with no deadline: successor due tomorrow (daily)
- [ ] Check then Undo leaves one task (the original, open, with its repeat); no duplicate
- [ ] Deleting a recurring open task creates no successor
- [ ] Successor copies text and priority; repeat and label survive reload and export
- [ ] Old data without `repeat` loads with no label

### 11.5 Installable offline app (PWA)
**New files** (next to `index.html`):
- `manifest.json`: name "To-Do Tracker", short_name "Todos", start_url and scope "./", display "standalone", theme_color "#4a7dff", background_color "#f4f5f7", one icon `icon.svg` (sizes "any", type "image/svg+xml").
- `sw.js`: cache-first app shell. Constant `CACHE = "todos-shell-v2"`. Precache `./`, `./index.html`, `./manifest.json`, `./icon.svg`. On activate, delete other `todos-shell-*` caches. Fetch handles same-origin GET only: serve from cache, otherwise fetch and store a copy; if offline for a navigation, serve cached `./index.html`.
- `icon.svg`: a simple checkbox mark in the accent color.

**index.html changes:**
- Created in JavaScript only when `location.protocol` is `http:` or `https:`: the manifest and icon `<link>` tags, and `navigator.serviceWorker.register("sw.js")`. On `file://` none of these run, so no extra requests are made and the app works as before. Static `<meta name="theme-color">` may stay in the head.
- Install button `#install-btn` in the header, hidden by default. On `beforeinstallprompt`: `preventDefault()`, store the event, show the button. On click: call `prompt()`, await `userChoice`, then hide the button and clear the stored event. Hide it on `appinstalled`.

**Cache rule:** any change to `index.html`, `manifest.json`, or `icon.svg` must bump `CACHE` in `sw.js` (v2 to v3). Otherwise cache-first keeps serving the old copy.

**Honest limits:**
- The Install prompt exists only in Chromium browsers (Chrome, Edge) on desktop and Android. Safari and Firefox have no prompt, so the button stays hidden there; users can add the app from the browser menu.
- Offline use starts after the first visit over http or https. `file://` has no service worker.
- Notifications when the page is closed need a server push and remain out of scope (kept in section 10). The service worker does not check deadlines or show notifications; deadline notifications fire only while the page is open.
- Data lives in `localStorage` per origin. The installed app, a browser tab, and `file://` each have their own data. Use Export before moving between them.

**Acceptance:**
- [ ] Double-click open (`file://`): no console errors, no manifest or service worker requests, no Install button; all v1 checks pass
- [ ] Served over http: the Application panel shows the manifest with no errors and the service worker activated
- [ ] With the server stopped, a reload still loads the app and its tasks
- [ ] In Chrome or Edge the Install button appears; clicking it installs the app and hides the button
- [ ] After an `index.html` edit with a `CACHE` bump, the old cache is deleted on activate

### 11.6 Build order and file changes
1. **Undo:** `index.html` only (toast markup and CSS, `lastAction`, delete and toggle handlers).
2. **Keyboard:** `index.html` only (row `tabindex` and `data-task-id`, one document `keydown` handler, help dialog). Needs step 1 for Delete.
3. **Backup:** `index.html` only (Export and Import buttons, import dialog, `normalizeTask()` shared with `loadTasks()`).
4. **Recurring:** `index.html` only (`repeat` in `normalizeTask()`, select and label in `buildRow()`, completion logic, `nextDue()`, CSS). Needs steps 1 and 3.
5. **PWA:** new `manifest.json`, `sw.js`, `icon.svg`; `index.html` (JavaScript-added links, service worker registration, Install button).

After each step, run the section 7 v1 checklist and that step's acceptance tests.

### 11.7 Changes to existing sections
- Section 3 (Deliverable): v2 adds `manifest.json`, `sw.js`, and `icon.svg` beside `index.html` (see 11.5).
- Section 10 (Later ideas): "Export and import as JSON" is now planned in 11.3, so it was removed from that list.
- Section 4 (Data model): extended with `repeat` in 11.4. The table itself is unchanged.
- `CLAUDE.md` still says the app is one file; update it after step 5.
