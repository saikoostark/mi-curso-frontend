import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pager } from './pager';

describe('Pager', () => {
  it('renders nothing for a single page', () => {
    const { container } = render(
      <Pager page={1} totalPages={1} onChange={vi.fn()} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when there are no pages at all', () => {
    const { container } = render(
      <Pager page={1} totalPages={0} onChange={vi.fn()} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the current position and disables Previous on the first page', () => {
    render(<Pager page={1} totalPages={5} onChange={vi.fn()} />);

    expect(screen.getByText('Page 1 of 5')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /next/i })).toBeEnabled();
  });

  it('disables Next on the last page', () => {
    render(<Pager page={5} totalPages={5} onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /previous/i })).toBeEnabled();
  });

  it('reports the neighbouring page when either button is used', async () => {
    const onChange = vi.fn();
    render(<Pager page={3} totalPages={5} onChange={onChange} />);

    await userEvent.click(screen.getByRole('button', { name: /previous/i }));
    await userEvent.click(screen.getByRole('button', { name: /next/i }));

    expect(onChange.mock.calls).toEqual([[2], [4]]);
  });

  it('does not fire onChange for a disabled button', async () => {
    const onChange = vi.fn();
    render(<Pager page={1} totalPages={5} onChange={onChange} />);

    await userEvent.click(screen.getByRole('button', { name: /previous/i }));

    expect(onChange).not.toHaveBeenCalled();
  });
});
