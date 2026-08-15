export const OTP_PATTERNS = [
  // 6-digit codes (e.g., "Your code is 123456")
  /(?:code|otp|password|pin).*?\b(\d{6})\b/i,
  // 4-8 digit numeric codes
  /\b(\d{4,8})\b/,
  // Alphanumeric codes (e.g., "A1B2C3", "123-456")
  /\b([A-Z0-9]{3,4}-[A-Z0-9]{3,4})\b/i,
  /\b([A-Z0-9]{6,8})\b/i
];

export function extractOTP(text: string): string | null {
  for (const pattern of OTP_PATTERNS) {
    const match = text.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }
  return null;
}
