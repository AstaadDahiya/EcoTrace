# EcoTrace — Carbon Footprint Tracker & Advisor

EcoTrace is a single-page React application designed to help individuals monitor, analyze, and optimize their daily carbon footprint. It features an interactive activity logger with natural language processing, dynamic charts, gamified streaks with achievement badges, and an AI-powered ecological advisor integrated via Google Gemini 2.0 Flash.

🔗 **Live Demo**: [https://ecotrace-576b1.web.app](https://ecotrace-576b1.web.app)

## Chosen Vertical
**Personal Carbon Tracker** (Web Hackathon Submission)

---

## Problem Statement

Climate change is the defining challenge of our time, and **individual carbon awareness** is the critical first step toward collective action. According to the World Bank, the global average daily carbon footprint is approximately **4.0 kg CO₂ per person**. Yet most individuals have no visibility into their own emissions.

EcoTrace addresses this gap by providing:
1. **Real-time carbon tracking** with smart NLP-powered activity logging
2. **Actionable data visualization** through interactive charts and dashboards
3. **Gamification** via streaks and badges to encourage sustained behavior change
4. **AI-powered personalized coaching** using Google Gemini 2.0 Flash, tailored for the Indian context

---

## How It Works
1. **Log Activity**: Users enter daily tasks in the logger (e.g., transport distance, food choices, or energy consumption). The app features a **Smart Natural Language Parser** that parses text in real-time to auto-select the category, detect counts/distances, and estimate the carbon footprint before submitting. Supports multiple transport modes (car, bus, train, flight), food (beef, mutton, lamb), energy (AC), and shopping.
2. **My Carbon Dashboard**: Computes daily statistics, visualizes the past 7 days of emissions in a bar chart, shows category breakdowns in a donut chart, and displays stat indicators relative to global daily averages.
3. **Green Streak & Achievements**: Gamified streak tracker that counts consecutive days with emissions under 3.5kg. Unlocks visual badges:
   - 🏅 **First Log** — Logged your first activity
   - 🔥 **3-Day Streak** — 3+ consecutive green days
   - 🌿 **Low Emission Day** — A day under 2.0kg CO₂
   - 💪 **Week Warrior** — Logged on 7+ unique days
   - 🏆 **Eco Champion** — 7+ day green streak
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
│   ├── constants.js           # Centralized emission factors & config (frozen)
│   ├── carbonCalculator.js    # NLP parsing & CO₂ estimation engine
│   ├── streakCalculator.js    # Streak & badge calculation logic
│   └── inputSanitizer.js      # XSS prevention & input validation
└── __tests__/
    ├── setup.js               # Test environment setup
    ├── constants.test.js      # Constants validation & immutability tests
    ├── carbonCalculator.test.js
    ├── streakCalculator.test.js
    ├── inputSanitizer.test.js
    ├── App.test.jsx
    ├── LogActivity.test.jsx
    ├── MyCarbon.test.jsx
    ├── AIAdvisor.test.jsx
    └── ErrorBoundary.test.jsx
```

---

## Tech Stack
- **Core Framework**: React 19 (Vite 8)
- **Styling**: Tailwind CSS v4 (with custom theme tokens)
- **Charts**: Recharts (Bar + Donut charts)
- **Icons**: Lucide React
- **AI Integration**: Google Gemini 2.0 Flash API (Direct Fetch with AbortController timeout, No SDK)
- **Testing**: Vitest + React Testing Library (10 test suites, 100+ assertions)
- **State Management**: React State + localStorage persistence
- **Deployment**: Firebase Hosting
- **Linting**: ESLint with React Hooks + React Refresh plugins

---

## Emission Calculation Methodology
The CO₂ emission calculations use simplified average emission factors based on EPA (Environmental Protection Agency) and IPCC (Intergovernmental Panel on Climate Change) values:

| Activity | Factor | Source |
|---|---|---|
| **Car (default transport)** | `0.21 kg CO₂/km` | EPA avg passenger vehicle |
| **Flight (economy)** | `0.255 kg CO₂/km` | IPCC per-passenger aviation avg |
| **Bus (per passenger)** | `0.089 kg CO₂/km` | Public transport avg |
| **Train (Indian Railways)** | `0.041 kg CO₂/km` | Indian Railways carbon data |
| **Beef/Mutton/Lamb** | `27.0 kg CO₂/kg` | Global beef lifecycle avg |
| **AC Usage** | `1.2 kg CO₂/hr` | 1.5kW unit × Indian grid 0.82 kg/kWh |
| **Shopping (textile)** | `4.5 kg CO₂/item` | Average textile manufacturing |

Default portion size: **150g** for unspecified food weights. Default AC runtime: **2 hours** when not specified.

---

## AI Logic
- **Context Injection**: Each time a message is sent or a report is generated, the complete user activity log array is stringified and injected into the Gemini `system_instruction` parameter. This guarantees that the assistant is always aware of the user's latest data without storing a persistent database.
- **Multi-Turn Conversation**: Supports active memory by passing the last 10 messages of the conversation back and forth in the `contents` body array of the API request.
- **Structured JSON Reporting**: The report generator asks Gemini to return a raw JSON payload with validated schema (`summary`, `top_emitter`, `best_day`, `three_actions`, `weekly_total_kg`, `vs_average`), which is parsed after stripping markdown formatting. The response is validated against the expected schema before rendering.
- **Rate Limiting**: Client-side sliding window rate limiter enforces a maximum of 10 API requests per minute to prevent abuse.
- **Request Timeout**: All API calls use `AbortController` with a 30-second timeout to prevent hanging requests.
- **India-Specific Coaching**: System prompt is tailored to provide advice relevant to Indian users (public transport, local alternatives, Indian Railways, metro systems).

---

## Security

- **Input Sanitization**: All user inputs are sanitized before storage and display — HTML tags are stripped, dangerous URL protocols (`javascript:`, `data:`, `vbscript:`) are removed, and max-length is enforced.
- **API Response Sanitization**: Gemini API responses are sanitized (HTML stripped + dangerous protocols removed) before rendering to prevent reflected XSS.
- **Content Security Policy**: A strict CSP meta tag restricts script/style/connect sources, blocks `frame-ancestors`, enforces `base-uri 'self'` and `form-action 'self'`.
- **Security Headers**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.
- **Immutable Constants**: All configuration objects are `Object.freeze()`'d to prevent runtime mutation.
- **Safe localStorage**: All localStorage reads use try/catch with validation to prevent crashes from tampered data.
- **Log Validation**: Log objects loaded from storage are validated for expected shape (types, non-negative CO₂, ISO date format, non-empty fields).
- **API Key Protection**: The `.env` file containing the Gemini API key is gitignored and never committed.
- **Report Schema Validation**: Weekly report JSON responses from the API are structurally validated before use.

---

## Code Quality

- **JSDoc Documentation**: All utility functions and components have comprehensive JSDoc with `@param`, `@returns`, `@typedef`, `@module`, and `@see` annotations.
- **Type Safety**: Custom `@typedef` types for `LogEntry`, `ActivityAnalysis`, `ChatMessage`, `WeeklyReport`, etc.
- **Extracted Helpers**: Pure utility functions extracted from components (e.g., `getCategoryStyles`, `formatDate`, `buildSystemPrompt`, `extractResponseText`, `isValidReport`).
- **Memoization**: `useMemo` for computed data, `useCallback` for event handlers to minimize unnecessary re-renders.
- **Immutable State**: All constant objects use `Object.freeze()`.
- **Separation of Concerns**: Business logic in `utils/`, UI in `components/`, configuration in `constants.js`.
- **No Magic Numbers**: All thresholds, limits, and factors are named constants.

---

## Accessibility

- **Semantic HTML**: Proper heading hierarchy (`h1` → `h2` → `h3`), `<nav>`, `<main>`, `<header>`, `<footer>`, `<section>` landmarks.
- **ARIA Attributes**: `role="tablist/tab/tabpanel"`, `aria-selected`, `aria-expanded`, `aria-controls`, `aria-live`, `role="combobox"`, `role="log"`, `role="alert"`, `role="status"`, `role="img"` on charts, `role="list/listitem"` on badges.
- **Skip Navigation**: "Skip to main content" link for keyboard/screen reader users.
- **Keyboard Navigation**: Full tab/Enter/Space/ArrowUp/ArrowDown/Escape support on navigation and autocomplete.
- **Screen Reader Support**: Descriptive `aria-label` on all interactive elements, `sr-only` labels on visual-only elements, `aria-hidden="true"` on decorative icons.
- **Error Boundary**: Accessible error fallback UI with `role="alert"` and `aria-live="assertive"`.
- **Focus Management**: `tabIndex` management on tabs, `aria-activedescendant` on combobox.
- **Noscript Fallback**: Meaningful content displayed when JavaScript is disabled.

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
- **Unit Tests** (4 suites):
  - `constants` — Immutability (Object.freeze), value correctness, completeness
  - `carbonCalculator` — NLP parsing, distance/weight/hours extraction, bus/train detection, fallback handling, type safety
  - `streakCalculator` — Streak counting, badge logic (5 badges), unique day counting, input validation
  - `inputSanitizer` — XSS prevention (HTML strip, protocol removal, entity encoding), input validation, log validation (date format, field types)
- **Component Tests** (5 suites):
  - `App` — Navigation, tab switching, accessibility roles, skip navigation
  - `LogActivity` — Form rendering, NLP preview, autocomplete, table structure, delete actions
  - `MyCarbon` — Streak display, badge rendering, chart sections, stat cards, accessibility
  - `AIAdvisor` — Chat UI, quick actions, form accessibility, empty states, status indicator
  - `ErrorBoundary` — Error fallback, recovery button, alert role, technical details

---

## Assumptions
- Custom NLP parsing is performed client-side using JavaScript RegExp mappings for speed and cost efficiency.
- A default portion size of 150g is assumed for food queries like "ate beef burger" if no explicit weight is provided.
- If no transport mode (bus/train/flight) is specified for a transport entry, car emissions are assumed by default.
- The global daily average target is assumed to be `4.0 kg CO₂ / day` per person (World Bank 2023).
- Indian context: Bus and train emission factors are based on Indian public transport averages.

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

6. **Build for Production**:
   ```bash
   npm run build
   ```

7. **Lint Code**:
   ```bash
   npm run lint
   ```
