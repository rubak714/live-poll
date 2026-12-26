# 🔒 Security

Live Poll is made for a classroom or a meeting, not for an election.

| Risk | What the app does | Checked by |
|---|---|---|
| Code hidden in a question or an answer | the pages show it as plain text, and a content security policy blocks foreign scripts | browser test |
| Somebody else closes or clears my poll | only the browser that made the poll has the host key. The server stores a hash of it | test |
| One person votes many times | one vote for each browser cookie, and a limit for fast changes | test |
| Flooding the server with polls | 20 polls in 10 minutes for each address | test |
| An answer that runs as a formula in Excel | the CSV file puts a quote in front of it | test |
| Huge messages | votes over 4 kB and polls over 8 kB are refused | setting |
| Known problems in the packages | `npm audit` on every push, Dependabot every month | GitHub |

## What it does not protect against

- Somebody who clears the cookies, or uses a second browser, can vote again.
- Everybody who knows or guesses a poll code can watch and vote.
- `npm start` uses plain HTTP. On the internet it needs a proxy with HTTPS in front.
- Somebody who can read the database file can see which random voter number chose which answer.

Found a problem? Please open an issue in this repository.
