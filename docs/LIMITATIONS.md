# 🚧 Known limits

## What the tests cannot show

- All voters are simulated. Nobody has filled a real room yet.
- The server and the voters shared one computer, so there was no slow Wi-Fi between them.
- The pages were tested in Chrome, Firefox and WebKit, the engine of Safari, but not on a real iPhone.
- The same person, an AI assistant, wrote the app and its tests. A wrong idea could be in both.

## What the app cannot do

| Limit | Why | What would help |
|---|---|---|
| One vote for each browser, not for each person | there is no login, so that nobody has to register | invitation links that work once |
| Host controls work only in the browser that made the poll | the host key is kept there | a private host link |
| One server process | the list of connected screens is in its memory | a shared database and the Socket.IO Redis adapter |
| A locked database holds up everyone | SQLite answers one after the other, and a vote waits up to half a second for the lock | a database server |
| No limit for the number of screens | nobody needed one up to 2,000 | measure more, then set a limit |
| An open page does not notice that its poll was deleted after 30 days | nothing tells it | a message before the poll is deleted |
| A power failure may cost the last moments | SQLite does not wait for the disk after every vote, which makes voting faster. A crash of the app alone loses nothing | `synchronous = FULL` |
| German Excel puts the CSV file in one column | it expects semicolons | import it with "Data, From Text/CSV" |

This is a learning project. It has never run in production.
