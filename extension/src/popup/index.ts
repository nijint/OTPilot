import { Storage } from '../shared/storage';

document.addEventListener('DOMContentLoaded', async () => {
  const authBtn = document.getElementById('authBtn') as HTMLButtonElement;
  const revokeBtn = document.getElementById('revokeBtn') as HTMLButtonElement;
  const checkNowBtn = document.getElementById('checkNowBtn') as HTMLButtonElement;
  const settingsBtn = document.getElementById('settingsBtn') as HTMLButtonElement;
  
  const unauthView = document.getElementById('unauth-view') as HTMLDivElement;
  const authView = document.getElementById('auth-view') as HTMLDivElement;
  const footerActions = document.getElementById('footer-actions') as HTMLDivElement;
  
  const statusDot = document.getElementById('status-dot') as HTMLDivElement;
  const statusText = document.getElementById('status-text') as HTMLSpanElement;
  const otpList = document.getElementById('otpList') as HTMLUListElement;

  function updateUI(isAuthenticated: boolean) {
    if (isAuthenticated) {
      unauthView.style.display = 'none';
      authView.style.display = 'block';
      footerActions.style.display = 'flex';
      statusDot.classList.add('online');
      statusText.textContent = 'Active';
    } else {
      unauthView.style.display = 'block';
      authView.style.display = 'none';
      footerActions.style.display = 'none';
      statusDot.classList.remove('online');
      statusText.textContent = 'Offline';
    }
  }

  async function loadOTPs() {
    const otps = await Storage.getRecentOTPs();
    otpList.innerHTML = '';
    if (otps.length === 0) {
      otpList.innerHTML = `
        <div class="empty-state" style="padding: 10px;">
          <p style="font-size: 12px">No recent OTPs found.</p>
        </div>
      `;
      return;
    }
    otps.forEach(otp => {
      const li = document.createElement('li');
      
      const wrapper = document.createElement('div');
      wrapper.className = 'otp-wrapper';
      
      const codeSpan = document.createElement('span');
      codeSpan.className = 'code';
      codeSpan.textContent = otp.code;
      
      const hintSpan = document.createElement('span');
      hintSpan.className = 'reveal-hint';
      hintSpan.textContent = 'Click to copy';

      wrapper.appendChild(codeSpan);
      wrapper.appendChild(hintSpan);

      const senderSpan = document.createElement('span');
      senderSpan.className = 'sender';
      senderSpan.textContent = otp.sender.replace(/<.*?>/, ''); // Clean up sender display

      li.appendChild(wrapper);
      li.appendChild(senderSpan);

      // Handle hover to reveal
      li.addEventListener('mouseenter', () => codeSpan.classList.add('revealed'));
      li.addEventListener('mouseleave', () => codeSpan.classList.remove('revealed'));

      // Click to copy
      li.addEventListener('click', () => {
        navigator.clipboard.writeText(otp.code);
        hintSpan.textContent = 'Copied!';
        hintSpan.style.color = 'var(--success)';
        hintSpan.style.background = 'rgba(16, 185, 129, 0.1)';
        setTimeout(() => {
          hintSpan.textContent = 'Click to copy';
          hintSpan.style.color = 'var(--text-muted)';
          hintSpan.style.background = '#f1f5f9';
        }, 2000);
      });

      otpList.appendChild(li);
    });
  }

  chrome.identity.getAuthToken({ interactive: false }, (token) => {
    updateUI(!!token);
    if (token) loadOTPs();
  });

  authBtn.addEventListener('click', () => {
    chrome.identity.getAuthToken({ interactive: true }, (token) => {
      if (!chrome.runtime.lastError && token) {
        updateUI(true);
        loadOTPs();
        chrome.runtime.sendMessage({ type: 'CHECK_NOW' }); // Trigger check on login
      }
    });
  });

  revokeBtn.addEventListener('click', () => {
    chrome.identity.getAuthToken({ interactive: false }, (token) => {
      if (token) {
        chrome.identity.removeCachedAuthToken({ token }, () => {
          updateUI(false);
          otpList.innerHTML = '';
        });
      }
    });
  });

  checkNowBtn.addEventListener('click', () => {
    statusText.textContent = 'Syncing...';
    statusText.style.color = 'var(--text-muted)';
    chrome.runtime.sendMessage({ type: 'CHECK_NOW' }, () => {
      statusText.textContent = 'Active';
      statusText.style.color = 'var(--success)';
      loadOTPs();
    });
  });

  settingsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
});
