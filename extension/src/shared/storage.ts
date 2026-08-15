import { AppSettings, DEFAULT_SETTINGS, OTPRecord, AuditLogEntry } from './types';

export const Storage = {
  async getSettings(): Promise<AppSettings> {
    const data = await chrome.storage.local.get('settings');
    return { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
  },

  async saveSettings(settings: AppSettings): Promise<void> {
    await chrome.storage.local.set({ settings });
  },

  async getRecentOTPs(): Promise<OTPRecord[]> {
    const data = await chrome.storage.session.get('recent_otps');
    const otps = data.recent_otps || [];
    // Strict 3-minute TTL (180,000 milliseconds)
    const now = Date.now();
    return otps.filter((otp: OTPRecord) => now - otp.timestamp < 3 * 60 * 1000);
  },

  async saveRecentOTPs(otps: OTPRecord[]): Promise<void> {
    // Keep only OTPs from the last 3 minutes
    const now = Date.now();
    const validOtps = otps.filter(otp => now - otp.timestamp < 3 * 60 * 1000);
    await chrome.storage.session.set({ recent_otps: validOtps });
  },

  async addOTP(otp: OTPRecord): Promise<void> {
    const otps = await this.getRecentOTPs();
    otps.push(otp);
    await this.saveRecentOTPs(otps);
  },

  async getAuditLogs(): Promise<AuditLogEntry[]> {
    const data = await chrome.storage.local.get('audit_logs');
    return data.audit_logs || [];
  },

  async addAuditLog(action: string, details: string): Promise<void> {
    const logs = await this.getAuditLogs();
    logs.push({
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      action,
      details
    });
    // Keep last 100 logs
    if (logs.length > 100) logs.shift();
    await chrome.storage.local.set({ audit_logs: logs });
  }
};
