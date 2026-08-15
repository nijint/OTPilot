# OTP AutoCatch

A privacy-first, Manifest V3 Chrome/Brave/Edge browser extension that automatically detects OTP (One-Time Password) codes from your Gmail inbox and securely surfaces them — without you ever switching tabs.

> **All email processing happens locally in your browser. No data is ever sent to any external server.**

---

## Features

- 🔒 **Privacy-First** — Uses Gmail read-only OAuth2 scope. Zero servers, zero data relay.
- ⚡ **Auto-Detection** — Detects OTP codes the moment you click an input field on a login page.
- 🧠 **Smart Matching** — Regex engine handles 4/6/8-digit codes, alphanumeric codes, and dashes (e.g. `123-456`).
- 🛡️ **Anti-Phishing** — Warns you in red if the email sender's domain doesn't match the current website.
- ⏱️ **3-Minute Auto-Purge** — OTP codes are held in memory only and are automatically deleted after 3 minutes.
- 📋 **Audit Log** — Locally stored, user-visible log of every OTP scan event.
- ⚙️ **Auto-Fill Toggle** — Enable/disable auto-fill per your preference from the settings page.
- 🖥️ **Native Companion** — Optional Node.js companion for OS-level notifications even when the browser is not focused.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Extension | TypeScript, Manifest V3 |
| Build | ESBuild |
| Email API | Gmail API (read-only scope) |
| Auth | Chrome Identity API / OAuth2 |
| Storage | `chrome.storage.session` (in-memory, auto-clears on browser close) |
| Native Notify | Node.js + `node-notifier` |

---

## Setup & Installation

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or later)
- Google Chrome, Brave, or Microsoft Edge
- A Google account

---

### Step 1: Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/otp-autocatch.git
cd otp-autocatch
```

---

### Step 2: Create Your Google Cloud Project & OAuth Client ID

> You need your own Google OAuth credential. It's free and takes ~3 minutes.

1. Go to [console.cloud.google.com](https://console.cloud.google.com/) and create a new project.
2. In the left sidebar, go to **APIs & Services → Library**.
3. Search for **Gmail API** and click **Enable**.
4. Go to **APIs & Services → OAuth consent screen**:
   - Choose **External** user type.
   - Fill in the app name (e.g., "OTP AutoCatch"), your email, and developer contact.
   - Under **Scopes**, add `https://www.googleapis.com/auth/gmail.readonly`.
   - Under **Test users**, add your own Gmail address.
5. Go to **APIs & Services → Credentials → + CREATE CREDENTIALS → OAuth client ID**:
   - Application type: **Chrome App**
   - Name: "OTP AutoCatch"
   - **Application ID:** paste your extension ID (you'll get this in Step 4 below — come back to this).
   - Click **Create** and copy the **Client ID**.

---

### Step 3: Add Your Client ID to the Manifest

Open `extension/manifest.json` and replace the placeholder:

```json
"oauth2": {
  "client_id": "YOUR_GOOGLE_OAUTH_CLIENT_ID.apps.googleusercontent.com",
  ...
}
```

Replace `YOUR_GOOGLE_OAUTH_CLIENT_ID` with the Client ID you just copied from Google Cloud.

---

### Step 4: Build the Extension

```bash
cd extension
npm install
node build.js
```

This generates a `dist/` folder — that is your loadable extension.

---

### Step 5: Load the Extension in Chrome/Brave

1. Open Chrome/Brave and navigate to `chrome://extensions`.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `extension/dist` folder.
4. Copy the **Extension ID** shown on the extension card.

---

### Step 6: Link Your Extension ID to Google Cloud (Final Step)

1. Go back to your [Google Cloud Credentials](https://console.cloud.google.com/apis/credentials).
2. Edit the OAuth client you created in Step 2.
3. In the **Application ID** field, paste the **Extension ID** from Step 5.
4. Click **Save**.
5. Back in Chrome, click the **Refresh icon** (🔄) on the extension card to reload it.

---

### Step 7: Authenticate

Click the **OTP AutoCatch** icon in your browser toolbar and click **Connect Google Account**. Sign in with the Gmail account you want to monitor.

You're done! ✅

---

## Optional: Install the Native Companion (OS Notifications)

The companion sends OS-level popup notifications even when your browser is not focused.

```bash
cd companion
npm install
```

Edit `install_host.sh` and replace `REPLACE_WITH_YOUR_EXTENSION_ID` with your actual Extension ID, then run:

```bash
chmod +x install_host.sh
./install_host.sh
```

> **Note:** The companion supports Chrome on Linux/macOS. For Brave, change `google-chrome` to `BraveSoftware/Brave-Browser` in the install script.

---

## Security Notes

- **No passwords stored.** The extension uses OAuth2 tokens managed by Chrome, never raw credentials.
- **No external servers.** All email parsing happens locally inside your browser's extension sandbox.
- **In-memory only.** OTP codes are stored in `chrome.storage.session` which is never written to disk and clears when the browser closes.
- **3-minute TTL.** Codes are automatically purged after 3 minutes whether used or not.
- **Anti-phishing.** If the email sender domain doesn't match the current website, a red warning is displayed.
- **Read-only scope.** The extension only has permission to read emails — it cannot send, delete, or modify anything.

---

## License

MIT License — See [LICENSE](LICENSE) for details.

---

## Contributing

Pull requests are welcome! Please open an issue first to discuss what you would like to change.

# Author
Made with chaya ☕ by [nijint](https://github.com/nijint)
