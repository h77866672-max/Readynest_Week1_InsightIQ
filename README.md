# 📊 InsightIQ — Global Superstore Sales Analysis

An end-to-end sales analytics project using the Global Superstore dataset. It
covers data profiling and cleaning, exploratory data analysis, descriptive
statistics, a Power BI report file, and a web dashboard with a country-level
sales choropleth.

## 👤 Author

**Himanshu Goyal**

## 🎯 Project objectives

- Inspect and clean transactional sales data while preserving valid records.
- Summarize sales, profit, quantity, discounts, and missing values.
- Explore trends across time, product categories, regions, and discount bands.
- Present selected results in a dashboard that can be hosted as a static site.

## 🛠️ Technologies used

- **Python** — analysis and data preparation
- **Pandas, NumPy** — data cleaning, aggregation, and statistics
- **Matplotlib, Seaborn** — exploratory visualizations in Jupyter
- **Jupyter Notebook** — reproducible analysis workflow
- **HTML, CSS, JavaScript, Plotly.js** — static web dashboard and interactive choropleth
- **Power BI** — `.pbix` report file
- **Render** — static dashboard hosting

## 🗂️ Dataset information

The project uses the Global Superstore transactional dataset. The source file
contains **51,290 rows and 24 columns**, including order and shipping dates,
customers, products, locations, sales, quantity, discount, profit, and shipping
cost. The cleaned export adds two derived fields (`Year-Month` and
`Discount Band`), resulting in **26 columns**.

- Source data: [`data/raw/superstore_dataset2011-2015.csv`](data/raw/superstore_dataset2011-2015.csv)
- Cleaned data: [`data/cleaned/superstore_cleaned.csv`](data/cleaned/superstore_cleaned.csv)
- Field descriptions: [`data/Data_Dictionary.md`](data/Data_Dictionary.md)

## 🧹 Cleaning process

The workflow in [`notebooks/02_data_cleaning.ipynb`](notebooks/02_data_cleaning.ipynb)
profiles the source data, checks missing values and duplicates, parses order
and shipping dates, and creates the `Year-Month` and `Discount Band` fields.
The cleaned data is exported to `data/cleaned/superstore_cleaned.csv`.

- **41,296 Postal Code values are missing** (80.51%). These are retained rather
  than filled with invented values; all other source columns have no missing
  values in the cleaned dataset.
- **0 duplicate rows** were found.
- Order and ship dates are converted to date values for time-based analysis.
- The two derived columns support monthly aggregation and discount-band
  comparisons.

## 📈 Descriptive statistics

Selected results from the cleaned dataset:

| Measure | Result |
| --- | ---: |
| Total sales | $12,642,501.91 |
| Total profit | $1,467,457.29 |
| Quantity sold | 178,312 |
| Unique orders | 25,035 |
| Unique customers | 1,590 |
| Average discount | 14.29% |

| Numeric field | Mean | Median | Standard deviation | Minimum | Maximum |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sales | 246.49 | 85.053 | 487.57 | 0.444 | 22,638.48 |
| Profit | 28.61 | 9.24 | 174.34 | -6,599.978 | 8,399.976 |
| Quantity | 3.48 | 3 | 2.28 | 1 | 14 |
| Discount | 0.1429 | 0 | 0.2123 | 0 | 0.85 |
| Shipping Cost | 26.38 | 7.79 | 57.30 | 0 | 933.57 |

The monetary values are in the dataset's recorded units. The complete
per-column missing-value and numeric-statistics tables are in
[`reports/dataset_missing_values_and_statistics.csv`](reports/dataset_missing_values_and_statistics.csv).

## 🔎 Exploratory data analysis

[`notebooks/03_data_visualization.ipynb`](notebooks/03_data_visualization.ipynb)
explores monthly sales, sales by product category and region, and profit margin
across discount bands. It uses grouped summaries and charts to compare these
dimensions.

## 💡 Key business insights

- **Technology** is the highest-sales product category, at approximately
  **$4.745 million**.
- **Central** is the highest-sales region in the notebook's region aggregation,
  at approximately **$2.822 million**.
- The **0% discount band** has the largest sales total (approximately
  **$6.992 million**) and an aggregate profit margin of about **25.32%**.
- In the notebook's discount-band analysis, bands above 20% have negative
  aggregate profit margins. This is a reason to review discounting practices,
  not proof that discounts alone caused the losses.

## 🖥️ Dashboard features and preview

**Live dashboard:** [readynest-week1-insightiq.onrender.com](https://readynest-week1-insightiq.onrender.com/)

The static site in `deploy/` includes four working slicers: Segment, Year,
Region, and Category. Changing a slicer updates the KPI cards, monthly sales
trend, country map, and product/category/region/segment/discount charts. The
country choropleth is interactive; hover over a country to see its filtered
sales.

The browser loads aggregated data from
[`deploy/dashboard_data.json`](deploy/dashboard_data.json). Regenerate it from
the cleaned dataset with [`scripts/build_dashboard_data.py`](scripts/build_dashboard_data.py)
after changing the source data. The export contains no customer or order IDs.

## 🗃️ Project structure

```text
.
├── dashboard/
│   └── InsightIQ_Sales_Analytics_Dashboard.pbix
├── data/
│   ├── cleaned/
│   │   └── superstore_cleaned.csv
│   ├── raw/
│   │   └── superstore_dataset2011-2015.csv
│   └── Data_Dictionary.md
├── deploy/
│   ├── index.html
│   ├── map.css
│   ├── map.js
│   └── style.css
├── notebooks/
│   ├── 02_data_cleaning.ipynb
│   └── 03_data_visualization.ipynb
├── reports/
│   ├── dataset_missing_values_and_statistics.csv
│   ├── InsightIQ_planning.md
│   └── InsightIQ_Project_Report.pdf
├── scripts/
│   └── build_dashboard_data.py
└── README.md
```

## 💻 Run locally

From the repository root, start Python's static file server:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000/deploy/` in a browser. The map uses Plotly.js
from a CDN, so an internet connection is needed to load the plotting library.
If you update the cleaned dataset, regenerate the dashboard's aggregate JSON
before starting the server:

```powershell
python scripts/build_dashboard_data.py
```

## ☁️ Deploy on Render

Create a **Static Site** connected to the repository's `main` branch and set:

| Render setting | Value |
| --- | --- |
| Root Directory | `deploy` |
| Build Command | Leave blank |
| Publish Directory | `.` |

## 🎓 Learning outcomes

- Profiling a real-world dataset and communicating missingness clearly.
- Cleaning date fields and creating useful time and discount groupings.
- Calculating and interpreting descriptive statistics and grouped KPIs.
- Exploring sales and profitability patterns without overstating causation.
- Connecting pre-aggregated data to a web visualization and deploying a static
  dashboard.

## ✅ Conclusion

This project turns a large transactional dataset into documented cleaning
outputs, descriptive summaries, exploratory analysis, and a shareable dashboard.
The browser dashboard's slicers now update its KPIs, charts, and country map
using aggregates derived from the cleaned data.
