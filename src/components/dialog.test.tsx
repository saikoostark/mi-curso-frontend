import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './dialog';

describe('Dialog', () => {
  it('renders nothing while closed', () => {
    render(
      <Dialog open={false} title="Delete course" onClose={vi.fn()}>
        <p>Are you sure?</p>
      </Dialog>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders an accessible modal with its title and children', () => {
    render(
      <Dialog open title="Delete course" onClose={vi.fn()}>
        <p>Are you sure?</p>
      </Dialog>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Delete course' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: 'Delete course' })).toBeInTheDocument();
    expect(screen.getByText('Are you sure?')).toBeInTheDocument();
  });

  it('closes on Escape', async () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="Settings" onClose={onClose}>
        body
      </Dialog>,
    );

    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes on backdrop mouse-down but not on a panel click', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Dialog open title="Settings" onClose={onClose}>
        <p>inside</p>
      </Dialog>,
    );

    fireEvent.mouseDown(screen.getByText('inside'));
    expect(onClose).not.toHaveBeenCalled();

    const overlay = container.firstElementChild as HTMLElement;
    fireEvent.mouseDown(overlay);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes from the labelled close button', async () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="Settings" onClose={onClose}>
        body
      </Dialog>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('stops listening for Escape after unmounting', async () => {
    const onClose = vi.fn();
    const { unmount } = render(
      <Dialog open title="Settings" onClose={onClose}>
        body
      </Dialog>,
    );

    unmount();
    await userEvent.keyboard('{Escape}');

    expect(onClose).not.toHaveBeenCalled();
  });
});
