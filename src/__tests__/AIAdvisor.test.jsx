import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import AIAdvisor from '../components/AIAdvisor';

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: vi.fn((key) => store[key] || null),
    setItem: vi.fn((key, value) => { store[key] = value; }),
    removeItem: vi.fn((key) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
  };
})();
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

describe('AIAdvisor Component', () => {
  const mockLogs = [
    { id: '1', date: '2025-01-01', category: 'Transport', activity: 'drove 10km', co2: 2.1 },
  ];

  it('renders AI Advisor heading', () => {
    render(<AIAdvisor logs={mockLogs} />);
    expect(screen.getByText(/AI Advisor & Weekly Insights/i)).toBeInTheDocument();
  });

  it('renders Generate Weekly Report button', () => {
    render(<AIAdvisor logs={mockLogs} />);
    expect(screen.getByRole('button', { name: /Generate weekly carbon report/i })).toBeInTheDocument();
  });

  it('renders chat container with proper aria-label', () => {
    render(<AIAdvisor logs={mockLogs} />);
    expect(screen.getByLabelText('AI Eco-Advisor Chat')).toBeInTheDocument();
  });

  it('renders empty chat state', () => {
    render(<AIAdvisor logs={mockLogs} />);
    expect(screen.getByText(/Start a conversation/i)).toBeInTheDocument();
  });

  it('renders quick action buttons', () => {
    render(<AIAdvisor logs={mockLogs} />);
    expect(screen.getByRole('button', { name: /Analyze my week/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Suggest easiest/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /How do I offset/i })).toBeInTheDocument();
  });

  it('renders chat input field', () => {
    render(<AIAdvisor logs={mockLogs} />);
    expect(screen.getByLabelText(/Chat message input/i)).toBeInTheDocument();
  });

  it('renders send button', () => {
    render(<AIAdvisor logs={mockLogs} />);
    expect(screen.getByRole('button', { name: /Send message/i })).toBeInTheDocument();
  });

  it('has chat messages area with role log', () => {
    render(<AIAdvisor logs={mockLogs} />);
    expect(screen.getByRole('log')).toBeInTheDocument();
  });

  it('has quick actions grouped with proper role', () => {
    render(<AIAdvisor logs={mockLogs} />);
    expect(screen.getByRole('group', { name: /Quick prompt actions/i })).toBeInTheDocument();
  });

  it('has form with accessible label', () => {
    render(<AIAdvisor logs={mockLogs} />);
    const form = screen.getByRole('form', { name: /Send a message/i });
    expect(form).toBeInTheDocument();
  });

  it('displays Gemini 2.0 Flash Online status', () => {
    render(<AIAdvisor logs={mockLogs} />);
    expect(screen.getByText('Gemini 2.0 Flash Online')).toBeInTheDocument();
  });
});
