import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { emptyData } from '../state/demo';
import { useApp } from '../state/store';
import { displayName } from './displayName';
import { routes } from './router';

const alex = { ...emptyData().people[0]!, id: 'alex', name: 'Alex', relationship: 'Friend' };
beforeEach(() => useApp.setState({ ...emptyData(), people: [...emptyData().people, alex] }));

async function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  await screen.findByRole('main');
  return router;
}

test('You is translated, unless it has a name of its own', () => {
  const [you, friend] = useApp.getState().people;
  const t = (key: string) => `<${key}>`;
  expect(displayName(you!, t as never)).toBe('<you>');
  expect(displayName(friend!, t as never)).toBe('Alex');
});

test('choosing a person changes who we style and closes the menu', async () => {
  await open('/catalog');
  const button = screen.getByRole('button', { name: 'Styling for, account' });
  expect(button).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(button);
  expect(screen.getByRole('button', { name: /^You/ })).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(screen.getByRole('button', { name: /Alex/ }));
  expect(useApp.getState().activePersonId).toBe('alex');
  expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(button).toHaveFocus();
});

test('Escape closes the menu', async () => {
  await open('/catalog');
  await userEvent.click(screen.getByRole('button', { name: 'Styling for, account' }));
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('button', { name: /Alex/ })).toBeNull();
});

test('Account in the menu opens the people', async () => {
  const router = await open('/catalog');
  await userEvent.click(screen.getByRole('button', { name: 'Styling for, account' }));
  await userEvent.click(screen.getByRole('link', { name: 'Account' }));
  await waitFor(() => expect(router.state.location).toMatchObject({ pathname: '/profile', search: '' }));
});

test.each([
  ['/', 'Feed'],
  ['/chat', 'Chat'],
  ['/catalog', 'Catalog'],
  ['/try-on', 'Try-on'],
])('%s is marked as %s in the navigation', async (path, name) => {
  await open(path);
  const nav = screen.getByRole('navigation', { name: 'Main' });
  const current = within(nav).getAllByRole('link').filter((a) => a.getAttribute('aria-current') === 'page');
  expect(current.map((a) => a.getAttribute('aria-label'))).toEqual([name]);
});

test.each(['/profile', '/profile/alex', '/card'])('%s belongs to no tab', async (path) => {
  await open(path);
  expect(within(screen.getByRole('navigation', { name: 'Main' })).queryByRole('link', { current: 'page' })).toBeNull();
});

test('the try-on tab says how many clothes are picked', async () => {
  useApp.setState({ picks: ['navy-blazer', 'blue-jeans'] });
  await open('/');
  const tab = screen.getByRole('link', { name: /^Try-on ?2 ?pieces$/ });
  expect(tab).toHaveTextContent('2');
  act(() => useApp.setState({ picks: [] }));
  expect(tab).toHaveAccessibleName('Try-on');
  expect(tab).toHaveTextContent('');
});

test('Back returns where you came from, and to the fallback after a direct entry', async () => {
  const router = await open('/profile/alex');
  await userEvent.click(screen.getByRole('link', { name: 'Back' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/profile'));
  await act(() => router.navigate('/catalog'));
  await act(() => router.navigate('/profile/alex'));
  await userEvent.click(await screen.findByRole('link', { name: 'Back' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/catalog'));
});
