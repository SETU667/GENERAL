# Orbit • Final-year project

Start with [SETUP.md](SETUP.md) for Windows, MongoDB Atlas, Google OAuth and Vercel. The normal address opens login. The ?demo=1 link opens a standalone local tour with sample members and browser-only storage.

## Architecture

The React and TypeScript client uses Vite. A Node.js function at /api/orbit serves the same API in development and on Vercel. The MongoDB driver reuses a connection pool. Google sign-in uses a server-side authorization code exchange, state cookie and ID token verification. Email accounts use bcrypt. Sessions store a hashed random token in MongoDB and an HttpOnly cookie in the browser for seven days. The production cookie is Secure.

The active page synchronizes recent posts and memberships using HTTP polling approximately every 2.2 seconds. Presence, typing and WebRTC signaling use short-lived MongoDB records. Audio and video travel between peers. There is no persistent WebSocket server. This design targets small student teams and Vercel functions. Polling costs and mesh connections increase with active participants. For large groups consider a dedicated realtime transport and a media forwarding server.

## Data and permissions

- users stores private login information and public profile fields. The API returns a limited public profile to other users.
- rooms stores server membership, channel names, invite codes, role assignments and private two-person DM membership.
- posts stores message text, thread references, reactions and polls. files stores attachment bytes separately. Each download checks room membership.
- sessions, limits, presence and signals use expiry indexes. Sign-out invalidates the current token.
- Server owners can promote, demote, kick and ban. Moderators can manage channels and messages. Normal members can edit only their own messages.

## Features and limits



- Server invites, resettable codes, text and voice channels, owner and moderator controls, kicks, bans, and unbanning.
- Friends, requests, DMs, blocking, generated avatars, status, member list and channel typing indicators. Presence represents participants currently viewing that workspace. Status is self-reported.
- Markdown, code blocks, replies, conversation threads, emoji reactions, editable messages, mentions, multiple-choice polls, bookmarks, pins, image preview, attachments and short voice notes. Use Ctrl/Cmd + K to switch channels.
- History loads 80 posts per page. Search, thread views, mentions and saved filters operate on loaded channel messages. Bookmarks and read markers are local. Desktop notifications require browser permission and apply to the active channel while the page is hidden. They are not background push.
- Demo attachments are limited to 1 MB and browser storage capacity. Connected uploads are limited to 2 MB. Attachment downloads require an active session.
- This is a portfolio implementation. It does not include Discord's bots, game streaming infrastructure, Nitro, payments, global discovery, or enterprise abuse prevention. Before opening registration broadly add rate limiting, abuse reporting, file scanning and expiry, monitoring, backup policies, and verified signaling identities. Channel data is membership-controlled, not end-to-end encrypted. Blocking hides content in shared channels and prevents new DMs. It does not revoke shared channel membership.

- Email/password signup does not verify email ownership. Password reset, abuse reporting, malware scanning, and account recovery remain future work. Use trusted participants for the project demonstration. Google login cannot merge an existing password account.
- Direct media may expose network addresses to other participants. Test WebRTC on your target networks. Browser permissions, HTTPS and a TURN relay may be required.

## Tests

Install Node.js 24 and run npm ci, npm run build and npm test. The database test starts an isolated MongoDB 7.0.24 process and may download the binary on first use. For browser tests install Python Playwright using python -m pip install playwright and python -m playwright install chromium.

- python tests/browser.py tests login-first navigation, the local demo, editing, polling, channels, DMs and two tabs.
- python tests/connected.py starts a temporary MongoDB and local application on port 3710. Two isolated browser contexts register separate accounts. It verifies the Google redirect and state without contacting Google, server creation, invitation, two-way chat, reload, signaling records, file access and session revocation. Use only a development copy with no production credentials.
- npm test checks database authorization including outsider access, moderator rights, reactions, friendship, blocking and banning.

## Repository

| Path | Responsibility |
| --- | --- |
| api/orbit.js | Vercel request handler, OAuth, sessions, uploads and database initialization |
| server/commands.js | MongoDB operations and authorization |
| src/main.tsx | Authentication, workspace, dialogs, attachments and voice notes |
| src/store.ts | Synchronization and local demo persistence |
| src/live.tsx | Presence, typing, signaling and WebRTC devices |
| src/data.ts | Client transport, types and demo data |
| src/style.css | Responsive layout |
| tests | Integration, permission and browser checks |
| SETUP.md | Deployment and two-person demonstration |
| RESUME.md | Suggested portfolio wording |

## Credits


Avatar artwork uses [Adventurer](https://www.figma.com/community/file/1184595184137881796) by Lisa Wischofsky via DiceBear under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), rendered with customized seeds, backgrounds and scale. See public/avatars-license.txt and public/font-license.txt. Interface icons use Lucide.
