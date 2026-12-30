import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { LoadingImage } from './LoadingImage';
import { LoadState } from './LoadState';
import { Sheet } from './Sheet';
import { Stepper } from './Stepper';
import { showToast, Toaster } from './Toast';

afterEach(() => vi.useRealTimers());

describe('Stepper', () => {
  function Demo({ start, onChange }: { start: number | null; onChange: (v: number | null) => void }) {
    const [value, setValue] = useState(start);
    return (
      <Stepper
        label="Temperature"
        value={value}
        onChange={(v) => {
          setValue(v);
          onChange(v);
        }}
      />
    );
  }

  test('first tap gives 20, arrows step, clear goes back to not set', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Demo start={null} onChange={onChange} />);
    const spin = screen.getByRole('spinbutton', { name: 'Temperature' });
    expect(spin).toHaveAttribute('aria-valuetext', 'Not set');
    expect(screen.queryByRole('button', { name: 'Clear: Temperature' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Increase: Temperature' }));
    expect(onChange).toHaveBeenLastCalledWith(20);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(spin).toHaveAttribute('aria-valuenow', '20');

    spin.focus();
    await user.keyboard('{ArrowUp}');
    expect(onChange).toHaveBeenLastCalledWith(21);
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(onChange).toHaveBeenLastCalledWith(19);

    await user.click(screen.getByRole('button', { name: 'Clear: Temperature' }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  test('holding keeps stepping, letting go stops and does not add one more', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(<Demo start={20} onChange={onChange} />);
    const plus = screen.getByRole('button', { name: 'Increase: Temperature' });
    fireEvent.pointerDown(plus);
    act(() => void vi.advanceTimersByTime(399));
    expect(onChange).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1 + 80 * 2));
    expect(onChange).toHaveBeenLastCalledWith(23);
    fireEvent.pointerUp(plus);
    fireEvent.click(plus);
    act(() => void vi.advanceTimersByTime(1000));
    expect(onChange).toHaveBeenLastCalledWith(23);
    // The next short tap works again.
    fireEvent.pointerDown(plus);
    fireEvent.pointerUp(plus);
    fireEvent.click(plus);
    expect(onChange).toHaveBeenLastCalledWith(24);
  });
});

describe('Sheet', () => {
  test('is a named dialog only while open', () => {
    const { rerender } = render(<Sheet open={false} title="Filters" onClose={() => {}}>x</Sheet>);
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(<Sheet open title="Filters" onClose={() => {}}>x</Sheet>);
    expect(screen.getByRole('dialog', { name: 'Filters' })).toHaveTextContent('x');
  });

  test('Escape, the cross and a tap outside close it, a tap inside does not', async () => {
    const onClose = vi.fn();
    render(<Sheet open title="Filters" onClose={onClose}><p>inside</p></Sheet>);
    const dialog = screen.getByRole('dialog');
    await userEvent.click(screen.getByText('inside'));
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent(dialog, new Event('cancel', { cancelable: true })); // what a browser sends on Escape
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});

describe('Toast', () => {
  test('shows the text, runs the action once and goes away', async () => {
    const run = vi.fn();
    render(<Toaster />);
    act(() => showToast('Your picks were replaced', { label: 'Undo', run }));
    expect(screen.getByRole('status')).toHaveTextContent('Your picks were replaced');
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(run).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  test('goes away by itself, a newer one gets its full time', () => {
    vi.useFakeTimers();
    render(<Toaster />);
    act(() => showToast('one'));
    act(() => void vi.advanceTimersByTime(4000));
    act(() => showToast('two'));
    act(() => void vi.advanceTimersByTime(4000));
    expect(screen.getByRole('status')).toHaveTextContent('two');
    act(() => void vi.advanceTimersByTime(2000));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});

test('a failed load offers to try again', async () => {
  const onRetry = vi.fn();
  render(<LoadState state="error" onRetry={onRetry} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.');
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(onRetry).toHaveBeenCalled();
});

test('a picture shows a hanger until it is there, and a still one if it cannot be loaded', () => {
  const { container, rerender } = render(<LoadingImage hanger={40} src="a.jpg" alt="Coat" />);
  const hanger = () => container.querySelector('svg');
  expect(hanger()).toBeInTheDocument();
  fireEvent.load(screen.getByRole('img', { name: 'Coat' }));
  expect(hanger()).not.toBeInTheDocument();
  rerender(<LoadingImage hanger={40} src="b.jpg" alt="Coat" />);
  expect(hanger()).toBeInTheDocument();
  expect(container.querySelector('.animate-draw')).toBeInTheDocument();
  fireEvent.error(screen.getByRole('img', { name: 'Coat' }));
  expect(hanger()).toBeInTheDocument();
  expect(container.querySelector('.animate-draw')).not.toBeInTheDocument();
});
