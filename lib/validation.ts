import { z } from 'zod';

export const MOOD_VALUES = [
  'happy',
  'stressed',
  'sad',
  'tired',
  'excited',
  'lonely',
] as const;

// Blocks phone numbers (7+ digits with optional separators), emails, and URLs/links
const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const LINK_REGEX =
  /(https?:\/\/\S+|www\.\S+|\b[a-z0-9-]+\.(com|net|org|np|io|co|me|ly|gg|xyz|app|dev|info|biz)(\/\S*)?)/i;
const PHONE_REGEX = /(?:\+?\d[\d\s\-().]{6,}\d)/;

// Crisis / self-harm phrases — keep compassionate and never publish
const SELF_HARM_REGEX =
  /\b(kill\s+myself|end\s+my\s+life|want\s+to\s+die|wanna\s+die|suicid(?:e|al)|self[\s-]?harm|cut\s+myself|hurt\s+myself|don'?t\s+want\s+to\s+live|no\s+reason\s+to\s+live|better\s+off\s+dead|overdose)\b/i;

export type SafetyIssue = 'crisis' | 'email' | 'link' | 'phone' | null;

export function checkContentSafety(text: string): {
  ok: boolean;
  issue: SafetyIssue;
  message: string | null;
} {
  if (SELF_HARM_REGEX.test(text)) {
    return {
      ok: false,
      issue: 'crisis',
      message:
        'It sounds like you might be going through a really hard time. Please reach out to someone you trust or local emergency services right away.',
    };
  }
  if (EMAIL_REGEX.test(text)) {
    return {
      ok: false,
      issue: 'email',
      message:
        "For your privacy, please don't include email addresses. Remove it and try again.",
    };
  }
  if (LINK_REGEX.test(text)) {
    return {
      ok: false,
      issue: 'link',
      message:
        "For everyone's safety, links and website addresses are not allowed.",
    };
  }
  const phoneMatch = text.match(PHONE_REGEX);
  if (phoneMatch) {
    const digitsOnly = phoneMatch[0].replace(/\D/g, '');
    if (digitsOnly.length >= 7) {
      return {
        ok: false,
        issue: 'phone',
        message:
          "For your privacy, please don't include phone numbers. Remove it and try again.",
      };
    }
  }
  return { ok: true, issue: null, message: null };
}

export function isCrisisError(errMessage: string): boolean {
  return errMessage.toUpperCase().includes('CRISIS_SUPPORT');
}

export const moodPostSchema = z.object({
  mood: z.enum(MOOD_VALUES),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters.')
    .max(300, 'Message must be 300 characters or fewer.'),
  budget: z
    .number()
    .int('Budget must be a whole number of rupees.')
    .min(100, 'Minimum budget is Rs. 100.')
    .max(5000, 'Maximum budget is Rs. 5000.'),
  preferences: z.array(z.string().trim().min(1).max(30)).max(5),
});

export const recommendationSchema = z.object({
  mood_post_id: z.string().uuid(),
  note: z
    .string()
    .trim()
    .min(1, 'Please add a short encouraging note.')
    .max(300, 'Note must be 300 characters or fewer.'),
  items: z
    .array(
      z.object({
        product_id: z.string().uuid(),
        quantity: z.number().int().min(1).max(5),
      }),
    )
    .min(1, 'Pick at least 1 product.')
    .max(5, 'Pick at most 5 products.'),
});

export const reportSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, 'Please provide a brief reason (at least 3 characters).')
    .max(300, 'Reason must be 300 characters or fewer.'),
});

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,15}$/, 'Please enter a valid phone number.'),
  address: z
    .string()
    .trim()
    .min(5, 'Please enter your complete delivery address.')
    .max(300),
});
