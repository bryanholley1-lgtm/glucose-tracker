# Lumen — Glucose Intelligence

A diabetes glucose tracker built with React, TypeScript and Vite.

- **Log readings** with the same data CGMs and glucose meters record: glucose, trend arrow, meal context, carbs, insulin, oral medication, ketones, A1C, blood pressure, heart rate, weight, exercise, symptoms and notes.
- **Dashboard** with the latest reading, a range gauge, time in range, estimated A1C, variability and a trend chart.
- **History** of every reading, grouped by day, with filters and CSV export.
- **Insights** with a daily glucose pattern, breakdowns by meal and time of day, and rule-based diet recommendations derived from ADA targets.

All data is stored only in the browser (`localStorage`) on the device where it was entered. Nothing is sent to a server.

> This app is not medical advice. Always consult a healthcare provider before changing diet, medication or insulin.

## Development

```bash
npm install
npm run dev
```

## Deployment

Every push to `main` builds the app and publishes it to GitHub Pages via `.github/workflows/deploy.yml`.
