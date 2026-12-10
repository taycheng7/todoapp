# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A browser-based To-Do Tracker. The app is still `index.html` (inline CSS and JavaScript), and it still works when opened directly from `file://`. The folder also holds `manifest.json`, `sw.js`, and `icon.svg` (the installable, offline app shell, used over http or https only) and `tests.html` (the automated check page). `PLAN.md` is the spec: sections 1 to 10 are v1, and section 11 is the v2 spec (undo, keyboard shortcuts, backup, recurring tasks, PWA). Read the relevant section before changing behavior.

## Commands

There is no build step, package manager, linter, or test runner beyond the test page. Nothing to install.

- **Run:** open `index.html` directly in a browser (double-click, or `start index.html` in PowerShell). No server, no internet needed.
- **Test:** run `python -m http.server 8000` in this folder (a real Python install, not the Store stub), then open `http://localhost:8000/tests.html` and click **Run tests**. The page refuses to run from `file://`. Also verify manually against the checklists in `PLAN.md` section 7 and the acceptance lists in section 11.
- **Reset state while testing:** in the browser console, `localStorage.removeItem("todos.v1")`, then reload. The other keys are `todos.notified.v1` and `todos.theme.v1`.

This folder is a git repository (branch `main`). Commit working changes with clear messages. Git for Windows is installed at `C:\Program Files\Git\cmd\git.exe`; the `git` command is on PATH after a terminal restart.

## Architecture

Everything lives in the `<script>` blocks of `index.html`. The first script is the app. The second, at the end of the file, is the PWA block.

- **State:** a single in-memory array `tasks`, persisted as JSON under `todos.v1`. Two other keys: `todos.notified.v1` (notification bookkeeping, task id to the deadline already notified) and `todos.theme.v1` (`"light"` or `"dark"`; absent means follow the system setting).
- **Validation and migration:** `normalizeTask()` is the one shared validator. `loadTasks()` and import both use it. It defaults a missing or unknown `priority` to `"medium"`, a missing or invalid `due` to `null`, and a missing or unknown `repeat` to `null`. Keep that migration path working when changing the data shape. Import adds stricter checks on top (text non-empty after trim, at most 200 characters, duplicate ids skipped).
- **Mutation pattern:** every change follows the same sequence: mutate `tasks` (or the task object), call `saveTasks()`, then call `render()`. `render()` rebuilds both lists from scratch with `innerHTML = ""`, so event handlers are attached per render in `buildRow()`. Do not hold references to row elements across renders. Keyboard focus is tracked by task id (`focusedTaskId`) and restored after render.
- **Views:** `currentView` (`all` | `inprogress` | `completed`) controls only which section gets the `hidden` class. Both sections are always rendered; tabs never change the data.
- **Ordering:** `sortTasks()` sorts by priority rank (`PRIORITIES` table: high < medium < low), then by `createdAt` ascending. Changing a priority re-sorts within its section.
- **Status:** `done` is the only status field. The checkbox and the Space shortcut both go through `toggleTask()`. A completed task stays in the list under the Completed section.
- **Recurring tasks:** `repeat` is `null`, `"daily"`, `"weekdays"`, `"weekly"`, or `"monthly"`. When a repeating task is completed, `toggleTask()` clears its `repeat`, and `makeSuccessor()` adds a new open task with the same text and priority and `due = nextDue(...)`. `nextDue()` and `stepDay()` do date math in UTC on `"YYYY-MM-DD"` strings and step forward until the date is today or later. Monthly keeps the day of the month, clamped to the month's last day; the original day is not stored (known limit, see `PLAN.md` 11.4).
- **Undo:** `lastAction` is in memory only, holding a copy of the task, its index, and any spawned successor id. `toggleTask()` and `deleteTask()` set it through `showToast()`. Any other data change (add, priority, deadline, repeat, import) calls `forgetUndo()`. `undoLast()` restores the exact previous state.
- **Keyboard:** one `keydown` handler on `document`. It does nothing while a `<dialog>` is open or while focus is in a text, date, select, or textarea field, and it ignores Ctrl, Alt, and Meta combinations. Space and Delete act only when the row `li` itself is focused. `render()` sets a `rendering` flag so the `focusout` handler does not forget the focused row while its node is being removed.
- **Backup:** `exportBackup()` builds a Blob with `app: "todo-tracker"`, `version: 2`, `exportedAt`, and `tasks`, and downloads it through a temporary `<a download>`. `handleImportFile()` validates the file and opens `#import-dialog`. `applyImport()` does Replace (with a `confirm()`) or Merge.
- **Views and dialogs:** the help dialog (`#help-dialog`) and import dialog (`#import-dialog`) are native `<dialog>` elements opened with `showModal()`.
- **PWA block (second script):** wrapped in `if (location.protocol === "http:" || location.protocol === "https:")`. Only then does it add the manifest and icon `<link>` tags, register `sw.js`, and wire the `#install-btn` (`beforeinstallprompt`, `appinstalled`). On `file://` none of this runs.
- **Security rule:** task text is always inserted with `textContent`, never `innerHTML`. The list containers use `innerHTML = ""` only to clear them.

## Conventions

- Keep it dependency-free. Do not add a build step, framework, or external asset without the user asking for it; `PLAN.md` explicitly rules this out.
- **SERVICE WORKER RULE:** any change to `index.html`, `manifest.json`, or `icon.svg` requires bumping the `CACHE` name in `sw.js` (currently `todos-shell-v3`). Otherwise installed users keep getting the old cached copy, because the service worker serves cache first.
- Priority styling uses the `priority-high | priority-medium | priority-low` classes on `<select>` elements; keep the CSS and the `PRIORITIES` keys in sync.
- The text input is capped at `maxlength="200"` in the HTML. `loadTasks()` (via `normalizeTask()`) does not re-check length on load; import does.
- Use the v2 spec in `PLAN.md` section 11 for new features, and keep every v1 checklist item in section 7 passing.
