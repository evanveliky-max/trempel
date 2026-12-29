/** The draft (/trempel/draft/) has the same origin as the real app. Another name keeps it away from people's data. */
const APP = import.meta.env.BASE_URL.endsWith('/draft/') ? 'trempel-draft' : 'trempel';

/** Of the database, and of the channel between tabs. */
export const DATABASE = APP;
export const LOCALE_KEY = `${APP}-locale`;
export const SCROLL_KEY = `${APP}-scroll`;
