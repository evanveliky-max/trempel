import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import 'fake-indexeddb/auto';
import { afterEach } from 'vitest';
import { initI18n } from './i18n';

// jsdom has no object URLs (Vitest's own ones cannot read its Blobs) and no modal dialogs. Real ones are checked in tests/e2e.
let urls = 0;
URL.createObjectURL = () => `blob:test-${++urls}`;
URL.revokeObjectURL = () => {};
window.matchMedia ??= () => ({ matches: false }) as MediaQueryList;
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false;
};

window.scrollTo = () => {}; // jsdom only prints that it cannot scroll

await initI18n('en');
afterEach(cleanup);
