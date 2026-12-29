import 'i18next';
import type card from '../locales/en/card.json';
import type catalog from '../locales/en/catalog.json';
import type chat from '../locales/en/chat.json';
import type common from '../locales/en/common.json';
import type feed from '../locales/en/feed.json';
import type profile from '../locales/en/profile.json';
import type tryOn from '../locales/en/tryOn.json';

// A new file in src/locales/en gets a line here: then a typo in a key fails the type check.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: { card: typeof card; catalog: typeof catalog; chat: typeof chat; common: typeof common; feed: typeof feed; profile: typeof profile; tryOn: typeof tryOn };
  }
}
