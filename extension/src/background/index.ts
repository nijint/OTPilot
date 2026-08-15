import { fetchLatestEmails } from './gmail_api';
import { extractOTP } from './otp_parser';
import { Storage } from '../shared/storage';

const POLL_ALARM = 'otp-poll';
let processedEmailIds = new Set<string>();

chrome.alarms.create(POLL_ALARM, { periodInMinutes: 1 });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === POLL_ALARM) {
    pollForOTPs();
  }
});

async function pollForOTPs() {
  const settings = await Storage.getSettings();
  if (!settings.autoFillEnabled) return;

  const emails = await fetchLatestEmails();
  if (!emails) return;

  for (const email of emails) {
    if (processedEmailIds.has(email.id)) continue;
    processedEmailIds.add(email.id);

    const otp = extractOTP(email.body) || extractOTP(email.snippet);
    if (otp) {
      const otpRecord = {
        id: email.id,
        code: otp,
        sender: email.sender,
        timestamp: Date.now(),
        used: false
      };
      await Storage.addOTP(otpRecord);
      await Storage.addAuditLog('OTP Found', `Extracted OTP from ${email.sender}`);

      chrome.notifications.create(`otp-${email.id}`, {
        type: 'basic',
        title: 'OTP AutoCatch',
        message: `Found code ${otp} from ${email.sender}`,
        buttons: [{ title: 'Copy to Clipboard' }]
      });

      // Try sending to native companion if present
      try {
        chrome.runtime.sendNativeMessage(
          'com.otp_autocatch.companion',
          { type: 'OTP_DETECTED', code: otp, sender: email.sender },
          (response) => {
            if (chrome.runtime.lastError) {
               console.log("Native companion not found or error:", chrome.runtime.lastError.message);
            }
          }
        );
      } catch (e) {
        // ignore
      }
    }
  }
}

chrome.notifications.onButtonClicked.addListener(async (notificationId, buttonIndex) => {
  if (notificationId.startsWith('otp-') && buttonIndex === 0) {
    // Actually we can't easily copy to clipboard directly from background worker in MV3 without offscreen document or content script.
    // We can message the active tab.
    const otps = await Storage.getRecentOTPs();
    const id = notificationId.replace('otp-', '');
    const otp = otps.find(o => o.id === id);
    if (otp) {
       chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
         if (tabs[0]?.id) {
           chrome.tabs.sendMessage(tabs[0].id, { type: 'COPY_OTP', code: otp.code });
         }
       });
    }
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'CHECK_NOW') {
    pollForOTPs().then(() => sendResponse({ status: 'done' }));
    return true; // Keep the message channel open
  }
});
