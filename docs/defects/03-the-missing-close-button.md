# 🎛️ Defect 3: the host cannot close the poll

| | |
|---|---|
| Found | 26 December 2026, by reading the code of the big screen |
| Handled by | Claude |
| Affected | the person who made the poll |

## Expected and observed

Expected: if one small request fails, only that part of the page is missing.

Observed: when the request for the share link failed, the chart still worked, but the buttons "Close voting"
and "Clear all votes" never appeared. The QR code was there too, so nothing looked broken.

## Root cause

The page waited for the share link first and set up the buttons afterwards. An error in the first step
ended the script.

## Action

The buttons come first. Without a share link, the page uses its own address.

## How do I know that it is fixed?

A browser test blocks that one request and waits for the button. It failed before the fix.

## Lesson

The order of two unrelated steps can turn a small problem into a large one.
