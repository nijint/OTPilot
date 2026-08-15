#!/bin/bash

# Target directory for Chrome native messaging hosts
HOST_DIR="$HOME/.config/google-chrome/NativeMessagingHosts"
# For Brave: ~/.config/BraveSoftware/Brave-Browser/NativeMessagingHosts
# For Edge: ~/.config/microsoft-edge/NativeMessagingHosts

mkdir -p "$HOST_DIR"

HOST_NAME="com.otp_autocatch.companion"
MANIFEST_FILE="$HOST_DIR/$HOST_NAME.json"
SCRIPT_PATH="$(pwd)/host.js"

chmod +x "$SCRIPT_PATH"

cat << EOF > "$MANIFEST_FILE"
{
  "name": "com.otp_autocatch.companion",
  "description": "Native companion for OTP AutoCatch",
  "path": "$SCRIPT_PATH",
  "type": "stdio",
  "allowed_origins": [
    "chrome-extension://REPLACE_WITH_YOUR_EXTENSION_ID/"
  ]
}
EOF

echo "Native messaging host installed at $MANIFEST_FILE"
echo "Make sure to update REPLACE_WITH_YOUR_EXTENSION_ID with the actual Chrome extension ID!"
