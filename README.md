# 📊 Responsive Tax Loss Harvesting Portal

A premium, responsive React-based **Tax Loss Harvesting Portal** that empowers users to simulate cryptocurrency asset liquidations, calculate capital gains offsets, and optimize their tax liabilities in real-time.

Designed with a state-of-the-art dark-themed interface, the application delivers high-fidelity visualizations, interactive analytics, and precise mathematical calculators built strictly around institutional-grade ledger specs.

---

## 🚀 Key Features

1. **Dual Capital Gains Panels (Real-Time Comparison)**:
   - **Pre-Harvesting Card**: Displays current Short-Term Capital Gains (STCG) and Long-Term Capital Gains (LTCG) Profits, Losses, and Net Gains fetched directly from the baseline gains API.
   - **After Harvesting Card**: Dynamically updates in real-time. When rows in the holdings table are selected, they are mathematically simulated as "sold at a loss/profit" and instantly update your post-harvest balance.
2. **Interactive Holdings Ledger Table**:
   - Displays asset symbol, logo, full name, total holdings, average cost basis, current price, STCG, and LTCG details.
   - Distinct **red glow animations** highlighting "Harvestable Losses" (assets currently trading below cost basis).
   - Dynamic **"Amount to Sell" auto-fill** that populates with the exact token holding size upon row selection.
   - **View All / Compact Toggle**: Seamlessly expands from a compact view (first 8 assets) to a complete listing (25+ assets).
3. **Advanced Filtering, Search, & Multi-Selection**:
   - Real-time search bar that filters listings by symbol or name.
   - Segmented category tabs: `All`, `Losses (Harvestable)`, `Profits`, `STCG`, `LTCG`.
   - Master checkbox in the table header to select/deselect all currently visible rows at once.
   - Column-wise sorting on Asset, Cost Value, Current Price, STCG, and LTCG columns.
4. **Interactive Simulation Analytics Chart**:
   - Responsive, animated visual bar charts showing a side-by-side comparison of Short-Term, Long-Term, and Realised Net Gains (Pre-Harvest vs. Post-Harvest).
   - Rich hover tooltips revealing exact currency figures.
5. **⚡ Interactive "High Savings Demo Mode"**:
   - Since the default baseline holdings API only contains micro-losses (totalling ~₹0.003), we designed a premium **"High-Savings Demo Mode"** togglable via the portal header.
   - Switching to Demo Mode loads a mock portfolio with substantial losses (e.g. -₹25,000 on ETH, -₹12,500 on SOL), demonstrating the full power of the offset engine, moving charts, and massive tax savings (>₹18,000)!
6. **Wash-Sale & Regulatory Compliance Warnings**:
   - Displays clear legal warnings detailing the IRS 30-day Wash-Sale rule and India's virtual digital asset (VDA) rules to showcase real-world authenticity.
7. **Simulation Completion Success Overlay**:
   - Triggering "Execute simulated Tax Harvest" initiates a beautiful, glassmorphic victory modal that breaks down exact net gains offsets and estimated tax liability saved.

---

## 🧮 The Math & Offset Engine

The dynamic recalculations follow standard financial accounting and cryptocurrency taxation offset rules.

### Definitions
- **Net Gains** = `Profits - Losses`
- **Realised Capital Gains** = `Net Short-Term Gains + Net Long-Term Gains`

### Calculations Flow

1. **Pre-Harvesting Base State** (from Capital Gains API):
   $$\text{STCG Net} = \text{Profits (₹70,200.88)} - \text{Losses (₹1,548.53)} = \text{₹68,652.35}$$
   $$\text{LTCG Net} = \text{Profits (₹5,020.00)} - \text{Losses (₹3,050.00)} = \text{₹1,970.00}$$
   $$\text{Realised Capital Gains} = \text{₹68,652.35} + \text{₹1,970.00} = \text{₹70,622.35}$$

2. **After Harvesting Simulation Updates**:
   For each asset row index checked by the user:
   - **If Short-Term Gain $> 0$** (Asset is in profit):
     $$\text{Post-Harvest STCG Profits} = \text{Baseline STCG Profits} + \text{Asset STCG Gain}$$
   - **If Short-Term Gain $< 0$** (Asset is at a loss):
     $$\text{Post-Harvest STCG Losses} = \text{Baseline STCG Losses} + |\text{Asset STCG Gain}|$$
   - **If Long-Term Gain $> 0$** (Asset is in profit):
     $$\text{Post-Harvest LTCG Profits} = \text{Baseline LTCG Profits} + \text{Asset LTCG Gain}$$
   - **If Long-Term Gain $< 0$** (Asset is at a loss):
     $$\text{Post-Harvest LTCG Losses} = \text{Baseline LTCG Losses} + |\text{Asset LTCG Gain}|$$

3. **Tax Savings Calculation**:
   - Capital gains tax rates are assumed at standard estimates: **30% on Short-Term Net Gains** and **15% on Long-Term Net Gains**.
   - Tax liability is calculated as:
     $$\text{Tax Liability} = \max(0, \text{Net STCG}) \times 0.30 + \max(0, \text{Net LTCG}) \times 0.15$$
   - **Savings Displayed**:
     - *Gains Saved* (Offset Amount) = `Pre-Harvest Realised - Post-Harvest Realised` (displayed if pre-harvest realised > post-harvest realised).
     - *Tax Cash Saved* = `Pre-Harvest Tax Liability - Post-Harvest Tax Liability`.

---

## 🛠️ Tech Stack & Architecture

- **Core**: React 18, Vite (Fast HMR)
- **Styling**: Pure, responsive Vanilla CSS (`src/TaxDashboard.css` and `src/index.css`) featuring custom dark variables, HSL color tokens, glassmorphism templates, pulsing glows, and flexible flexbox/grid layouts.
- **Icons**: `lucide-react`
- **API Mocking**: Asynchronous promises inside `src/mockApi.js` simulating an `800ms` HTTP delay, coupled with high-fidelity shimmering skeleton screens (`src/components/SkeletonLoader.jsx`).

---

## 📦 Installation & Setup

Ensure you have [Node.js](https://nodejs.org/) installed (v16.0.0 or higher is recommended).

1. **Clone and navigate to the directory**:
   ```bash
   cd "Tax loss harvesting"
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Start the Development Server**:
   ```bash
   npm run dev
   ```
   Open your browser and navigate to `http://localhost:5173/`.

4. **Build for Production**:
   ```bash
   npm run build
   ```
   This compiles and optimizes all assets into the `dist/` folder, ready for deployment on Vercel, Netlify, or AWS.

---

## 📝 Assumptions & Notes

- **Tax Bracket Model**: Estimated at standard cryptocurrency tax rates of `30%` for Short-Term Capital Gains and `15%` for Long-Term Capital Gains.
- **Off-setting Limits**: Capital losses can fully offset capital gains in this mathematical model. Real-world limitations (like carrying losses forward or offsetting ordinary income up to $3,000) are noted clearly in the warning boxes.
- **Amount to Sell**: Assumes that executing a harvest entails liquidating the *entirety* of that specific coin balance to lock in the losses, hence "Amount to Sell" auto-fills with the total holding balance.
