import { getAuthToken } from './auth';

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';

export async function fetchLatestEmails() {
  const token = await getAuthToken(false);
  if (!token) return null;

  try {
    // Search for unread emails received in the last hour
    const q = encodeURIComponent('is:unread newer_than:1h (code OR otp OR verification OR password)');
    const listRes = await fetch(`${GMAIL_API_BASE}/messages?q=${q}&maxResults=5`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!listRes.ok) {
      if (listRes.status === 401) {
         // Token might be expired
         return null;
      }
      throw new Error(`Gmail API error: ${listRes.statusText}`);
    }

    const listData = await listRes.json();
    if (!listData.messages || listData.messages.length === 0) return [];

    const emails = [];
    for (const msg of listData.messages) {
      const msgRes = await fetch(`${GMAIL_API_BASE}/messages/${msg.id}?format=full`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const msgData = await msgRes.json();
      emails.push(parseEmailMessage(msgData));
    }
    return emails;
  } catch (error) {
    console.error('Fetch emails error:', error);
    return null;
  }
}

function parseEmailMessage(message: any) {
  let body = '';
  let sender = 'Unknown';
  let subject = 'No Subject';

  const headers = message.payload.headers;
  for (const header of headers) {
    if (header.name.toLowerCase() === 'from') sender = header.value;
    if (header.name.toLowerCase() === 'subject') subject = header.value;
  }

  // Very basic decoding of body
  if (message.payload.parts) {
    for (const part of message.payload.parts) {
      if (part.mimeType === 'text/plain' && part.body.data) {
        body += atob(part.body.data.replace(/-/g, '+').replace(/_/g, '/'));
      }
    }
  } else if (message.payload.body && message.payload.body.data) {
    body = atob(message.payload.body.data.replace(/-/g, '+').replace(/_/g, '/'));
  }

  return { id: message.id, sender, subject, body, snippet: message.snippet };
}
