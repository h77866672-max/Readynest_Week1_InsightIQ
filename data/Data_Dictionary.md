InsightIQ – Data Dictionary

Dataset: Global Superstore (2011–2015)
Cleaned Dataset: "data/cleaned/superstore_cleaned.csv"
Total Records: 51,290
Total Columns: 26

1. Data Dictionary

Column Name    | Data Type            | Description
Row ID         | Integer              | Unique identifier for each dataset row
Order ID       | String               | Unique order reference
Order Date     | Datetime             | Date when the order was placed
Ship Date      | Datetime             | Date when the order was shipped
Ship Mode      | String               | Shipping method selected
Customer ID    | String               | Unique customer identifier
Customer Name  | String               | Name of the customer
Segment        | String               | Customer segment
City           | String               | City where the order was placed
State          | String               | State or province
Country        | String               | Country associated with the order
Postal Code    | Numeric (nullable)   | Postal code; contains missing values
Market         | String               | Market classification
Region         | String               | Geographic sales region
Product ID     | String               | Unique product identifier
Category       | String               | Main product category
Sub-Category   | String               | Product sub-category
Product Name   | String               | Name of the product
Sales          | Float                | Sales value for the order line
Quantity       | Integer              | Number of units sold
Discount       | Float                | Discount applied to the order line
Profit         | Float                | Profit or loss generated
Shipping Cost  | Float                | Shipping cost associated with the order line
Order Priority | String               | Priority assigned to the order
Year-Month     | Period (Monthly)     | Derived from Order Date for monthly trend analysis
Discount Band  | Categorical          | Derived grouping of discount percentages

2. Derived Columns

Year-Month: Created from the "Order Date" column to support monthly sales trend analysis.

Discount Band: Created by grouping discount values into the following ranges:

- 0%
- 1–10%
- 11–20%
- 21–30%
- 31–40%
- 41–50%
- 51–60%
- 61–70%
- 71–90%

3. Dashboard Map Summary

The browser dashboard aggregates cleaned dataset rows for its KPIs and charts.
The Segment, Year, Region, and Category slicers update the KPIs, monthly trend,
category/region/segment/discount/product charts, and country map. The map groups
by Country and sums Sales for the current selection; hovering over a country
displays its filtered sales. The full-data map covers 147 countries, and its
sales total reconciles to 12,642,501.91. The compact aggregate data is stored in
`deploy/dashboard_data.json` and can be regenerated with
`scripts/build_dashboard_data.py`.

4. Data Quality Notes

- Total records: 51,290.
- Original columns: 24.
- Derived columns: 2.
- Missing values: 41,296 in Postal Code; zero in all other columns.
- Duplicate rows: 0.
- Order Date and Ship Date were converted to datetime format.
- Postal Code missing values were retained rather than replaced with zero.

5. Purpose

This data dictionary describes the columns, data types and derived features used in the InsightIQ Business Intelligence & Sales Analytics Platform. It supports understanding, cleaning, analysis and dashboard development.