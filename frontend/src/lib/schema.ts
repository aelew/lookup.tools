import { z } from 'zod';

const DOMAIN_REGEX =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/;

const PHONE_REGEX = /^\+?[\d\s().-]+$/;

// 10-digit numbers without a country code are treated as US or Canadian
function normalizePhone(value: string) {
  if (!PHONE_REGEX.test(value)) {
    return null;
  }

  const digits = value.replace(/\D/g, '');
  let e164 = digits;

  if (!value.startsWith('+')) {
    if (/^[2-9]\d{9}$/.test(digits)) {
      e164 = `1${digits}`;
    } else {
      e164 = digits.replace(/^(00|011)/, '');
    }
  }

  return /^[1-9]\d{6,14}$/.test(e164) ? `+${e164}` : null;
}

const m = (type: string) => `Please enter a valid ${type}.`;

export const QUERY_SCHEMAS = {
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .refine((d) => DOMAIN_REGEX.test(d), { error: m('domain') }),

  email: z
    .email({
      message: m('email address')
    })
    .trim()
    .toLowerCase(),

  ip: z.union(
    [z.ipv4(), z.ipv6()], //
    { error: m('IP address') }
  ),

  // the router parses an all-digit search param as a number
  phone: z.union([z.string(), z.number()]).transform((value, ctx) => {
    const phone = normalizePhone(String(value).trim());

    if (!phone) {
      ctx.addIssue({
        code: 'custom',
        message:
          'Please enter a valid phone number. Include the country code if it is outside the US or Canada.'
      });

      return z.NEVER;
    }

    return phone;
  })
};

export type QueryType = keyof typeof QUERY_SCHEMAS;
