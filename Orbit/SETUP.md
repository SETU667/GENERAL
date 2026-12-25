# Orbit • Online setup

Orbit opens on the sign-in page. Explore the demo is optional and contains fictional members. To talk to another person, both of you must sign in on the same deployed URL, then join the same server. Use the normal URL without ?demo=1.

## 1. Connect MongoDB

1. At https://cloud.mongodb.com open your Atlas project. Rotate any password previously pasted into chat. Create a dedicated database user with readWrite on orbit_chat. Use a separate password for this app.
2. Under Network Access, allow your development IP for local testing and the approved network addresses of your deployed backend for production. Vercel egress addresses can vary. Use a stable outbound IP or a private networking option when needed. Avoid opening the cluster to the whole internet.
3. In Atlas select Connect → Drivers → Node.js. Copy the complete connection string into MONGODB_URI. Substitute the database username and new password locally. Percent-encode reserved characters in the password. The backend uses orbit_chat and creates its collections and indexes automatically.
4. On Windows install Node.js 24, extract the entire project, copy .env.example to .env.local and fill in MONGODB_URI. Double-click Start-Windows.cmd. Alternatively run npm.cmd ci and then npm.cmd run dev. Use the exact address the terminal prints. Keep that window open. Email signup and password login work without Google credentials.

## 2. Deploy the full project

Create an empty GitHub repository called orbit-chat. Run these commands in the directory containing package.json, replacing YOUR_USERNAME.

~~~powershell
git init
git add .
git status
git commit -m "Build Orbit multi-user community chat with MongoDB and WebRTC"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/orbit-chat.git
git push -u origin main
~~~

Before committing, confirm .env.local is absent from git status. Import the repository at https://vercel.com/new using the Vite preset. Keep api, server, public and src together in the project root. Set MONGODB_URI under Project Settings → Environment Variables and deploy. Use the production domain. Never upload only dist because it lacks the API. Never prefix backend secrets with VITE_.

## 3. Enable Google

1. Open https://console.cloud.google.com/auth/clients and create or select a Google Cloud project. Configure Google Auth Platform Branding and Audience. For a project in Testing add your email and teammates as test users where required.
2. Create an OAuth client of type Web application. Use your real domain instead of the example. Add the exact authorized redirect URIs below. Include the query string. No trailing slash after callback.

~~~text
https://YOUR-PROJECT.vercel.app/api/orbit?op=callback
http://127.0.0.1:5173/api/orbit?op=callback
~~~

If using localhost, also register http://localhost:5173/api/orbit?op=callback and open the application at that same host. Do not mix domains during sign-in.

3. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Vercel's Production environment and in .env.local for local testing. Keep the secret private. APP_ORIGIN is optional. When specified it must be the exact origin you open, such as https://YOUR-PROJECT.vercel.app without a trailing slash. Leave it blank to infer the request origin.
4. Redeploy after changing server variables. Restart the terminal for local changes. Click Continue with Google. Use the original login method if the email is already registered. Orbit rejects automatic linking to an existing password account.
5. Open /api/orbit?op=session on the deployment. The JSON flags configured and google indicate the presence of configuration values. Successful account creation confirms database access. A completed Google login confirms Google's redirect and credentials.

## 4. Demonstrate with two people

- Student A creates an account and clicks Create server. Use Profile settings to choose a display name. Select Invite friends and copy the invite.
- Student B opens the link in a separate browser profile or another device, signs in, and confirms Join server. Reopen the invite if the browser switched tabs or profiles.
- Send a message in general, reply from the second account and refresh. Try a poll, image, thread, friend request and DM.
- Both participants select Lounge inside the same server. Allow microphone access and use headphones. Test camera and screen sharing on HTTPS. A direct call requires both people in the same DM call. Some network pairs need TURN. All VITE_ variables are browser-visible, so only use temporary TURN credentials. Add a server-side credential issuer before public use.
- If messages seem isolated, verify both people are signed in, using the same deployment and not the local demo. If login fails, check Vercel function logs, Atlas network access, database user privileges and the exact Google redirect URL.
