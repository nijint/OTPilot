export interface OTPRecord {
  id: string;
  code: string;
  sender: string;
  timestamp: number;
  domain?: string;
  used: boolean;
}

export interface AppSettings {
  autoFillEnabled: boolean;
  allowedSites: string[];
  lastHistoryId: string | null;
}

export interface AuditLogEntry {
  id: string;
  timestamp: number;
  action: string;
  details: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  autoFillEnabled: true,
  allowedSites: [],
  lastHistoryId: null,
};
