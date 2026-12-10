# To-Do Tracker: test report (v2 features and v1 checklist)

## Summary

- **Checklist items:** 54 total. **PASS 47, FAIL 1, NOT RUN 6.**
- **Automated page (`tests.html`):** 76 checks run over http. **73 pass, 3 fail.** All 3 failures have one cause: the focus bug (FAIL 1 below).
- **FAIL:** keyboard focus is lost after a row re-renders (index.html lines 1260-1262). Delete via keyboard does not move focus to the next row, Space does not keep focus on the toggled row, and Backspace on the last row does not focus the previous row.
- **NOT RUN:** the Esc-closes-help-dialog key, the three service-worker and Install items (the Browser pane would not register `sw.js`, and no install prompt fires there), the system dark/light follow, and the visual check of both themes.
- **How the run was done:** `python` on PATH is the Microsoft Store stub, so I served the folder with a small PowerShell HTTP server on localhost:8765 (stopped afterwards). I ran `tests.html` in the built-in Browser pane. Storage and `index.html` were both reached through the same origin.

## Automated test page (tests.html)

Run: `python -m http.server 8000` (or any static server) in the ToDo folder, then open `http://localhost:8000/tests.html` and click **Run tests**. Under `file://` the page refuses to run and changes nothing.

Result of the last run in the pane: `Passed 73, failed 3, total 76.` The 3 failures:

1. Keyboard > Delete removes the focused row, shows the undo toast, and focuses the next row: `focus moved to next row: expected "c", got null`
2. Keyboard > Backspace on the last row focuses the previous row: `previous row focused: expected "a", got null`
3. Keyboard > Focus stays on the same task after a render (Space): `focus kept on b: expected "b", got null`

The page restores the user's `todos.v1`, `todos.notified.v1`, and `todos.theme.v1` after each run. It also restores them on the next page load if a run was interrupted.

## FAIL details

**F1. Focus is dropped when a row is re-rendered (index.html 1258-1262, with 1271-1278).**
- `focusout` on the document clears `focusedTaskId` when `!event.relatedTarget && event.target.isConnected`.
- Chrome fires `focusout` on the focused row while `render()` clears the list (`innerHTML = ""`, lines 907-911). The row is still connected at that moment, and `relatedTarget` is null, so the handler sets `focusedTaskId = null`. Confirmed by a capture listener: the event fired with `target = b`, `connected = true`, `related = null`, and afterwards `focusedTaskId` was `null` and focus was on `body`.
- `restoreRowFocus()` then has nothing to restore. Affects 11.2 Delete (line 168), and the Space and Backspace focus rules in 11.2.
- Suggested fix: add a flag that is set while render() clears the lists and make the handler ignore focusout while it is set. For example, `let rendering = false;` set to `true` at the start of `render()` and back to `false` after `restoreRowFocus()`, and in the handler `if (rendering) return;` before the existing check.

**Observation (not a checklist FAIL).** A `<dialog>`'s `close` event did not fire in the Browser pane, even for a plain dialog on the test page itself. The app clears `pendingImport` only in that listener (line 1139). In that environment a pending import is kept after Cancel. The next file pick overwrites it and it is never applied without a new click, so no data is affected. Worth checking in a real Chrome.

## Checklist results

### 11.1 Undo (index.html 759-787, 937-989)

| Item | Result | Evidence |
|---|---|---|
| Delete middle task, Undo restores place, persists after reload | PASS | Test "Delete a middle task..." (tasks splice back at saved index, line 971) |
| Check, toast "Marked completed.", Undo returns to In Progress | PASS | Test; toggleTask line 773 |
| Toast hides on its own after ~5 s | PASS | Test (5.6 s wait); UNDO_MS line 937, timer 946 |
| Second action replaces toast; earlier cannot be undone | PASS | Test; showToast overwrites lastAction line 942 |
| After reload no toast and no undo | PASS | Test; lastAction is in memory only (line 938) |

### 11.2 Keyboard shortcuts (index.html 1248-1367, 576-588)

| Item | Result | Evidence |
|---|---|---|
| N focuses add box, no "n" typed; / focuses search, no "/" typed | PASS | Tests; keydown lines 1328-1337 call preventDefault |
| J/K and arrows move through rows in order; hidden sections skipped | PASS | Test; visibleRows line 1265; In Progress tab test |
| Space toggles focused row once; Space on checkbox toggles once | PASS | Tests; Space only on row itself, line 1358. Checkbox case: keydown ignored, one click toggles once |
| Delete removes focused row and shows undo toast; Backspace in add box still edits | FAIL | Toast and removal PASS. Focus to next row FAILS, see F1. Backspace in add box PASS |
| Arrow keys in a priority select change option, not row | PASS | Test; isEditable line 1284. The native option change itself is not simulated |
| ? opens dialog; Esc closes it and focus returns | NOT RUN | ? opens PASS; Close button closes and returns focus to row PASS (test). Esc is native dialog behavior and needs a real key press |
| Ctrl+N and Ctrl+F still act as browser shortcuts | PASS | Test for Ctrl+N (not prevented); Ctrl/Meta/Alt return early at line 1322 covers Ctrl+F by code |

### 11.3 Backup (index.html 991-1141, 640-662)

