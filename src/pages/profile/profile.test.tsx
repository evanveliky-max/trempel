import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from 'i18next';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ApiContext } from '../../api/client';
import type { TrempelApi } from '../../api/contract';
import { createStubApi } from '../../api/stub';
import { routes } from '../../app/router';
import { demoData, emptyData } from '../../state/demo';
import { useApp } from '../../state/store';
import { LanguageSelect } from './LanguageSelect';

const stub = createStubApi({ delayMs: 0, fail: 'none' });
beforeEach(async () => useApp.setState({ ...(await demoData()), storageOk: true }));
afterEach(() => i18n.changeLanguage('en'));

function open(path: string, change: Partial<TrempelApi> = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <ApiContext value={{ ...stub, ...change }}>
      <RouterProvider router={router} />
    </ApiContext>,
  );
  return router;
}
const like = (...ids: string[]) => ids.forEach((id) => useApp.getState().react(id, 'like'));
const titles = () => screen.getAllByRole('listitem').map((li) => within(li).getAllByRole('button')[0]!.textContent);

test('liked outfits are here, the newest first, disliked and unknown ones are not', async () => {
  like('feed-coat', 'gone-from-the-shops', 'feed-dress');
  useApp.getState().react('feed-denim', 'dislike');
  open('/profile?tab=liked');
  await screen.findAllByRole('listitem');
  const [dress, coat, ...rest] = titles();
  expect(rest).toEqual([]);
  expect(dress).toMatch(/dress.*€\d/i);
  expect(coat).toMatch(/coat.*€\d/i);
});

test('an outfit without a heart leaves, Undo brings it back without asking the backend', async () => {
  like('feed-coat', 'feed-dress');
  const getByIds = vi.fn(stub.getByIds);
  open('/profile?tab=liked', { getByIds });
  await screen.findAllByRole('listitem');
  const [first] = titles();
  await userEvent.click(screen.getAllByRole('button', { name: /^Remove from liked/ })[0]!);
  expect(titles()).toHaveLength(1);
  expect(useApp.getState().reactions).toEqual({ 'feed-coat': 'like' });
  await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
  expect(titles()[0]).toBe(first);
  expect(titles()).toHaveLength(2);
  expect(getByIds).toHaveBeenCalledTimes(1);
});

test('a tap opens the liked outfits one by one, on the tapped one', async () => {
  like('feed-coat', 'feed-dress');
  const router = open('/profile?tab=liked');
  await userEvent.click(within((await screen.findAllByRole('listitem'))[1]!).getAllByRole('button')[0]!);
  await waitFor(() => expect(router.state.location.pathname).toBe('/liked/feed-coat'));
  const slides = within(await screen.findByRole('region', { name: 'Outfits, swipe up for the next one' })).getAllByRole('region');
  expect(slides.map((s) => s.getAttribute('aria-label'))).toEqual([expect.stringMatching(/dress/i), expect.stringMatching(/coat/i)]);
  // Try-on takes the outfit on the screen: the tapped one.
  await userEvent.click(screen.getByRole('button', { name: /^Try-on/ }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/try-on'));
  expect(useApp.getState().picks).toEqual(['green-coat', 'striped-knit', 'blue-jeans', 'black-boots']);
});

test('an outfit unliked in the slider stays there until the page is left', async () => {
  like('feed-coat', 'feed-dress');
  const router = open('/liked/feed-dress');
  const dress = await screen.findByRole('region', { name: /dress/i });
  await userEvent.click(within(dress).getByRole('button', { name: 'Show more like this' }));
  expect(useApp.getState().reactions).toEqual({ 'feed-coat': 'like' });
  expect(screen.getAllByRole('region', { name: /€/ })).toHaveLength(2);
  await userEvent.click(screen.getByRole('link', { name: 'Back' }));
  await waitFor(() => expect(router.state.location.search).toBe('?tab=liked'));
  await waitFor(() => expect(titles()).toHaveLength(1));
});

test('an outfit that is not liked leads to Liked', async () => {
  const router = open('/liked/feed-coat');
  await waitFor(() => expect(router.state.location.pathname).toBe('/profile'));
  expect(router.state.location.search).toBe('?tab=liked');
});

test('the clothes of a liked outfit can be shared and copied', async () => {
  like('look-dress');
  open('/liked/look-dress');
  await userEvent.click(await screen.findByRole('button', { name: /\d items.*Show items$/ }));
  const sheet = screen.getByRole('dialog', { name: 'In this outfit' });
  expect(within(sheet).getByRole('button', { name: 'Share photo' })).toBeVisible();
  expect(within(sheet).getByRole('button', { name: 'Copy links' })).toBeVisible();
});

test('a liked outfit shows its photo from the feed', async () => {
  useApp.setState({ reactions: { 'look-dress': 'like' } });
  open('/profile?tab=liked');
  const card = await screen.findByRole('button', { name: /^Blue dress/ });
  expect([...card.querySelectorAll('img')].map((i) => i.src)).toEqual([expect.stringContaining('look-dress')]);
});

test('nothing liked: the way to the feed, and no question to the backend', async () => {
  const getByIds = vi.fn(stub.getByIds);
  const router = open('/profile?tab=liked', { getByIds });
  await userEvent.click(await screen.findByRole('link', { name: 'Open feed' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  expect(getByIds).not.toHaveBeenCalled();
});

test('liked outfits that did not load can be asked for again', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  like('feed-coat');
  open('/profile?tab=liked', { getByIds: vi.fn(stub.getByIds).mockRejectedValueOnce(new Error('no')) });
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('listitem')).toBeVisible();
});

test('Delete my data asks first, then only an empty You is left', async () => {
  like('feed-coat');
  useApp.setState({ picks: ['green-coat'], thread: { messages: [{ id: '1', kind: 'user', text: 'Hi' }] } });
  open('/profile?tab=data');
  await userEvent.click(await screen.findByRole('button', { name: 'Delete my data' }));
  const before = useApp.getState();
  await userEvent.click(screen.getByRole('button', { name: 'Keep my data' }));
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(useApp.getState()).toBe(before);
  await userEvent.click(screen.getByRole('button', { name: 'Delete my data' }));
  await userEvent.click(within(screen.getByRole('alertdialog', { name: 'Delete everything on this phone?' })).getByRole('button', { name: 'Delete' }));
  expect(await screen.findByText('Everything is deleted')).toBeVisible();
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(useApp.getState()).toMatchObject(emptyData());
});

test('the language can be chosen only when there is a choice', async () => {
  const { rerender } = render(<LanguageSelect locales={['en']} />);
  expect(screen.queryByRole('combobox')).toBeNull();
  rerender(<LanguageSelect locales={['en', 'de']} />);
  const select = screen.getByLabelText('Language');
  expect(within(select).getAllByRole('option').map((o) => o.textContent)).toEqual(['English', 'Deutsch']);
  await userEvent.selectOptions(select, 'Deutsch');
  expect(i18n.language).toBe('de');
  expect(localStorage.getItem('trempel-locale')).toBe('de');
  localStorage.clear();
});

test('says once that this browser saves nothing', async () => {
  useApp.setState({ storageOk: false });
  const router = open('/profile/alex');
  // The message and the page itself.
  await waitFor(() => expect(screen.getAllByText('Your changes won’t be saved in this browser.')).toHaveLength(2));
  expect(screen.queryByText('Changes save by themselves in this browser.')).toBeNull();
  await act(() => router.navigate('/profile'));
  expect(screen.getAllByText('Your changes won’t be saved in this browser.')).toHaveLength(1);
});
