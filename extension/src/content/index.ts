import { Storage } from '../shared/storage';
import { OTPRecord } from '../shared/types';

function findOTPInputs(): HTMLInputElement[] {
  const inputs = Array.from(document.querySelectorAll('input'));
  return inputs.filter(input => {
    if (input.type !== 'text' && input.type !== 'number' && input.type !== 'password') return false;
    
    const name = input.name.toLowerCase();
    const id = input.id.toLowerCase();
    const placeholder = input.placeholder.toLowerCase();
    
    // Check surrounding labels
    let labelText = '';
    if (input.id) {
      const label = document.querySelector(`label[for="${input.id}"]`);
      if (label) labelText = label.textContent?.toLowerCase() || '';
    }
    
    const isOTP = [name, id, placeholder, labelText].some(text => 
      text.includes('otp') || 
      text.includes('code') || 
      text.includes('verification') || 
      text.includes('pin')
    );
    
    return isOTP;
  });
}

function showAutoFillPrompt(input: HTMLInputElement, otp: OTPRecord) {
  // Prevent duplicate prompts
  if (document.getElementById('otp-autocatch-prompt')) return;

  const prompt = document.createElement('div');
  prompt.id = 'otp-autocatch-prompt';
  prompt.style.cssText = `
    position: absolute;
    top: ${input.getBoundingClientRect().bottom + window.scrollY + 5}px;
    left: ${input.getBoundingClientRect().left + window.scrollX}px;
    background: #fff;
    border: 1px solid #ccc;
    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    padding: 10px;
    border-radius: 6px;
    z-index: 2147483647;
    font-family: sans-serif;
    display: flex;
    align-items: center;
    gap: 10px;
  `;

  // Extract domain from sender email (e.g. "no-reply@github.com" -> "github.com")
  const senderMatch = otp.sender.match(/@([a-zA-Z0-9.-]+)/);
  const senderDomain = senderMatch ? senderMatch[1].toLowerCase() : '';
  const currentDomain = window.location.hostname.toLowerCase();
  
  // Basic check: does the current website domain contain the sender domain, or vice versa?
  // (e.g. "github.com" in "github.com", or "accounts.google.com" vs "google.com")
  const isMismatch = senderDomain && !currentDomain.includes(senderDomain.replace('www.', '')) && !senderDomain.includes(currentDomain.replace('www.', ''));

  const text = document.createElement('div');
  text.innerHTML = `Auto-fill code: <strong>${otp.code}</strong>`;
  text.style.color = '#333';
  text.style.fontSize = '14px';
  text.style.display = 'flex';
  text.style.flexDirection = 'column';
  
  if (isMismatch) {
    const warning = document.createElement('span');
    warning.textContent = `⚠️ Warning: Email is from ${senderDomain}, but you are on ${currentDomain}. This could be a phishing site!`;
    warning.style.color = '#d32f2f';
    warning.style.fontSize = '11px';
    warning.style.marginTop = '4px';
    warning.style.fontWeight = 'bold';
    warning.style.maxWidth = '250px';
    text.appendChild(warning);
    prompt.style.border = '2px solid #d32f2f';
  }

  const fillBtn = document.createElement('button');
  fillBtn.textContent = 'Fill';
  fillBtn.style.cssText = 'background: #007bff; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer;';
  
  const dismissBtn = document.createElement('button');
  dismissBtn.textContent = 'Dismiss';
  dismissBtn.style.cssText = 'background: #eee; color: #333; border: 1px solid #ccc; padding: 5px 10px; border-radius: 4px; cursor: pointer;';

  fillBtn.onclick = () => {
    // Check if there are adjacent single-character input boxes
    const siblingInputs = Array.from(input.parentElement?.querySelectorAll('input') || []);
    if (siblingInputs.length > 1 && siblingInputs.includes(input) && otp.code.length >= siblingInputs.length) {
      // Distribute characters across boxes
      let charIndex = 0;
      siblingInputs.forEach((sib) => {
        if (sib.type === 'text' || sib.type === 'number' || sib.type === 'password' || sib.type === 'tel') {
          sib.value = otp.code[charIndex] || '';
          sib.dispatchEvent(new Event('input', { bubbles: true }));
          sib.dispatchEvent(new Event('change', { bubbles: true }));
          charIndex++;
        }
      });
    } else {
      // Standard single input
      input.value = otp.code;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    prompt.remove();
    chrome.runtime.sendMessage({ type: 'MARK_USED', id: otp.id });
  };

  dismissBtn.onclick = () => {
    prompt.remove();
  };

  prompt.appendChild(text);
  prompt.appendChild(fillBtn);
  prompt.appendChild(dismissBtn);

  document.body.appendChild(prompt);
}

let lastForceCheck = 0;

// Listen for focus on ANY input field
document.addEventListener('focusin', async (e) => {
  const activeElement = document.activeElement as HTMLInputElement;
  if (!activeElement || activeElement.tagName !== 'INPUT') return;
  if (activeElement.type !== 'text' && activeElement.type !== 'number' && activeElement.type !== 'password' && activeElement.type !== 'tel') return;

  const settings = await Storage.getSettings();
  if (!settings.autoFillEnabled) return;

  // Force background check immediately
  const now = Date.now();
  if (now - lastForceCheck > 5000) {
    lastForceCheck = now;
    chrome.runtime.sendMessage({ type: 'CHECK_NOW' });
  }

  // Check for recent OTPs
  const otps = await Storage.getRecentOTPs();
  const validOtp = otps.find(o => !o.used);
  
  if (validOtp && !activeElement.value) {
     showAutoFillPrompt(activeElement, validOtp);
  }
});

// Continuously poll the active element in case the OTP arrives while they are already focused
setInterval(async () => {
  const activeElement = document.activeElement as HTMLInputElement;
  if (!activeElement || activeElement.tagName !== 'INPUT') return;
  if (activeElement.type !== 'text' && activeElement.type !== 'number' && activeElement.type !== 'password' && activeElement.type !== 'tel') return;

  const settings = await Storage.getSettings();
  if (!settings.autoFillEnabled) return;

  const otps = await Storage.getRecentOTPs();
  const validOtp = otps.find(o => !o.used);
  if (validOtp && !activeElement.value) {
     showAutoFillPrompt(activeElement, validOtp);
  }
}, 1500);

// Listen for background messages
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'COPY_OTP') {
    navigator.clipboard.writeText(message.code)
      .then(() => alert(`Copied OTP: ${message.code}`))
      .catch(err => console.error('Failed to copy', err));
  }
});
