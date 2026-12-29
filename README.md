# Readynest_Week1_InsightIQ
It is a end-to-end ecommerce project built using Python, Pandas and PowerBI used for cleaning, visualizing and and analzing the data for business procedures.

## HTML sales dashboard

The static dashboard files are in `deploy/`. To preview them locally from this
project folder, run:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000/deploy/`.

For Render, create a **Static Site** from this repository's `main` branch and
set **Root Directory** to `deploy`, leave **Build Command** blank, and set
**Publish Directory** to `.`. The country map is an interactive choropleth
colored by sales aggregated from the cleaned dataset. Other dashboard metrics
and charts are illustrative, and the filter controls are not connected to data.
