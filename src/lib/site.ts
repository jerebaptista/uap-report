const defaultSiteUrl = "https://uapreport.app";

export function getSiteUrl(): URL {
  return new URL(process.env.SITE_URL || defaultSiteUrl);
}

export function getContactEmail(): string | undefined {
  return process.env.CONTACT_EMAIL || undefined;
}
