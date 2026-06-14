# Enterprise Sales KPI Dashboard

A premium, modern, and highly interactive **Sales KPI Dashboard** built using HTML5, vanilla CSS, and vanilla JavaScript. 

![Screenshot Mockup](https://raw.githubusercontent.com/Naveen200641/Sales-KPI-Dashboard/main/screenshot.png) *(Note: Add your dashboard screenshot here)*

## 🚀 Features

- **Dynamic Interactive Filters**: Refreshes cards, charts, and table logs in real-time when filtering by timeframe, region, or product category.
- **Dynamic KPI Metrics**:
  - **Total Revenue**: Calculates sums based on active filters and tracks progress against dynamic timeframe targets.
  - **Total Sales**: Count of orders with comparative period trends.
  - **Average Order Value (AOV)**: Shows the current order basket value.
  - **Conversion Rate**: Integrates simulated visitor metrics to calculate conversion percentage trends.
- **Rich Data Visualizations**: Fully responsive area, doughnut, and bar charts powered by **Chart.js** that adjust theme configurations in real-time.
- **Interactive Data Table**:
  - Full-text local search matching IDs, names, categories, or regions.
  - Interactive header column sorting (ascending & descending).
  - Page boundaries (pagination) for clean visualization.
- **Live CSV Export**: Download active table views to a formatted CSV file.
- **Sale Recording Simulator**: A glassmorphic modal form to add custom orders and witness real-time metric updates.
- **Theme support**: Full toggle support between dark mode (midnight theme) and light mode (modern slate theme).

---

## 🛠️ Built With

- **Structure**: Semantic HTML5
- **Style**: Custom Vanilla CSS (Variables, Glassmorphism, CSS Transitions)
- **Logics & Calculations**: Pure JavaScript (ES6)
- **Libraries**:
  - [Chart.js](https://www.chartjs.org/) (Data Visualizations)
  - [FontAwesome v6](https://fontawesome.com/) (Premium Icon Assets)
  - Google Fonts (Plus Jakarta Sans)

---

## 📂 Project Structure

```text
Sales-KPI-Dashboard/
│
├── index.html     # HTML Layout
├── style.css      # CSS Theme styling
└── script.js      # JS Calculations & Chart rendering
```

---

## 🚀 Getting Started

### Prerequisites

No installations or local servers are required to view the application. Simply clone the repository and open the layout file in any modern web browser.

### Option 1: Direct File Preview
1. Clone the repository:
   ```bash
   git clone https://github.com/Naveen200641/Sales-KPI-Dashboard.git
   ```
2. Double-click [index.html](index.html) to run.

### Option 2: Live Local Server (NodeJS)
1. Run a local server using `npx`:
   ```bash
   npx http-server -p 8080
   ```
2. Open your web browser and navigate to `http://localhost:8080`.
