import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, expect, test } from 'vitest';
import { routes } from '../../app/router';
import { EMPTY_STYLE, MAX_PEOPLE } from '../../domain/people';
import { demoData } from '../../state/demo';
import { useApp } from '../../state/store';

beforeEach(async () => useApp.setState(await demoData()));

function open(...entries: string[]) {
  const router = createMemoryRouter(routes, { initialEntries: entries });
  render(<RouterProvider router={router} />);
  return router;
}
const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));
/** A button in one of the groups of the page. */
const choice = (group: string, name: string) => within(screen.getByRole('group', { name: group })).getByRole('button', { name });
const alex = () => useApp.getState().people.find((p) => p.id === 'alex')!;

test('edits save by themselves', async () => {
  open('/profile/alex');
  await screen.findByRole('group', { name: 'Shopping for' });
  await userEvent.click(choice('Shopping for', 'Any'));
  await userEvent.click(choice('Age group', '18–34'));
  await userEvent.click(choice('Age group', '55+'));
  expect(choice('Age group', '18–34')).toHaveAttribute('aria-pressed', 'false');
  await click('Increase: Temperature');
  await click('Decrease: Temperature');
  await click('Rainy');
  await click('Windy');
  expect(alex().style).toEqual({ shoppingFor: 'any', ageGroup: '55+', temperatureC: 19, conditions: ['windy'] });
  await userEvent.click(choice('Age group', '55+')); // once more takes it back
  await click('Clear: Temperature');
  expect(alex().style).toMatchObject({ ageGroup: null, temperatureC: null });
  await userEvent.type(screen.getByLabelText('Relationship'), ' of mine');
  expect(alex().relationship).toBe('Friend of mine');
});

test('a new name shows in the title, an empty one is not saved', async () => {
  open('/profile/alex');
  const field = await screen.findByLabelText('Name');
  await userEvent.clear(field);
  expect(field).toBeInvalid();
  expect(field).toHaveAccessibleDescription('Enter a name.');
  expect(alex().name).toBe('Alex');
  await userEvent.type(field, '  Sasha K ');
  expect(field).toBeValid();
  expect(alex().name).toBe('Sasha K');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sasha K');
});

test('You has no name field and no Remove', async () => {
  open('/profile/you');
  const shoppingFor = await screen.findByRole('group', { name: 'Shopping for' });
  expect(within(shoppingFor).queryByRole('button', { pressed: true })).toBeNull();
  expect(screen.queryByLabelText('Name')).toBeNull();
  expect(screen.queryByLabelText('Relationship')).toBeNull();
  expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
});

test('new person needs a name', async () => {
  const router = open('/profile', '/profile/new');
  const field = await screen.findByLabelText('Name');
  expect(field).toBeValid();
  await userEvent.type(field, '   ');
  await click('Save person');
  expect(field).toBeInvalid();
  expect(field).toHaveAccessibleDescription('Enter a name.');
  expect(field).toHaveFocus();
  expect(useApp.getState().people).toHaveLength(2);
  expect(router.state.location.pathname).toBe('/profile/new');
});

test('name is cut at 24 characters', async () => {
  open('/profile/new');
  const field = await screen.findByLabelText('Name');
  await userEvent.type(field, 'Maximiliana Konstantinopolska');
  expect(field).toHaveValue('Maximiliana Konstantinop');
});

test('new person appears in the menu and can be chosen, a double tap adds one', async () => {
  const router = open('/profile', '/profile/new');
  await userEvent.type(await screen.findByLabelText('Name'), 'Mum');
  await userEvent.click(choice('Shopping for', 'Women'));
  await userEvent.dblClick(screen.getByRole('button', { name: 'Save person' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/profile'));
  expect(useApp.getState().people.map((p) => p.name)).toEqual(['', 'Alex', 'Mum']);
  expect(useApp.getState().people[2]!.style).toEqual({ ...EMPTY_STYLE, shoppingFor: 'women' });
  expect(useApp.getState().activePersonId).toBe('you');
  await click('Styling for, account');
  await userEvent.click(within(screen.getByRole('banner')).getByRole('button', { name: /Mum/ }));
  expect(useApp.getState().people.find((p) => p.id === useApp.getState().activePersonId)!.name).toBe('Mum');
});

test('removing a person asks first', async () => {
  const router = open('/profile', '/profile/alex');
  await screen.findByLabelText('Name');
  await click('Remove Alex');
  const dialog = screen.getByRole('alertdialog', { name: 'Remove Alex?' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Keep' }));
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(alex()).toBeDefined();
  await click('Remove Alex');
  await click('Remove');
  await waitFor(() => expect(router.state.location.pathname).toBe('/profile'));
  expect(alex()).toBeUndefined();
});

test('a tap on a person chooses them, the pencil opens the details', async () => {
  const router = open('/profile');
  const main = within(await screen.findByRole('main'));
  expect(main.getByRole('button', { name: /^You/ })).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(main.getByRole('button', { name: /^Alex/ }));
  expect(main.getByRole('button', { name: /^Alex/ })).toHaveAttribute('aria-pressed', 'true');
  expect(useApp.getState().activePersonId).toBe('alex');
  await userEvent.click(main.getByRole('link', { name: 'Edit: Alex' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/profile/alex'));
});

test('Add person disappears at six people', async () => {
  const { addPerson } = useApp.getState();
  const person = { name: 'Kim', relationship: '', photoId: null, style: EMPTY_STYLE };
  while (useApp.getState().people.length < MAX_PEOPLE - 1) addPerson(person);
  const router = open('/profile');
  expect(await screen.findByRole('link', { name: 'Add person' })).toBeVisible();
  addPerson(person);
  await waitFor(() => expect(screen.queryByRole('link', { name: 'Add person' })).toBeNull());
  await router.navigate('/profile/new');
  expect(router.state.location.pathname).toBe('/profile');
});
