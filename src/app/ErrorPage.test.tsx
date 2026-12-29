import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, test, vi } from 'vitest';
import { routes } from './router';

const Broken = () => {
  throw new Error('secret detail');
};

test('a broken page says so in plain words and the way out still works', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const router = createMemoryRouter([{ ...routes[0]!, index: false, children: [{ path: '/', element: <Broken /> }, { path: '/catalog', element: <p>Clothes</p> }] }]);
  render(<RouterProvider router={router} />);
  expect(await screen.findByRole('heading', { name: 'Something went wrong.' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  expect(screen.queryByText(/secret detail/)).toBeNull();
  screen.getByRole('link', { name: 'Catalog' }).click();
  expect(await screen.findByText('Clothes')).toBeInTheDocument();
});
