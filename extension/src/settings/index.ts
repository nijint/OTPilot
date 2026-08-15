import { Storage } from '../shared/storage';

document.addEventListener('DOMContentLoaded', async () => {
  const autoFillToggle = document.getElementById('autoFillToggle') as HTMLInputElement;
  const auditTableBody = document.querySelector('#auditTable tbody') as HTMLTableSectionElement;
  const clearLogsBtn = document.getElementById('clearLogsBtn') as HTMLButtonElement;

  // Load settings
  const settings = await Storage.getSettings();
  autoFillToggle.checked = settings.autoFillEnabled;

  autoFillToggle.addEventListener('change', async () => {
    settings.autoFillEnabled = autoFillToggle.checked;
    await Storage.saveSettings(settings);
  });

  // Load audit logs
  async function renderLogs() {
    const logs = await Storage.getAuditLogs();
    auditTableBody.innerHTML = '';
    
    if (logs.length === 0) {
      auditTableBody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: #666;">No logs available</td></tr>';
      return;
    }

    // Sort by newest first
    logs.sort((a, b) => b.timestamp - a.timestamp).forEach(log => {
      const tr = document.createElement('tr');
      const date = new Date(log.timestamp).toLocaleString();
      
      tr.innerHTML = `
        <td>${date}</td>
        <td>${log.action}</td>
        <td>${log.details}</td>
      `;
      auditTableBody.appendChild(tr);
    });
  }

  renderLogs();

  clearLogsBtn.addEventListener('click', async () => {
    if (confirm('Are you sure you want to clear all audit logs?')) {
      await chrome.storage.local.set({ audit_logs: [] });
      renderLogs();
    }
  });
});
