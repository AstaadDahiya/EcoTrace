# EcoTrace — Carbon Footprint Tracker & Advisor

EcoTrace is a single-page React application designed to help individuals monitor, analyze, and optimize their daily carbon footprint. It features an interactive activity logger, dynamic charts, gamified streaks, and an AI-powered ecological advisor.

## Chosen Vertical
**Personal Carbon Tracker** (Web Hackathon Submission)

---

## How It Works
1. **Log Activity**: Users enter daily tasks in the logger (e.g., transport distance, food choices, or energy consumption). The app features a **Smart Natural Language Parser** that parses text in real-time to auto-select the category, detect counts/distances, and estimate the carbon footprint before submitting.
2. **My Carbon Dashboard**: Computes daily statistics, visualizes the past 7 days of emissions in a bar chart, shows category breakdowns in a donut chart, and displays stat indicators relative to global daily averages.
3. **Green Streak & Achievements**: Gamified streak tracker that counts consecutive days with emissions under 3.5kg. Unlocks visual badges (First Log, 3-Day Streak, Low Emission Day) that persist in localStorage.
4. **AI Advisor Chat & Weekly Report**: A multi-turn conversation advisor using direct Gemini 2.0 Flash API calls. Injects the user's logged activities into system instructions for fully personalized eco-coaching (customized for users in India). Users can also generate structured weekly summaries and recommended actions at the click of a button.

---

## Tech Stack
- **Core Framework**: React (Vite)
- **Styling**: Tailwind CSS v4
- **Charts**: Recharts
- **Icons**: Lucide React
- **AI Integration**: Google Gemini 2.0 Flash API (Direct Fetch, No SDK)
- **State Management**: React State + local storage persistence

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
- **Structured JSON Reporting**: The report generator asks Gemini to return a raw JSON payload, which is parsed after stripping markdown formatting (`.replace(/```json|```/g, '').trim()`) to display structured insight cards.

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

4. **Start the Development Server**:
   ```bash
   npm run dev
   ```
   Open the browser at `http://localhost:5173`.
