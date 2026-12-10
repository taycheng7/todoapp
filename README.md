# To-Do Tracker

A simple to-do list that runs in your browser. Add tasks with a priority and an optional deadline, check them off, and search them. Your tasks are saved in the browser, so they are still there after you reload.

The whole app is one page, `index.html`. There is nothing to install and no account to make.

## Opening the app

1. Open the `ToDo` folder.
2. Double-click `index.html`.

It opens in your default browser and works with no internet connection. You can also drag the file into a browser window.

## Features

### Tasks

- **Add a task** by typing in the top box and pressing Enter or clicking **Add**. Blank tasks are rejected. A task can be up to 200 characters.
- **Priority:** Low, Medium (the default), or High. Change it from the row's priority selector. Within each section, tasks sort High, then Medium, then Low, and ties go to the oldest first.
- **Complete or reopen:** click a task's checkbox. Completed tasks move to the **Completed** section and stay in the list.
- **Delete:** click **Delete** on the row.
- **Tabs:** **All** shows both sections, **In Progress** shows open tasks, and **Completed** shows done tasks. The tabs only change what is shown.

### Search

Type in the **Search tasks...** box under the tabs. It filters both sections by the text of the task, ignoring case. Press **Esc** to clear it. Searching never changes your saved tasks.

### Deadlines and the Needs attention panel

- Set an optional deadline with the date box when you add a task, or change it later from the row. Click **×** next to the date to remove it.
- An open task due today shows in amber. An open task that is overdue shows in red.
- The **Needs attention** panel lists every open task that is overdue or due today, overdue first. It is hidden when there are none.
- Completed tasks never count as overdue and never show a deadline color.

### Notifications

Click **Enable notifications** in the header and allow the browser's prompt. After that, each overdue or due-today task sends one notification per deadline. It does not repeat on reload for the same deadline.

Limit: notifications only fire while the page is open. If the tab or browser is closed, nothing is sent. The **Needs attention** panel is the reliable place to check.

### Undo

After you delete a task or change its completion, a small bar at the bottom of the page says what happened and shows an **Undo** button for about 5 seconds. Undo puts the task back where it was. Only the latest action can be undone, and undo is lost when you reload the page.

### Keyboard shortcuts

| Key | What it does |
|---|---|
| `N` | Focus the add box |
| `/` | Focus the search box |
| `↓` or `J` | Move to the next visible task |
| `↑` or `K` | Move to the previous visible task |
| `Space` | Complete or reopen the focused task |
| `Delete` or `Backspace` | Delete the focused task (Undo is offered) |
| `Esc` | Close the help box, clear search, or leave the current field |
| `?` | Show the list of shortcuts |

Shortcuts do not fire while you are typing in a text box, date box, or selector. `Ctrl`, `Alt`, and `Cmd` combinations are left to the browser, so `Ctrl+N` and `Ctrl+F` still work normally. To move between tasks, use the keys above; a task must be focused first (press `↓` once to focus the first one).

### Recurring tasks

Each row has a **Repeat** selector: No repeat, Daily, Weekdays, Weekly, or Monthly. A repeating open task shows a small label such as "↻ Daily".

When you check off a repeating task:

- The finished task stays in **Completed** as a record of that occurrence, with no label.
- A new copy is added to **In Progress** with the same text and priority, and its deadline moves to the next occurrence.
- Daily and Weekly add 1 and 7 days. Weekdays skip Saturday and Sunday. Monthly keeps the same day of the month.
- If the next occurrence would already be in the past, the copy moves forward until it is today or later.

Reopening a completed occurrence does not remove the new copy. Deleting an open repeating task ends the series.

Limit: monthly repeats keep the day they are stepping from, not the original date. A task due on February 28 repeats on March 28, not March 31.

### Appearance

Click the sun/moon button in the header to switch between light and dark. Until you pick one, the page follows your computer's light or dark setting. Your choice is remembered.

### Backup: Export and Import

- **Export** downloads a file named `todo-backup-YYYY-MM-DD.json` with all of your tasks, including ones hidden by search.
- **Import** opens a JSON backup file (up to 5 MB). The app reports how many tasks can be imported and how many will be skipped. Then choose one of:
  - **Replace all** removes your current tasks and uses the file's tasks instead. It asks you to confirm first, and it cannot be undone.
  - **Merge** adds the tasks from the file whose ids you do not already have. Importing the same file twice adds nothing the second time.
  - **Cancel** changes nothing.

A file that is not valid JSON, or is not a To-Do Tracker backup, is rejected and nothing changes.

## Installing as an app

When you open the app over `http://` or `https://` (see "Running a local server" below, or a website that hosts the files), the browser can install it:

- In Chrome or Edge on a computer or Android phone, click **Install app** in the header, or use the browser's menu to install it.
- Safari and Firefox do not show an install prompt. You can still add the app from the browser's menu if it has that option.

Once it has loaded once over `http` or `https`, the app keeps working offline, even with the server stopped. Opening the file directly from the folder (`file://`) does not use offline mode and does not install.

## Where your data is stored

Your tasks live in your browser's local storage, separately for each address the app runs from. The app uses three keys:

- `todos.v1`: your tasks
- `todos.notified.v1`: which deadline notifications have already been shown
- `todos.theme.v1`: your light or dark choice

Opening `index.html` from a folder, running it from a server, and installing it are each a separate place for data. Moving tasks between them requires **Export** and then **Import**.

**Warning:** clearing your browser's site data or cookies deletes your tasks. Use **Export** regularly to keep a copy.

## Running the tests

The automated checks run in the browser and must be served over `http`. They refuse to run from `file://`.

1. Open PowerShell in the `ToDo` folder.
2. Run `python -m http.server 8000`. Python must be a real install, not the Microsoft Store stub.
3. Open `http://localhost:8000/tests.html` and click **Run tests**. It takes about 20 seconds.

The tests back up your saved tasks and restore them afterward. Do not add tasks in another tab on the same port while the tests run. Press `Ctrl+C` in PowerShell to stop the server when you are done.

## Known limits

- **No sync.** Tasks exist only in the browser and profile where you made them. There is no sharing between computers or phones.
- **No notifications when the page is closed.** Notifications fire only while the page is open.
- **Monthly repeats drift.** A monthly task that falls on the 29th to 31st may move to an earlier day in a shorter month, and it does not return to the original day afterward.
- **Clearing browser data deletes tasks.** Export regularly.
- **Install prompt is limited.** Only Chromium browsers (Chrome and Edge) show an install button.
