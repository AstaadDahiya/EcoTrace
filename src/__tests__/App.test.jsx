import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';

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

// Mock import.meta.env
vi.stubGlobal('import.meta', { env: { VITE_GEMINI_API_KEY: '' } });

describe('App Component', () => {
  it('renders the EcoTrace logo and title', () => {
    render(<App />);
    expect(screen.getByText('EcoTrace')).toBeInTheDocument();
  });

  it('renders navigation tabs', () => {
    render(<App />);
    expect(screen.getAllByText('Log Activity').length).toBeGreaterThan(0);
    expect(screen.getAllByText('My Carbon').length).toBeGreaterThan(0);
    expect(screen.getAllByText('AI Advisor').length).toBeGreaterThan(0);
  });

  it('defaults to Log Activity tab', () => {
    render(<App />);
    expect(screen.getByText('Log New Activity')).toBeInTheDocument();
  });

  it('switches to My Carbon tab', () => {
    render(<App />);
    const myCarbonTabs = screen.getAllByRole('tab', { name: /My Carbon/i });
    fireEvent.click(myCarbonTabs[0]);
    expect(screen.getByText('Green Streak')).toBeInTheDocument();
  });

  it('switches to AI Advisor tab', () => {
    render(<App />);
    const advisorTabs = screen.getAllByRole('tab', { name: /AI Advisor/i });
    fireEvent.click(advisorTabs[0]);
    expect(screen.getByText(/AI Advisor & Weekly Insights/i)).toBeInTheDocument();
  });

  it('renders skip navigation link', () => {
    render(<App />);
    expect(screen.getByText('Skip to main content')).toBeInTheDocument();
  });

  it('renders footer with copyright', () => {
    render(<App />);
    expect(screen.getByText(/EcoTrace. Supporting India/i)).toBeInTheDocument();
  });

  it('renders main content area with proper id', () => {
    render(<App />);
    expect(document.getElementById('main-content')).toBeInTheDocument();
  });

  it('has correct aria-labels on navigation', () => {
    render(<App />);
    expect(screen.getByLabelText('Main navigation')).toBeInTheDocument();
  });
});
