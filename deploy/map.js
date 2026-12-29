"use strict";

const SVG_NS = "http://www.w3.org/2000/svg";
const FILTERS = {
  segment: document.querySelector("#filter-segment"),
  year: document.querySelector("#filter-year"),
  region: document.querySelector("#filter-region"),
  category: document.querySelector("#filter-category")
};
const DIMENSIONS = {
  segment: "segments",
  year: "years",
  region: "regions",
  category: "categories"
};
const CHART_COLORS = ["#3b83bd", "#183e73", "#d97843", "#789b74", "#8b86aa"];
const dashboardStatus = document.querySelector("#dashboard-status");
const mapElement = document.querySelector("#world-map");
const mapStatus = document.querySelector("#map-status");
let dashboardData;

function formatNumber(value, decimals) {
  return Number(value).toLocaleString("en-US", {
    maximumFractionDigits: decimals === undefined ? 0 : decimals
  });
}

function compactNumber(value) {
  const magnitude = Math.abs(value);
  if (magnitude >= 1000000) {
    return `${(value / 1000000).toFixed(2)}M`;
  }
  if (magnitude >= 1000) {
    return `${(value / 1000).toFixed(1)}K`;
  }
  return formatNumber(value, 0);
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function appendOptions(select, values) {
  values.forEach(value => {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent = String(value);
    select.append(option);
  });
}

function currentFilters() {
  return {
    segment: FILTERS.segment.value,
    year: FILTERS.year.value,
    region: FILTERS.region.value,
    category: FILTERS.category.value
  };
}

function selectedKpis(filters) {
  const key = [filters.segment, filters.year, filters.region, filters.category].join("|");
  return dashboardData.kpis[key] || {
    sales: 0,
    profit: 0,
    quantity: 0,
    averageDiscount: 0,
    orders: 0,
    customers: 0
  };
}

function filteredRows(filters) {
  const segmentId = filters.segment === "All"
    ? -1
    : dashboardData.dimensions.segments.indexOf(filters.segment);
  const regionId = filters.region === "All"
    ? -1
    : dashboardData.dimensions.regions.indexOf(filters.region);
  const categoryId = filters.category === "All"
    ? -1
    : dashboardData.dimensions.categories.indexOf(filters.category);
  const year = filters.year === "All" ? -1 : Number(filters.year);

  return dashboardData.rows.filter(row =>
    (segmentId < 0 || row[1] === segmentId) &&
    (year < 0 || Number(row[0].slice(0, 4)) === year) &&
    (regionId < 0 || row[2] === regionId) &&
    (categoryId < 0 || row[3] === categoryId)
  );
}

function totalsBy(rows, idIndex, labelValues, valueIndex) {
  const totals = new Map();
  rows.forEach(row => {
    const id = row[idIndex];
    totals.set(id, (totals.get(id) || 0) + row[valueIndex]);
  });
  return Array.from(totals, ([id, value]) => ({
    id,
    label: labelValues[id],
    value
  }));
}

function renderBars(container, records) {
  container.replaceChildren();
  if (records.length === 0) {
    container.append(createElement("p", "chart-empty", "No matching data"));
    return;
  }

  const max = Math.max(1, ...records.map(record => Math.abs(record.value)));
  records.forEach(record => {
    const row = createElement("div", "bar-row");
    const label = createElement("label", "", record.label);
    label.title = record.label;
    const track = createElement("div", "bar-track");
    const bar = createElement("i");
    bar.style.width = `${Math.max(1, Math.abs(record.value) / max * 100)}%`;
    track.append(bar);
    const value = createElement("b", "", compactNumber(record.value));
    row.title = `${record.label}: ${formatNumber(record.value, 2)}`;
    row.append(label, track, value);
    container.append(row);
  });
}

function svgElement(name, attributes, text) {
  const element = document.createElementNS(SVG_NS, name);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function renderMonthlySales(rows) {
  const chart = document.querySelector("#monthly-sales-chart");
  chart.replaceChildren();
  const monthlySales = new Map();
  rows.forEach(row => {
    monthlySales.set(row[0], (monthlySales.get(row[0]) || 0) + row[7]);
  });
  const values = Array.from(monthlySales, ([period, sales]) => ({ period, sales }))
    .sort((left, right) => left.period.localeCompare(right.period));

  if (values.length === 0) {
    chart.append(svgElement("text", { x: 340, y: 100, "text-anchor": "middle", class: "axis-labels" }, "No matching data"));
    return;
  }

  const left = 55;
  const right = 665;
  const top = 20;
  const bottom = 150;
  const max = Math.max(...values.map(item => item.sales), 1);
  const pointX = index => values.length === 1
    ? (left + right) / 2
    : left + index * (right - left) / (values.length - 1);
  const pointY = sales => bottom - (sales / max) * (bottom - top);

  for (let tick = 0; tick <= 3; tick += 1) {
    const y = top + tick * (bottom - top) / 3;
    const value = max * (3 - tick) / 3;
    chart.append(svgElement("line", { x1: left, y1: y, x2: right, y2: y, class: "trend-gridline" }));
    chart.append(svgElement("text", { x: 4, y: y + 3, class: "axis-labels" }, compactNumber(value)));
  }

  const points = values.map((item, index) => `${pointX(index)},${pointY(item.sales)}`);
  const areaPath = `M${points[0]} L${points.slice(1).join(" L")} L${right},${bottom} L${left},${bottom} Z`;
  const linePath = `M${points.join(" L")}`;
  chart.append(svgElement("path", { d: areaPath, class: "trend-area" }));
  chart.append(svgElement("path", { d: linePath, class: "trend-line" }));

  const labelCount = Math.min(5, values.length);
  for (let index = 0; index < labelCount; index += 1) {
    const valueIndex = labelCount === 1
      ? 0
      : Math.round(index * (values.length - 1) / (labelCount - 1));
    const x = pointX(valueIndex);
    const [year, month] = values[valueIndex].period.split("-");
    const label = new Date(Number(year), Number(month) - 1, 1)
      .toLocaleString("en-US", { month: "short", year: "numeric" });
    chart.append(svgElement("text", {
      x,
      y: 179,
      "text-anchor": valueIndex === 0 ? "start" : valueIndex === values.length - 1 ? "end" : "middle",
      class: "axis-labels"
    }, label));
  }
}

function renderCategoryProfit(rows) {
  const container = document.querySelector("#profit-by-category");
  container.replaceChildren();
  const records = totalsBy(rows, 3, dashboardData.dimensions.categories, 8)
    .sort((left, right) => right.value - left.value);
  if (records.length === 0) {
    container.append(createElement("p", "chart-empty", "No matching data"));
    return;
  }

  const max = Math.max(...records.map(record => Math.abs(record.value)), 1);
  records.forEach(record => {
    const column = createElement("div", "column-wrap");
    const value = createElement("b", "", compactNumber(record.value));
    const bar = createElement("i");
    bar.style.height = `${Math.max(3, Math.abs(record.value) / max * 105)}px`;
    if (record.value < 0) {
      bar.style.background = "#d97843";
    }
    column.title = `${record.label}: ${formatNumber(record.value, 2)} profit`;
    column.append(value, bar, createElement("span", "", record.label));
    container.append(column);
  });
}

function renderSegmentSales(rows) {
  const records = totalsBy(rows, 1, dashboardData.dimensions.segments, 7);
  const total = records.reduce((sum, record) => sum + record.value, 0);
  const donut = document.querySelector("#segment-donut");
  const legend = document.querySelector("#segment-legend");
  document.querySelector("#segment-sales-total").textContent = compactNumber(total);
  legend.replaceChildren();

  if (records.length === 0 || total === 0) {
    donut.style.background = "#edf2f6";
    legend.append(createElement("li", "chart-empty", "No matching data"));
    return;
  }

  let cumulative = 0;
  const stops = records.map((record, index) => {
    const start = cumulative;
    cumulative += record.value / total * 100;
    const color = CHART_COLORS[index % CHART_COLORS.length];
    const item = createElement("li");
    const swatch = createElement("i");
    swatch.style.background = color;
    item.append(swatch, document.createTextNode(record.label));
    item.append(createElement("b", "", compactNumber(record.value)));
    legend.append(item);
    return `${color} ${start.toFixed(2)}% ${cumulative.toFixed(2)}%`;
  });
  donut.style.background = `conic-gradient(${stops.join(", ")})`;
}

function renderDiscountProfit(rows) {
  const container = document.querySelector("#profit-by-discount");
  container.replaceChildren();
  const records = totalsBy(rows, 6, dashboardData.dimensions.discountBands, 8)
    .sort((left, right) => left.id - right.id);
  if (records.length === 0) {
    container.append(createElement("p", "chart-empty", "No matching data"));
    return;
  }

  const max = Math.max(...records.map(record => Math.abs(record.value)), 1);
  records.forEach(record => {
    const column = createElement("div");
    const bar = createElement("i", record.value < 0 ? "negative" : "");
    bar.style.height = `${Math.max(3, Math.abs(record.value) / max * 84)}%`;
    bar.title = `${record.label}: ${formatNumber(record.value, 2)} profit`;
    column.append(bar, createElement("span", "", record.label));
    container.append(column);
  });
}

function updateInsights(rows, categorySales, regionSales, segmentSales) {
  if (rows.length === 0) {
    [
      "insight-category",
      "insight-region",
      "insight-discount",
      "insight-segment",
      "insight-opportunity"
    ].forEach(id => {
      document.querySelector(`#${id}`).textContent = "No matching data.";
    });
    return;
  }

  const bestCategory = categorySales.slice().sort((left, right) => right.value - left.value)[0];
  const bestRegion = regionSales.slice().sort((left, right) => right.value - left.value)[0];
  const bestSegment = segmentSales.slice().sort((left, right) => right.value - left.value)[0];
  const discounts = totalsBy(rows, 6, dashboardData.dimensions.discountBands, 8)
    .sort((left, right) => left.id - right.id);
  const negativeDiscounts = discounts.filter(record => record.value < 0);

  document.querySelector("#insight-category").textContent = bestCategory
    ? `${bestCategory.label} leads selected sales at ${compactNumber(bestCategory.value)}.`
    : "No matching category data.";
  document.querySelector("#insight-region").textContent = bestRegion
    ? `${bestRegion.label} leads selected sales at ${compactNumber(bestRegion.value)}.`
    : "No matching regional data.";
  document.querySelector("#insight-discount").textContent = negativeDiscounts.length
    ? `${negativeDiscounts.length} selected discount band(s) have negative total profit.`
    : "Selected discount bands have no negative total profit.";
  document.querySelector("#insight-segment").textContent = bestSegment
    ? `${bestSegment.label} has the highest selected segment sales.`
    : "No matching segment data.";
  document.querySelector("#insight-opportunity").textContent = negativeDiscounts.length
    ? "Review the selected discount bands with negative total profit."
    : "Compare product and regional results before changing discounts.";
}

async function renderCountrySales(rows) {
  const countrySales = totalsBy(rows, 4, dashboardData.dimensions.countries, 7)
    .filter(record => record.value > 0);
  if (countrySales.length === 0) {
    mapElement.hidden = true;
    mapStatus.hidden = false;
    mapStatus.textContent = "No country sales match the selected filters.";
    return;
  }
  if (!window.Plotly) {
    mapElement.hidden = true;
    mapStatus.hidden = false;
    mapStatus.textContent = "Map unavailable: the chart library did not load.";
    return;
  }

  mapElement.hidden = false;
  mapStatus.hidden = true;
  try {
    await Plotly.react(mapElement, [{
      type: "choropleth",
      locationmode: "country names",
      locations: countrySales.map(record => record.label),
      z: countrySales.map(record => record.value),
      colorscale: [
        [0, "#e5edf5"],
        [0.2, "#c2d5e6"],
        [0.45, "#86aecb"],
        [0.7, "#4e86b0"],
        [1, "#173e72"]
      ],
      colorbar: {
        title: {
          text: "Sales (USD)",
          side: "right",
          font: { size: 9, color: "#657386" }
        },
        tickprefix: "$",
        tickformat: "~s",
        thickness: 12,
        len: 0.78,
        outlinewidth: 0,
        tickfont: { size: 9, color: "#758294" }
      },
      marker: { line: { color: "#ffffff", width: 0.45 } },
      hovertemplate: "<b>%{location}</b><br>Sales: $%{z:,.0f}<extra></extra>"
    }], {
      autosize: true,
      margin: { l: 0, r: 0, t: 0, b: 0 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
      font: { family: "Inter, Segoe UI, Arial, sans-serif" },
      geo: {
        scope: "world",
        projection: { type: "natural earth" },
        showframe: false,
        showcoastlines: false,
        showland: true,
        landcolor: "#f0f3f6",
        showcountries: true,
        countrycolor: "#ffffff",
        bgcolor: "rgba(0,0,0,0)"
      }
    }, {
      responsive: true,
      displayModeBar: false,
      scrollZoom: false
    });
  } catch (error) {
    mapElement.hidden = true;
    mapStatus.hidden = false;
    mapStatus.textContent = `Map unavailable: ${error.message}`;
  }
}

async function renderDashboard() {
  const filters = currentFilters();
  const rows = filteredRows(filters);
  const kpis = selectedKpis(filters);
  const categorySales = totalsBy(rows, 3, dashboardData.dimensions.categories, 7)
    .sort((left, right) => right.value - left.value);
  const regionSales = totalsBy(rows, 2, dashboardData.dimensions.regions, 7)
    .sort((left, right) => right.value - left.value)
    .slice(0, 4);
  const segmentSales = totalsBy(rows, 1, dashboardData.dimensions.segments, 7)
    .sort((left, right) => right.value - left.value);
  const topProducts = totalsBy(rows, 5, dashboardData.dimensions.products, 7)
    .sort((left, right) => right.value - left.value)
    .slice(0, 6);

  document.querySelector("#kpi-orders").textContent = formatNumber(kpis.orders);
  document.querySelector("#kpi-customers").textContent = formatNumber(kpis.customers);
  document.querySelector("#kpi-sales").textContent = compactNumber(kpis.sales);
  document.querySelector("#kpi-profit").textContent = compactNumber(kpis.profit);

  renderMonthlySales(rows);
  renderBars(document.querySelector("#sales-by-category"), categorySales);
  renderBars(document.querySelector("#sales-by-region"), regionSales);
  renderCategoryProfit(rows);
  renderSegmentSales(rows);
  renderDiscountProfit(rows);
  renderBars(document.querySelector("#top-products"), topProducts);
  updateInsights(rows, categorySales, regionSales, segmentSales);
  dashboardStatus.hidden = rows.length > 0;
  dashboardStatus.textContent = rows.length > 0 ? "" : "No data matches the selected filters.";
  await renderCountrySales(rows);
}

async function initializeDashboard() {
  try {
    const response = await fetch("dashboard_data.json");
    if (!response.ok) {
      throw new Error(`Dashboard data could not be loaded (${response.status}).`);
    }
    dashboardData = await response.json();
    if (!dashboardData.dimensions || !Array.isArray(dashboardData.rows) || !dashboardData.kpis) {
      throw new Error("Dashboard data is incomplete or invalid.");
    }

    Object.entries(FILTERS).forEach(([filter, select]) => {
      appendOptions(select, dashboardData.dimensions[DIMENSIONS[filter]]);
      select.addEventListener("change", renderDashboard);
    });
    dashboardStatus.hidden = true;
    await renderDashboard();
  } catch (error) {
    dashboardStatus.hidden = false;
    dashboardStatus.textContent = `Dashboard unavailable: ${error.message}`;
    mapElement.hidden = true;
    mapStatus.hidden = false;
    mapStatus.textContent = "Country map is unavailable until dashboard data loads.";
  }
}

window.addEventListener("resize", () => {
  if (window.Plotly && mapElement && !mapElement.hidden) {
    Plotly.Plots.resize(mapElement);
  }
});

initializeDashboard();
