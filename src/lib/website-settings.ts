export const settingsLocales = ['fa', 'en', 'ar', 'zh'] as const;
export const contactOwners = ['brand', 'ardalan', 'erfan'] as const;
export const contactChannels = ['email', 'phone', 'social'] as const;
const statuses = ['draft', 'published'] as const;

export type SettingsLocale = typeof settingsLocales[number];
export type SettingsStatus = typeof statuses[number];
export type WebsiteSettings = {
  locale: SettingsLocale;
  status: SettingsStatus;
  brand_name: string;
  brand_copy: string;
  seo_title: string;
  seo_description: string;
};
export type WebsiteContact = {
  locale: SettingsLocale;
  status: SettingsStatus;
  owner_key: typeof contactOwners[number];
  contact_key: string;
  label: string;
  channel: typeof contactChannels[number];
  destination: string;
};

export const publicSettingsFields = 'locale,status,brand_name,brand_copy,seo_title,seo_description';
export const publicContactFields = 'locale,status,owner_key,contact_key,label,channel,destination';

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}
function text(value: unknown, max: number, required = false): value is string {
  return typeof value === 'string' && !value.includes('\0') &&
    [...value].length <= max && (!required || Boolean(value.trim()));
}
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
const destinations = {
  email: /^[A-Za-z0-9._+%-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/,
  phone: /^\+[1-9][0-9]{7,14}$/,
  social: /^https:\/\/[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+(?:\/[A-Za-z0-9._~/%+-]*)?$/,
};

export function readWebsiteSettings(value: unknown, state: SettingsStatus): WebsiteSettings | null {
  if (!record(value)) return null;
  const { locale, status, brand_name, brand_copy, seo_title, seo_description } = value;
  if (!oneOf(locale, settingsLocales) || status !== state ||
      !text(brand_name, 160, true) || !text(brand_copy, 3000) ||
      !text(seo_title, 160) || !text(seo_description, 320)) return null;
  return { locale, status: state, brand_name, brand_copy, seo_title, seo_description };
}

export function readWebsiteContact(value: unknown, state: SettingsStatus): WebsiteContact | null {
  if (!record(value)) return null;
  const { locale, status, owner_key, contact_key, label, channel, destination } = value;
  if (!oneOf(locale, settingsLocales) || status !== state || !oneOf(owner_key, contactOwners) ||
      !text(contact_key, 64, true) || contact_key !== contact_key.trim() ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(contact_key) || !text(label, 120, true) ||
      !oneOf(channel, contactChannels) || !text(destination, 512, true) ||
      destination !== destination.trim() || !destinations[channel].test(destination)) return null;
  return { locale, status: state, owner_key, contact_key, label, channel, destination };
}
