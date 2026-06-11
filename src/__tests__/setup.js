import '@testing-library/jest-dom';

// Mock scrollIntoView for jsdom (not implemented in jsdom)
window.HTMLElement.prototype.scrollIntoView = function () {};
