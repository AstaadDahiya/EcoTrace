import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import LogActivity from '../components/LogActivity';

describe('LogActivity Component', () => {
  const mockLogs = [
    { id: '1', date: '2025-01-01', category: 'Transport', activity: 'drove 10km', co2: 2.1 },
    { id: '2', date: '2025-01-02', category: 'Food', activity: 'ate beef', co2: 4.05 },
  ];
  const mockOnAddLog = vi.fn();
  const mockOnDeleteLog = vi.fn();

  const renderComponent = (logs = mockLogs) => {
    return render(
      <LogActivity logs={logs} onAddLog={mockOnAddLog} onDeleteLog={mockOnDeleteLog} />
    );
  };

  it('renders the Log New Activity heading', () => {
    renderComponent();
    expect(screen.getByText('Log New Activity')).toBeInTheDocument();
  });

  it('renders the activity form', () => {
    renderComponent();
    expect(screen.getByLabelText(/Category/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Activity Description/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Date/i)).toBeInTheDocument();
  });

  it('renders the activity log table with entries', () => {
    renderComponent();
    expect(screen.getByText('drove 10km')).toBeInTheDocument();
    expect(screen.getByText('ate beef')).toBeInTheDocument();
  });

  it('shows entry count', () => {
    renderComponent();
    expect(screen.getByText('2 entries total')).toBeInTheDocument();
  });

  it('renders empty state when no logs exist', () => {
    renderComponent([]);
    expect(screen.getByText('No activities logged yet')).toBeInTheDocument();
  });

  it('has proper table accessibility structure', () => {
    renderComponent();
    const table = screen.getByRole('table');
    expect(table).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').length).toBeGreaterThanOrEqual(4);
  });

  it('has delete buttons with accessible labels', () => {
    renderComponent();
    const deleteButtons = screen.getAllByRole('button', { name: /Delete activity/i });
    expect(deleteButtons.length).toBe(2);
  });

  it('calls onDeleteLog when delete button is clicked', () => {
    renderComponent();
    const deleteButtons = screen.getAllByRole('button', { name: /Delete activity/i });
    fireEvent.click(deleteButtons[0]);
    expect(mockOnDeleteLog).toHaveBeenCalledWith('1');
  });

  it('shows NLP preview area', () => {
    renderComponent();
    expect(screen.getByText(/Smart NLP Engine/i)).toBeInTheDocument();
  });

  it('has combobox role on activity input', () => {
    renderComponent();
    expect(screen.getByRole('combobox', { name: /Activity Description/i })).toBeInTheDocument();
  });

  it('submit button is disabled when input is empty', () => {
    renderComponent();
    const submitButton = screen.getByRole('button', { name: /Log activity/i });
    expect(submitButton).toBeDisabled();
  });
});
