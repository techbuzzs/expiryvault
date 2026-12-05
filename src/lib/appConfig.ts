export const themes = {
  "paper-light": "Paper Light",
  "terminal-dark": "Terminal Dark",
  "tactile-pop": "Tactile Pop",
  "editorial-warm": "Editorial Warm",
  "midnight-indigo": "Midnight Indigo",
} as const;

export type Theme = keyof typeof themes;

export const APP_CONFIG = {
  APP_ID: "87",
  APP_SLUG: "expiryvault",
  APP_NAME: "Warranty & Expiry Vault",
  APP_SHORT_NAME: "ExpiryVault",
  APP_TAGLINE: "Track gadget warranties, vehicle insurance/PUC, domains, and SaaS renewals offline with .ics calendar alerts.",
  CATEGORY: "utilities",
  DEFAULT_THEME: "paper-light" as Theme,
};
