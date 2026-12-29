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
**Publish Directory** to `.`. The current HTML/CSS version is a static dashboard
layout; its displayed metrics and chart values are illustrative and its filter
controls are not connected to the dataset.
