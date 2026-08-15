// ============================================================
// OTP Parser — context-aware regex extraction
// ============================================================

// These patterns are tried IN ORDER. First match wins.
// Always try keyword-anchored patterns before generic ones.

// Blacklist: numbers that look like years, times, or dates
const YEAR_PATTERN = /\b(19|20)\d{2}\b/g;
const TIME_PATTERN = /\b\d{1,2}:\d{2}(:\d{2})?\b/g;
const DATE_PATTERN = /\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/g;

function stripFalsePositives(text: string): string {
  return text
    .replace(YEAR_PATTERN, ' ')
    .replace(TIME_PATTERN, ' ')
    .replace(DATE_PATTERN, ' ');
}

// Keyword-anchored patterns: look for the number NEAR an OTP keyword
const KEYWORD_ANCHORED_PATTERNS = [
  // "your code is 999074", "verification code: 999074", "OTP is 999074"
  /(?:code|otp|passcode|password|pin|token|verification)[^\d]{0,30}(\d{4,8})/i,
  // "999074 is your code"
  /(\d{4,8})[^\d]{0,20}(?:is your|is the)[^\d]{0,20}(?:code|otp|pin|password)/i,
  // Common format "Use 999074 to"
  /(?:use|enter|input)\s+(\d{4,8})/i,
];

// Fallback: generic numeric patterns on cleaned text (after stripping years/times)
const GENERIC_PATTERNS = [
  /\b(\d{6})\b/,       // 6-digit (most common OTP)
  /\b(\d{8})\b/,       // 8-digit
  /\b([A-Z0-9]{3,4}-[A-Z0-9]{3,4})\b/i, // "ABC-123" format
  /\b(\d{4})\b/,       // 4-digit (last resort)
];

export function extractOTP(text: string): string | null {
  if (!text || text.length === 0) return null;

  // Step 1: Try keyword-anchored patterns first (highest confidence)
  for (const pattern of KEYWORD_ANCHORED_PATTERNS) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const code = match[1];
      // Sanity check: not a year
      if (/^(19|20)\d{2}$/.test(code)) continue;
      return code;
    }
  }

  // Step 2: Strip known false positives before generic search
  const cleanedText = stripFalsePositives(text);

  // Step 3: Try generic patterns on cleaned text
  for (const pattern of GENERIC_PATTERNS) {
    const match = cleanedText.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}
