import { useState } from 'react';
import { createHashRouter, RouterProvider } from 'react-router';
import { routes } from './app/router';

export function App() {
  // Made on the first render: the routes check the saved data, which is loaded before that.
  const [router] = useState(() => createHashRouter(routes));
  return <RouterProvider router={router} />;
}
