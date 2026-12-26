# 🐞 Defects

Real defects of this project, found and fixed. Nothing here was staged.

| Defect | What it looked like | What it really was | Found by |
|---|---|---|---|
| [One lock stops the server](01-one-lock-stops-the-server.md) | a poll that worked perfectly | one locked database file could end it for everyone | locking the database on purpose |
| [The folder with a dot](02-the-folder-with-a-dot.md) | a wrong address | Express refused the name of a folder | starting a copy in an odd place |
| [The missing close button](03-the-missing-close-button.md) | a complete page | one failed request had stopped the script | reading the code |
| [101 percent](04-one-hundred-and-one-percent.md) | a nice chart | every number was rounded alone | adding up a screenshot |

One small one without a report: Excel can show umlauts in a CSV file as strange characters, unless the
file says at the beginning that it is UTF-8. Now it does. This was not tried in Excel itself.
