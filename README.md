# Readynest_Week1_InsightIQ
It is a end-to-end ecommerce project built using Python, Pandas and PowerBI used for cleaning, visualizing and and analzing the data for business procedures.

## HTML sales dashboard

The browser dashboard is in `dashboard/`. From this project folder, run:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000/dashboard/`. It reads the cleaned dataset from
`data/cleaned/superstore_cleaned.csv`; use the dashboard filters to explore the
sales, profit, customer, product, region, and discount summaries. If opening the
HTML file directly, use **Choose cleaned CSV** and select that cleaned dataset.

The root `render.yaml` defines a Render Static Site. Connect this repository to
Render and deploy the Blueprint; its build step publishes only the dashboard
assets and cleaned dataset.
