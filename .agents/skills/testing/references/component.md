# Component & Route Integration Example

Use `@testing-library/react` with `@testing-library/user-event` (`userEvent.setup()`). Keep interactions outside `waitFor`, and query by accessible roles/labels first.

## Pure UI Component

```tsx
import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { ErrorMessages } from '~shared/ui/error-messages/error-messages.ui';

describe('ErrorMessages', () => {
  it('renders field errors and strips the body prefix', () => {
    render(
      <ErrorMessages
        errors={{
          email: ['is invalid'],
          body: ['Invalid credentials'],
        }}
      />,
    );

    expect(screen.getByText('email is invalid')).toBeInTheDocument();
    expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
  });

  it('renders nothing when errors object is empty', () => {
    const { container } = render(<ErrorMessages errors={{}} />);

    expect(container).toBeEmptyDOMElement();
  });
});
```

## Route / Fetcher / Action Integration

For pages using React Router 7 loaders, actions, or `useFetcher`, mount them inside `createMemoryRouter` and `RouterProvider` (wrapped in a fresh `QueryClientProvider` with `retry: false` when React Query is involved):

- Stub HTTP at the network boundary with the shared `mswServer` from `~shared/lib/test/msw-server` (`mswServer.listen({ onUnhandledRequest: 'error' })` / `mswServer.resetHandlers()` / `mswServer.close()`). Note that `jest.config.js` sets `__API_URL__` to `'http://api.test/api'`, so handlers match `http://api.test/api/...`.
- Provide `HydrateFallback: () => null` on test routes that define a `loader` to avoid React Router hydration fallback warnings.
- Keep the route's loader, action, Zod validation, and component wired together so the test exercises the real path.
- For optimistic UI (such as favorite/follow buttons), hold the action or HTTP response with a controlled promise, assert the optimistic label/count while pending, then resolve or reject and assert the settled state.
- Avoid universal mega-wrappers that silently register unrelated routes or fake auth state for every test.
