# 📁 Defect 2: "Not found" on every page

| | |
|---|---|
| Found | 26 December 2026, by starting a copy in a folder called `.hidden` |
| Handled by | Claude |
| Affected | everybody who clones the project below a folder that starts with a dot |

## Expected and observed

Expected: the app works from every folder.

Observed: the server started without a complaint, and every page answered 404. The styles and scripts
still loaded, which made it look like a wrong address.

## Root cause

Express protects hidden files. When it gets the full path of a page, it looks for a dot in **every** part of
the path, also in the folders above the project.

## Action

The pages are now served relative to the `public` folder, so only that part is checked.

## How do I know that it is fixed?

A test copies the app into a folder that starts with a dot and opens it. It failed before the fix.

## Lesson

"It works on my computer" can depend on the name of a folder.
