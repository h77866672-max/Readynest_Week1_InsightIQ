import json
from pathlib import Path

import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "cleaned" / "superstore_cleaned.csv"
OUTPUT = ROOT / "deploy" / "dashboard_data.json"
FILTERS = ("Segment", "Year", "Region", "Category")
REQUIRED_COLUMNS = [
    "Order Date",
    "Segment",
    "Region",
    "Category",
    "Country",
    "Product Name",
    "Discount Band",
    "Discount",
    "Sales",
    "Profit",
    "Quantity",
    "Order ID",
    "Customer ID",
]


def main():
    if not SOURCE.is_file():
        raise FileNotFoundError(f"Cleaned dataset not found: {SOURCE}")

    frame = pd.read_csv(SOURCE, usecols=REQUIRED_COLUMNS)
    order_dates = pd.to_datetime(frame["Order Date"], errors="raise")
    frame["Year"] = order_dates.dt.year
    frame["Period"] = order_dates.dt.strftime("%Y-%m")

    dimensions = {
        "segments": sorted(frame["Segment"].dropna().unique().tolist()),
        "years": sorted(int(year) for year in frame["Year"].dropna().unique()),
        "regions": sorted(frame["Region"].dropna().unique().tolist()),
        "categories": sorted(frame["Category"].dropna().unique().tolist()),
        "countries": sorted(frame["Country"].dropna().unique().tolist()),
        "products": sorted(frame["Product Name"].dropna().unique().tolist()),
        "discountBands": sorted(
            frame["Discount Band"].dropna().unique().tolist(),
            key=lambda band: int("".join(character for character in band if character.isdigit()) or 0),
        ),
    }

    code_maps = {
        "Segment ID": ("Segment", dimensions["segments"]),
        "Region ID": ("Region", dimensions["regions"]),
        "Category ID": ("Category", dimensions["categories"]),
        "Country ID": ("Country", dimensions["countries"]),
        "Product ID": ("Product Name", dimensions["products"]),
        "Discount Band ID": ("Discount Band", dimensions["discountBands"]),
    }

    for column, (source_column, values) in code_maps.items():
        mapping = {value: index for index, value in enumerate(values)}
        frame[column] = frame[source_column].map(mapping).astype("int16")

    group_columns = [
        "Period",
        "Segment ID",
        "Region ID",
        "Category ID",
        "Country ID",
        "Product ID",
        "Discount Band ID",
    ]
    grouped = (
        frame.groupby(group_columns, observed=True, sort=True)
        .agg(
            sales=("Sales", "sum"),
            profit=("Profit", "sum"),
            quantity=("Quantity", "sum"),
            discount_sum=("Discount", "sum"),
            row_count=("Discount", "size"),
        )
        .reset_index()
    )
    rows = [
        [
            row[0],
            int(row[1]),
            int(row[2]),
            int(row[3]),
            int(row[4]),
            int(row[5]),
            int(row[6]),
            float(row[7]),
            float(row[8]),
            int(row[9]),
            float(row[10]),
            int(row[11]),
        ]
        for row in grouped.itertuples(index=False, name=None)
    ]

    kpis = {}
    for mask in range(1 << len(FILTERS)):
        selected = [FILTERS[index] for index in range(len(FILTERS)) if mask & (1 << index)]
        aggregate_columns = {
            "sales": ("Sales", "sum"),
            "profit": ("Profit", "sum"),
            "quantity": ("Quantity", "sum"),
            "averageDiscount": ("Discount", "mean"),
            "orders": ("Order ID", "nunique"),
            "customers": ("Customer ID", "nunique"),
        }

        if selected:
            aggregates = frame.groupby(selected, observed=True, sort=True).agg(**aggregate_columns)
            for group_key, values in aggregates.iterrows():
                group_values = group_key if isinstance(group_key, tuple) else (group_key,)
                selection = dict(zip(selected, group_values))
                key = "|".join(str(selection.get(column, "All")) for column in FILTERS)
                kpis[key] = {
                    "sales": float(values["sales"]),
                    "profit": float(values["profit"]),
                    "quantity": int(values["quantity"]),
                    "averageDiscount": float(values["averageDiscount"]),
                    "orders": int(values["orders"]),
                    "customers": int(values["customers"]),
                }
        else:
            values = {
                "sales": frame["Sales"].sum(),
                "profit": frame["Profit"].sum(),
                "quantity": frame["Quantity"].sum(),
                "averageDiscount": frame["Discount"].mean(),
                "orders": frame["Order ID"].nunique(),
                "customers": frame["Customer ID"].nunique(),
            }
            kpis["All|All|All|All"] = {
                "sales": float(values["sales"]),
                "profit": float(values["profit"]),
                "quantity": int(values["quantity"]),
                "averageDiscount": float(values["averageDiscount"]),
                "orders": int(values["orders"]),
                "customers": int(values["customers"]),
            }

    payload = {"dimensions": dimensions, "rows": rows, "kpis": kpis}
    OUTPUT.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"Wrote {len(rows):,} aggregate rows and {len(kpis):,} KPI combinations to {OUTPUT}")
    print(f"Sales total: {frame['Sales'].sum():,.2f}")


if __name__ == "__main__":
    main()
