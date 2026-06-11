import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import MyCarbon from '../components/MyCarbon';

// Mock recharts to avoid rendering issues in test environment
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }) => <div data-testid="responsive-container">{children}</div>,
  BarChart: ({ children }) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => <div data-testid="bar" />,
  XAxis: () => <div />,
  YAxis: () => <div />,
  Tooltip: () => <div />,
  PieChart: ({ children }) => <div data-testid="pie-chart">{children}</div>,
  Pie: ({ children }) => <div data-testid="pie">{children}</div>,
  Cell: () => <div />,
  Legend: () => <div />,
}));

describe('MyCarbon Component', () => {
  const today = new Date().toISOString().split('T')[0];
  const mockLogs = [
    { id: '1', date: today, category: 'Transport', activity: 'drove 10km', co2: 2.1 },
    { id: '2', date: today, category: 'Food', activity: 'ate beef', co2: 4.0 },
  ];

  it('renders streak count', () => {
    render(<MyCarbon logs={mockLogs} streak={5} badges={['First Log']} />);
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('days')).toBeInTheDocument();
  });

  it('renders Green Streak label', () => {
    render(<MyCarbon logs={mockLogs} streak={0} badges={[]} />);
    expect(screen.getByText('Green Streak')).toBeInTheDocument();
  });

  it('renders earned badges', () => {
    render(<MyCarbon logs={mockLogs} streak={3} badges={['First Log', '3-Day Streak']} />);
    expect(screen.getByText('First Log')).toBeInTheDocument();
    expect(screen.getByText('3-Day Streak')).toBeInTheDocument();
  });

  it('shows no badges message when empty', () => {
    render(<MyCarbon logs={mockLogs} streak={0} badges={[]} />);
    expect(screen.getByText(/No badges earned yet/i)).toBeInTheDocument();
  });

  it('displays weekly total stat section', () => {
    render(<MyCarbon logs={mockLogs} streak={0} badges={[]} />);
    expect(screen.getByLabelText('Weekly total emissions')).toBeInTheDocument();
  });

  it('displays projected monthly stat section', () => {
    render(<MyCarbon logs={mockLogs} streak={0} badges={[]} />);
    expect(screen.getByLabelText('Projected monthly average')).toBeInTheDocument();
  });

  it('displays vs global average comparison', () => {
    render(<MyCarbon logs={mockLogs} streak={0} badges={[]} />);
    expect(screen.getByLabelText('Comparison to global average')).toBeInTheDocument();
  });

  it('renders chart section headings', () => {
    render(<MyCarbon logs={mockLogs} streak={0} badges={[]} />);
    expect(screen.getByText(/Daily CO₂ Footprint/i)).toBeInTheDocument();
    expect(screen.getByText(/CO₂ Breakdown by Category/i)).toBeInTheDocument();
  });

  it('has proper aria-labels on sections', () => {
    render(<MyCarbon logs={mockLogs} streak={0} badges={[]} />);
    expect(screen.getByLabelText('Green streak status')).toBeInTheDocument();
    expect(screen.getByLabelText('Earned achievements')).toBeInTheDocument();
    expect(screen.getByLabelText('Carbon statistics')).toBeInTheDocument();
  });

  it('renders empty chart message when no logs', () => {
    render(<MyCarbon logs={[]} streak={0} badges={[]} />);
    expect(screen.getByText(/No activity logs recorded/i)).toBeInTheDocument();
  });

  it('has badge list with proper roles', () => {
    render(<MyCarbon logs={mockLogs} streak={0} badges={['First Log']} />);
    const badgeList = screen.getByRole('list', { name: /Achievement badges/i });
    expect(badgeList).toBeInTheDocument();
  });
});
