# EcoTrace — Carbon Footprint Tracker & Advisor

EcoTrace is a single-page React application designed to help individuals monitor, analyze, and optimize their daily carbon footprint. It features an interactive activity logger, dynamic charts, gamified streaks, and an AI-powered ecological advisor.

🔗 **Live Demo**: [https://ecotrace-576b1.web.app](https://ecotrace-576b1.web.app)

## Chosen Vertical
**Personal Carbon Tracker** (Web Hackathon Submission)

---

## How It Works
1. **Log Activity**: Users enter daily tasks in the logger (e.g., transport distance, food choices, or energy consumption). The app features a **Smart Natural Language Parser** that parses text in real-time to auto-select the category, detect counts/distances, and estimate the carbon footprint before submitting.
2. **My Carbon Dashboard**: Computes daily statistics, visualizes the past 7 days of emissions in a bar chart, shows category breakdowns in a donut chart, and displays stat indicators relative to global daily averages.
3. **Green Streak & Achievements**: Gamified streak tracker that counts consecutive days with emissions under 3.5kg. Unlocks visual badges (First Log, 3-Day Streak, Low Emission Day) that persist in localStorage.
4. **AI Advisor Chat & Weekly Report**: A multi-turn conversation advisor using direct Gemini 2.0 Flash API calls. Injects the user's logged activities into system instructions for fully personalized eco-coaching (customized for users in India). Users can also generate structured weekly summaries and recommended actions at the click of a button.

---

## Architecture

```
src/
├── App.jsx                    # Root component with tab navigation & state
├── main.jsx                   # Entry point with ErrorBoundary wrapper
├── index.css                  # Global styles with Tailwind CSS v4
├── components/
│   ├── LogActivity.jsx        # Activity logger with NLP parser & autocomplete
│   ├── MyCarbon.jsx           # Dashboard with charts, streaks & badges
│   ├── AIAdvisor.jsx          # AI chatbot & weekly report generator
│   └── ErrorBoundary.jsx      # Graceful error recovery component
├── utils/
│   ├── constants.js           # Centralized emission factors & config
│   ├── carbonCalculator.js    # NLP parsing & CO₂ estimation engine
│   ├── streakCalculator.js    # Streak & badge calculation logic
│   └── inputSanitizer.js      # XSS prevention & input validation
└── __tests__/
    ├── setup.js               # Test environment setup
    ├── carbonCalculator.test.js
    ├── streakCalculator.test.js
    ├── inputSanitizer.test.js
    ├── App.test.jsx
    ├── LogActivity.test.jsx
    ├── MyCarbon.test.jsx
    └── AIAdvisor.test.jsx
```

---

## Tech Stack
- **Core Framework**: React (Vite)
- **Styling**: Tailwind CSS v4
- **Charts**: Recharts
- **Icons**: Lucide React
- **AI Integration**: Google Gemini 2.0 Flash API (Direct Fetch, No SDK)
- **Testing**: Vitest + React Testing Library
- **State Management**: React State + localStorage persistence
- **Deployment**: Firebase Hosting

---

## Emission Calculation Methodology
The CO₂ emission calculations use simplified average emission factors based on EPA (Environmental Protection Agency) and IPCC (Intergovernmental Panel on Climate Change) values:
- **Transport (Car)**: `0.21 kg CO₂ per kilometer`
- **Transport (Flight)**: `0.255 kg CO₂ per kilometer`
- **Food (Beef)**: `27.0 kg CO₂ per kilogram` (derived from global averages for beef production)
- **Energy (AC)**: `1.2 kg CO₂ per hour` (based on average household AC wattage and grid carbon intensity)
- **Shopping/Other Fallbacks**: `4.5 kg CO₂ per clothing item` (average textile manufacturing footprint)

---

## AI Logic
- **Context Injection**: Each time a message is sent or a report is generated, the complete user activity log array is stringified and injected into the Gemini `system_instruction` parameter. This guarantees that the assistant is always aware of the user's latest data without storing a persistent database.
- **Multi-Turn Conversation**: Supports active memory by passing the last 10 messages of the conversation back and forth in the `contents` body array of the API request.
- **Structured JSON Reporting**: The report generator asks Gemini to return a raw JSON payload, which is parsed after stripping markdown formatting to display structured insight cards.
- **Rate Limiting**: Client-side rate limiter enforces a maximum of 10 API requests per minute to prevent abuse.

---

## Security

- **Input Sanitization**: All user inputs are sanitized before storage and display — HTML tags are stripped, dangerous URL protocols (javascript:, data:) are removed, and max-length is enforced.
- **API Response Sanitization**: Gemini API responses are sanitized before rendering to prevent reflected XSS.
- **Content Security Policy**: A strict CSP meta tag restricts script/style/connect sources.
- **Referrer Policy**: `strict-origin-when-cross-origin` prevents API key leakage via Referer headers.
- **Safe localStorage**: All localStorage reads use try/catch with validation to prevent crashes from tampered data.
- **Log Validation**: Log objects loaded from storage are validated for expected shape (types, non-negative CO₂).
- **API Key Protection**: The `.env` file containing the Gemini API key is gitignored and never committed.

---

## Accessibility

- **Semantic HTML**: Proper heading hierarchy, `<nav>`, `<main>`, `<footer>`, `<section>` landmarks.
- **ARIA Attributes**: `role="tablist/tab/tabpanel"`, `aria-selected`, `aria-expanded`, `aria-controls`, `aria-live`, `role="combobox"`, `role="log"`, `role="alert"`, `role="status"`, `role="img"` on charts.
- **Skip Navigation**: "Skip to main content" link for keyboard/screen reader users.
- **Keyboard Navigation**: Full tab/Enter/Space support on navigation and autocomplete.
- **Screen Reader Support**: Descriptive `aria-label` on all interactive elements, `sr-only` labels on visual-only elements, `aria-hidden="true"` on decorative icons.
- **Error Boundary**: Accessible error fallback UI with `role="alert"`.

---

## Testing

The app includes a comprehensive test suite using **Vitest** and **React Testing Library**:

```bash
# Run all tests
npm run test

# Watch mode
npm run test:watch
```

### Test Coverage:
- **Unit Tests**: `carbonCalculator`, `streakCalculator`, `inputSanitizer` — covering NLP parsing, distance/weight/hours extraction, streak counting, badge logic, XSS prevention, input validation.
- **Component Tests**: `App`, `LogActivity`, `MyCarbon`, `AIAdvisor` — covering rendering, user interactions, accessibility roles, empty states, form behavior.

---

## Assumptions
- Custom NLP parsing is performed client-side using JavaScript RegExp mappings for speed and cost efficiency.
- A default portion size of 150g is assumed for food queries like "ate beef burger" if no explicit weight is provided.
- If no flight is specified for a transport entry, car emissions are assumed by default.
- The global daily average target is assumed to be `4.0 kg CO₂ / day` per person.

---

## How to Run

1. **Clone or locate project folder**:
   Ensure you are in the `ecotrace/` directory.

2. **Add Gemini API Key**:
   Create a `.env` file in the root directory (if it does not exist) and add your key:
   ```env
   VITE_GEMINI_API_KEY="your_gemini_api_key_here"
   ```

3. **Install Dependencies**:
   ```bash
   npm install
   ```

4. **Run Tests**:
   ```bash
   npm run test
   ```

5. **Start the Development Server**:
   ```bash
   npm run dev
   ```
   Open the browser at `http://localhost:5173`.