| Item | Result | Evidence |
|---|---|---|
| Export downloads todo-backup-YYYY-MM-DD.json with app, version 2, exportedAt, tasks; works from file:// | PASS | Test (file name and shape); exportBackup 1018-1034 uses Blob and anchor only. file:// runtime not run |
| Replace all into empty list restores every field | PASS | Test; confirm text and fields checked |
| Merge adds only new ids; merging same file again adds nothing | PASS | Test ("Imported 0 tasks, skipped 3.") |
| One task missing id and one with empty text shows "skipped 2" | PASS | Test; importableTask 1037-1043 |
| {"foo":1} and plain text show matching rejection, change nothing | PASS | Test (6 invalid files); messages lines 1064-1074 |
| Cancel at either step changes nothing | PASS | Test (Cancel leaves storage unchanged; declined confirm leaves tasks unchanged) |

### 11.4 Recurring tasks (index.html 689-755, 766-771, 843-895)

| Item | Result | Evidence |
|---|---|---|
| Daily due 2026-12-10 checked: original Completed, no label; successor due 12-11, labeled | PASS | Test (frozen clock 2026-12-10) |
| Weekdays due Fri 2026-12-11: successor Mon 2026-12-14 | PASS | Test; stepDay 714-718 |
| Monthly due 2027-01-31: successor 2027-02-28 | PASS | Test; stepDay 710-713 |
| Weekly due 2026-12-10: successor 2026-12-17 | PASS | Test |
| No deadline: successor due tomorrow | PASS | Test |
| Check then Undo leaves one task, no duplicate | PASS | Test; undoLast 975-979 |
| Deleting open recurring task creates no successor | PASS | Test; deleteTask has no successor logic |
| Successor copies text and priority; repeat and label survive reload and export | PASS | Tests (successor fields; reload check). Export includes repeat (export test) |
| Old data without repeat loads with no label | PASS | Test |

### 11.5 PWA (manifest.json, sw.js, icon.svg, index.html 6, 516, 1428-1474)

| Item | Result | Evidence |
|---|---|---|
| file://: no console errors, no manifest or SW requests, no Install button | PASS (code) | Guard `location.protocol` line 1428; install button `hidden` line 516. Runtime file:// not run |
| Served over http: manifest shows with no errors, SW activated | NOT RUN | Manifest verified: link present, fetch 200, fields correct. SW registration failed in the pane ("unknown error when fetching the script"), though `sw.js` fetches as 200 text/javascript. Likely the pane or my test server, not the app |
| Server stopped, reload still loads app and tasks | NOT RUN | Depends on SW activation above |
| Chrome or Edge: Install button appears and installs | NOT RUN | No `beforeinstallprompt` in the pane. Code path: handler lines 1450-1454, click 1456-1468, appinstalled 1470-1473 |
| After index.html edit with CACHE bump, old cache deleted on activate | PASS (code) | sw.js `activate` handler deletes `todos-shell-*` keys other than CACHE |

### v1 checklist (PLAN.md section 7)

| Item | Result | Evidence |
|---|---|---|
| Add a task with each priority; persists after reload | PASS | Test (High, persists and shows after reload); add form line 1395 uses the selected priority |
| Empty or whitespace-only input rejected | PASS | Test; line 1390 |
| Change priority; persists and re-sorts within section | PASS | Test; sortTasks 733-738 |
| Check moves task to Completed and it stays | PASS | Test |
| Uncheck returns it to In Progress | PASS | Test |
| All shows In Progress above Completed | PASS | Section order in DOM, lines 548 and 554 |
| In Progress and Completed tabs filter correctly | PASS | Test (section hidden classes, line 920-921) |
| Delete, and it stays deleted after reload | PASS | Test |
| Old-format tasks (no priority) load as Medium | PASS | Test; normalizeTask line 646 |
| Corrupted localStorage doesn't crash | PASS | Test; loadTasks catch line 659 |
| Long text wraps; layout holds at narrow width | PASS | Browser pane at 375 px: long text wraps, controls stay visible (screenshot) |
| Search filters both sections; Escape clears; "No matching tasks" shows | PASS | Tests; search 1378-1381, Escape 1310-1317, empty texts 915-916 |
| Search does not change stored tasks | PASS | Test (storage string unchanged) |
| Add a task with deadline; persists; shows in row | PASS | Test |
| Change or clear deadline from row; × removes it | PASS | Test |
| Overdue and due-today open tasks in "Needs attention"; completed or no-deadline not | PASS | Test; checkDeadlines/renderReminders 1169-1190 |
| Overdue red, due today amber; completed no deadline color | PASS | Test (classes); CSS 243-244 |
| Enable notifications; one notification per deadline, not repeated after reload | PASS (logic) | Test with stubbed Notification; notifyDue 1203-1221. The Enable button and the real permission prompt were not exercised |
| Tasks saved without `due` load with no deadline | PASS | Test; normalizeTask line 647 |
| Theme button switches light and dark; choice persists after reload | PASS | Browser pane: light to dark, saved to `todos.theme.v1`, still dark after reload |
| With no saved theme, page follows system dark or light | NOT RUN | Code: init script lines 14-15 use prefers-color-scheme. Not exercised in the pane |
| Text, borders, priority and deadline colors readable in both themes | NOT RUN | Visual check needed; only the light theme and the narrow layout were viewed |

## How to run the test page

1. Open PowerShell in `C:\Users\taych\Downloads\CCC_Class\ToDo`.
2. Run `python -m http.server 8000` (Python must be a real install, not the Store stub). Any static server on the folder works.
3. Open `http://localhost:8000/tests.html` and click **Run tests**. It takes about 20 seconds.
4. Your tasks are backed up and restored automatically. Do not add tasks in another tab on the same port during the run.
