import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, redirect, replace, type RouteObject } from 'react-router';
import { foundCard } from '../card/found';
import { MAX_PEOPLE } from '../domain/people';
import { CardPage } from '../pages/card';
import { CatalogPage } from '../pages/catalog';
import { CatalogOutfitPage } from '../pages/catalog-outfit';
import { ChatPage } from '../pages/chat';
import { ConversationPage } from '../pages/conversation';
import { FeedPage } from '../pages/feed';
import { LikedPage } from '../pages/liked';
import { NewPersonPage } from '../pages/new-person';
import { PersonPage } from '../pages/person';
import { ProfilePage } from '../pages/profile';
import { RestorePage } from '../pages/restore';
import { ResultPage } from '../pages/result';
import { TryOnPage } from '../pages/try-on';
import type { AppData } from '../state/appData';
import { useApp } from '../state/store';
import { showToast, Toaster } from '../ui/Toast';
import { ErrorPage } from './ErrorPage';

/** Whether a page is already shown. */
let started = false;

function Root() {
  const { t } = useTranslation();
  const storageOk = useApp((s) => s.storageOk);
  useEffect(() => {
    started = true;
  }, []);
  useEffect(() => {
    if (!storageOk) showToast(t('notSaved'));
  }, [storageOk, t]);
  return (
    <>
      <Outlet />
      <Toaster />
    </>
  );
}

/** The first address of a visit is replaced: otherwise Back would lead to it, and from there here again. */
const leadTo = (path: string) => (started ? redirect(path) : replace(path));

/** Lets the page open only with the data it needs, otherwise leads to the nearest page that works. */
const needs =
  (ready: (state: AppData, id: string | undefined) => boolean, otherwise: string): RouteObject['loader'] =>
  ({ params }) =>
    ready(useApp.getState(), params.id) ? null : leadTo(otherwise);

export const routes: RouteObject[] = [
  {
    element: <Root />,
    errorElement: <ErrorPage />,
    HydrateFallback: () => null,
    children: [
      { path: '/', element: <FeedPage /> },
      // The tab leads to the last conversation. Its Back starts a new one.
      { path: '/chat', element: <ChatPage />, loader: needs((s) => !s.thread, '/chat/current') },
      { path: '/chat/current', element: <ConversationPage />, loader: needs((s) => !!s.thread, '/chat') },
      { path: '/catalog', element: <CatalogPage /> },
      {
        path: '/catalog/outfit',
        element: <CatalogOutfitPage />,
        loader: needs((s) => !!s.thread?.messages.some((m) => m.kind === 'outfit'), '/catalog'),
      },
      { path: '/try-on', element: <TryOnPage /> },
      { path: '/try-on/result', element: <ResultPage />, loader: needs((s) => !!s.result, '/try-on') },
      { path: '/profile', element: <ProfilePage /> },
      { path: '/liked/:id', element: <LikedPage />, loader: needs((s, id) => s.reactions[id ?? ''] === 'like', '/profile?tab=liked') },
      { path: '/profile/new', element: <NewPersonPage />, loader: needs((s) => s.people.length < MAX_PEOPLE, '/profile') },
      { path: '/profile/:id', element: <PersonPage />, loader: needs((s, id) => s.people.some((p) => p.id === id), '/profile') },
      { path: '/card', element: <CardPage /> },
      { path: '/restore', element: <RestorePage />, loader: needs(() => !!foundCard(), '/profile?tab=data') },
      { path: '*', loader: () => leadTo('/') },
    ],
  },
];
