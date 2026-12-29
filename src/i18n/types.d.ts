import 'i18next';
import type common from '../locales/en/common.json';
import type feed from '../locales/en/feed.json';

// A new file in src/locales/en gets a line here: then a typo in a key fails the type check.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: { common: typeof common; feed: typeof feed };
  }
}
