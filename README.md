# Soniverse 2.5.2

## Top Features
- Live Code Editing – Code together with your teammates in real time.
- AI Coding Assistant – Generate code, fix bugs, and understand code with AI.
- Online Code Compiler – Write and run code directly in your browser.
- Live Preview – See your website changes instantly without refreshing.
- File Explorer – Browse project files and write code with syntax highlighting.
- Instant Session Sharing – Invite teammates using a shareable link or access code.
- Encrypted Chat & File Sharing – Share messages, images, and documents with session encryption.
- Encrypted Voice Calls – WebRTC encrypts call audio; call setup signals are encrypted before relaying.
- Keyboard Shortcuts – Perform common coding actions faster with shortcuts.

## Overview
Soniverse is a browser-based collaborative development environment built for teams who want to code together, test ideas quickly, and use AI assistance without switching tools.

## Joining a session

Creating a session gives you a link with a 15-character session ID and a separate 6-character access code. The ID and code use upper- and lowercase letters and numbers; the code includes at least one of each. The code is case-sensitive, so share it separately and enter it exactly as shown. The ID is visible in the link, so treat it as a room address, not as a secret.

When someone opens a shared editor link directly, they enter the access code first, then confirm a display name and avatar style before using the session. This profile is saved in that browser.

The server checks a one-way PBKDF2-SHA-256 proof (310,000 iterations) when someone connects. The browser uses the access code as the secret and the session ID as a per-session salt when deriving its encryption key. The ID keeps keys from being reused across sessions, but adds no secret strength because it is public. The key stays in the browser.

## What is encrypted

- **Collaborative code:** Changes in the main editor and the HTML, CSS, and JavaScript editors are encrypted in your browser with AES-256-GCM before they are sent to teammates. Each update uses a fresh 12-byte nonce. The server relays and temporarily stores only encrypted updates, including the latest state used when another teammate joins. Their browser derives the matching key from the session ID and access code to decrypt it.
- **Chat and attachments:** The browser encrypts message text and file details with AES-256-GCM before sending them. Images and documents are encrypted before upload. The server stores the encrypted file; someone who obtains its file URL can fetch the encrypted bytes, but needs the access code to decrypt them. A fresh 12-byte nonce is used for each encrypted item.
- **Voice calls:** The call's setup messages are encrypted with AES-256-GCM. WebRTC also encrypts the live audio stream between callers using DTLS-SRTP.
- **Not covered:** The whiteboard, chat usernames, online-user lists, typing indicators, and AI assistant conversations are not encrypted end to end. AI prompts go to the configured AI service, and code you run or compile goes to the configured code-execution service. The HTML, CSS, and JavaScript editors also keep a separate local browser copy that is not encrypted at rest.

Use HTTPS for hosted sessions (or localhost during development). A six-character alphanumeric code has roughly 35 bits of randomness. PBKDF2 makes guesses more expensive, but cannot add randomness or prevent offline guessing if an attacker gets encrypted data. Keep the code private and share it separately from the link.

## Room limits and session lifetime

The app does not set a maximum number of rooms or participants. This is not a promise of unlimited capacity: the practical limit depends on the server and its resources. Sessions live in server memory, are deleted five minutes after the last participant leaves, and are lost if the server restarts. Uploaded files can be up to 10 MB each.

## Run with Docker
```bash
docker compose up --build
```
Then open the app in your browser using the local port exposed by Docker Compose.

## Tech Stack
- Node.js 22.x
- Express.js 4.21.2
- Socket.IO 4.8.1
- JavaScript / HTML / CSS
- Groq SDK 1.6.0
- Multer 1.4.5
- Axios 1.9.0
- CORS 2.8.5
- Helmet 8.1.0
- Fabric 6.6.1
- CodeMirror 6.0.1
- Docker / Docker Compose
