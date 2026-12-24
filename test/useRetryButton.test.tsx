import { useLayoutEffect, useState } from 'react';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useRetryButton } from '../src/components/useRetryButton';

/** Exercise a visitor retrying as soon as the error becomes interactive. */
function FailedRead({ pending }: { pending: boolean }) {
  const [requested, setRequested] = useState(false);
  const loading = requested && pending;
  const retry = useRetryButton(loading, () => setRequested(true));
  useLayoutEffect(() => {
    const button = screen.getByRole('button');
    button.focus();
    button.click();
  }, []);
  return loading ? (
    <span role="status">Loading</span>
  ) : (
    <button {...retry}>Retry</button>
  );
}

it('restores focus even if a retry begins before passive effects run', () => {
  const view = render(<FailedRead pending />);
  expect(screen.getByRole('status')).toBeVisible();
  view.rerender(<FailedRead pending={false} />);
  expect(screen.getByRole('button')).toHaveFocus();
});

it('keeps focus on another control selected while retrying', () => {
  const read = (pending: boolean) => (
    <>
      <input aria-label="Search" />
      <FailedRead pending={pending} />
    </>
  );
  const view = render(read(true));
  const search = screen.getByRole('textbox');
  search.focus();
  view.rerender(read(false));
  expect(search).toHaveFocus();
});
