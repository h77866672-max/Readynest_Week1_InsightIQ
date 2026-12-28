"use strict";

const DATA_URL = /\/dashboard\/?$/.test(location.pathname)
  ? "../data/cleaned/superstore_cleaned.csv"
  : "data/cleaned/superstore_cleaned.csv";
const SEGMENT_COLORS = ["#5878f3", "#22b8a4", "#f4a261", "#8c70e8", "#e36c83"];
const DISCOUNT_ORDER = ["0%", "1-10%", "11-20%", "21-30%", "31-40%", "41-50%", "51-60%", "61-70%", "71-90%"];

const elements = {
  status: document.querySelector("#data-status"),
  year: document.querySelector("#year-filter"),
  segment: document.querySelector("#segment-filter"),
  region: document.querySelector("#region-filter"),
  categoryFilter: document.querySelector("#category-filter"),
  reset: document.querySelector("#reset-filters"),
  sales: document.querySelector("#kpi-sales"),
  profit: document.querySelector("#kpi-profit"),
  margin: document.querySelector("#kpi-margin"),
  orders: document.querySelector("#kpi-orders"),
  customers: document.querySelector("#kpi-customers"),
  quantity: document.querySelector("#kpi-quantity"),
  trend: document.querySelector("#trend-chart"),
  donut: document.querySelector("#segment-donut"),
  segmentTotal: document.querySelector("#segment-total"),
  segmentLegend: document.querySelector("#segment-legend"),
  categoryChart: document.querySelector("#category-chart"),
  regions: document.querySelector("#region-chart"),
  discounts: document.querySelector("#discount-chart"),
  products: document.querySelector("#products-table"),
  recordCount: document.querySelector("#record-count"),
  file: document.querySelector("#csv-file"),
  toast: document.querySelector("#toast")
};

let rows = [];

function parseCsv(text) {
  const matrix = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field.replace(/\r$/, ""));
      matrix.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field.length || row.length) {
    row.push(field.replace(/\r$/, ""));
    matrix.push(row);
  }

  const headers = (matrix.shift() || []).map((value, index) =>
    index === 0 ? value.replace(/^\uFEFF/, "").trim() : value.trim()
  );
  return matrix
    .filter(values => values.some(value => value !== ""))
    .map(values => {
      const record = {};
      headers.forEach((header, index) => {
        record[header] = (values[index] || "").trim();
      });
      return record;
    });
}

function numberValue(value) {
  const parsed = Number.parseFloat(String(value ?? "").replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function compactMoney(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2
  }).format(value);
}

function fullMoney(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", maximumFractionDigits: 0
  }).format(value);
}

function integer(value) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}

function percentage(value) {
  return `${value.toFixed(1)}%`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function discountBand(value, fallback) {
  if (fallback) return fallback.replace(/[–—]/g, "-");
  if (value <= 0) return "0%";
  if (value <= 0.1) return "1-10%";
  if (value <= 0.2) return "11-20%";
  if (value <= 0.3) return "21-30%";
  if (value <= 0.4) return "31-40%";
  if (value <= 0.5) return "41-50%";
  if (value <= 0.6) return "51-60%";
  if (value <= 0.7) return "61-70%";
  return "71-90%";
}

function optionValues(field, sortFn) {
  const values = [...new Set(rows.map(row => row[field]).filter(Boolean))];
  return sortFn ? values.sort(sortFn) : values.sort((a, b) => a.localeCompare(b));
}

function fillSelect(select, label, values) {
  select.replaceChildren(new Option(label, ""));
  values.forEach(value => select.add(new Option(value, value)));
  select.disabled = false;
}

function setupFilters() {
  fillSelect(elements.year, "All years", optionValues("Year-Month")
    .map(value => value.slice(0, 4))
    .filter((value, index, list) => list.indexOf(value) === index)
    .sort());
  fillSelect(elements.segment, "All segments", optionValues("Segment"));
  fillSelect(elements.region, "All regions", optionValues("Region"));
  fillSelect(elements.categoryFilter, "All categories", optionValues("Category"));
  [elements.year, elements.segment, elements.region, elements.categoryFilter].forEach(select =>
    select.addEventListener("change", renderDashboard)
  );
  elements.reset.disabled = false;
  elements.reset.addEventListener("click", () => {
    [elements.year, elements.segment, elements.region, elements.categoryFilter].forEach(select => {
      select.value = "";
    });
    renderDashboard();
  });
}

function filteredRows() {
  const year = elements.year.value;
  const segment = elements.segment.value;
  const region = elements.region.value;
  const category = elements.categoryFilter.value;
  return rows.filter(row =>
    (!year || String(row["Year-Month"] || "").slice(0, 4) === year) &&
    (!segment || row.Segment === segment) &&
    (!region || row.Region === region) &&
    (!category || row.Category === category)
  );
}

function aggregate(records) {
  const result = {
    sales: 0, profit: 0, quantity: 0, orders: new Set(), customers: new Set(),
    months: new Map(), categories: new Map(), regions: new Map(), segments: new Map(),
    discounts: new Map(), products: new Map()
  };

  records.forEach(row => {
    const sales = numberValue(row.Sales);
    const profit = numberValue(row.Profit);
    const quantity = numberValue(row.Quantity);
    result.sales += sales;
    result.profit += profit;
    result.quantity += quantity;
    if (row["Order ID"]) result.orders.add(row["Order ID"]);
    if (row["Customer ID"]) result.customers.add(row["Customer ID"]);

    const month = String(row["Year-Month"] || row["Order Date"] || "").slice(0, 7);
    if (month) addToGroup(result.months, month, sales);
    if (row.Category) addToGroup(result.categories, row.Category, sales);
    if (row.Region) addToGroup(result.regions, row.Region, profit);
    if (row.Segment) addToGroup(result.segments, row.Segment, sales);

    const band = discountBand(numberValue(row.Discount), row["Discount Band"]);
    addToGroup(result.discounts, band, profit);

    if (row["Product Name"]) {
      let product = result.products.get(row["Product Name"]);
      if (!product) {
        product = { sales: 0, profit: 0, orders: new Set(), category: row.Category || "Other" };
        result.products.set(row["Product Name"], product);
      }
      product.sales += sales;
      product.profit += profit;
      if (row["Order ID"]) product.orders.add(row["Order ID"]);
    }
  });
  return result;
}

function addToGroup(map, key, value) {
  map.set(key, (map.get(key) || 0) + value);
}

function renderKpis(data) {
  elements.sales.textContent = compactMoney(data.sales);
  elements.profit.textContent = compactMoney(data.profit);
  elements.margin.textContent = percentage(data.sales ? data.profit / data.sales * 100 : 0);
  elements.orders.textContent = integer(data.orders.size);
  elements.customers.textContent = integer(data.customers.size);
  elements.quantity.textContent = integer(data.quantity);
}

function renderTrend(months) {
  const points = [...months.entries()].sort(([a], [b]) => a.localeCompare(b));
  if (!points.length) {
    elements.trend.innerHTML = '<div class="chart-empty">No sales for this selection</div>';
    return;
  }

  const width = 760;
  const height = 220;
  const left = 54;
  const right = 16;
  const top = 12;
  const bottom = 28;
  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;
  const maxValue = Math.max(...points.map(([, value]) => value), 1);
  const x = index => left + (points.length === 1 ? chartWidth / 2 : index * chartWidth / (points.length - 1));
  const y = value => top + chartHeight - (value / maxValue) * chartHeight;
  const path = points.map(([, value], index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(" ");
  const area = `${path} L${x(points.length - 1).toFixed(1)},${(top + chartHeight).toFixed(1)} L${x(0).toFixed(1)},${(top + chartHeight).toFixed(1)} Z`;
  const grid = Array.from({ length: 4 }, (_, index) => {
    const value = maxValue * (3 - index) / 3;
    const yPos = top + index * chartHeight / 3;
    return `<line class="chart-gridline" x1="${left}" y1="${yPos}" x2="${width - right}" y2="${yPos}"></line>
      <text class="chart-axis-label" x="${left - 8}" y="${yPos + 3}" text-anchor="end">${escapeHtml(compactMoney(value))}</text>`;
  }).join("");
  const tickIndexes = points.map((_, index) => index).filter(index => index % 12 === 0 || index === points.length - 1);
  const ticks = tickIndexes.map(index => {
    const label = points[index][0];
    return `<text class="chart-axis-label" x="${x(index)}" y="${height - 5}" text-anchor="middle">${escapeHtml(label.slice(0, 4))}</text>`;
  }).join("");
  const circles = points.map(([month, value], index) => {
    if (index % 6 !== 0 && index !== points.length - 1) return "";
    return `<circle class="chart-point" cx="${x(index)}" cy="${y(value)}" r="3"><title>${escapeHtml(month)} · ${escapeHtml(fullMoney(value))}</title></circle>`;
  }).join("");

  elements.trend.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Monthly sales trend">
    <defs><linearGradient id="sales-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#5878f3" stop-opacity=".18"></stop><stop offset="100%" stop-color="#5878f3" stop-opacity="0"></stop></linearGradient></defs>
    ${grid}<path class="chart-area" d="${area}"></path><path class="chart-line" d="${path}"></path>${circles}${ticks}
  </svg>`;
}

function renderDonut(segments, totalSales) {
  const entries = [...segments.entries()].sort((a, b) => b[1] - a[1]);
  elements.segmentTotal.textContent = compactMoney(totalSales);
  if (!entries.length || totalSales <= 0) {
    elements.donut.style.background = "conic-gradient(#e9edf4 0 100%)";
    elements.segmentLegend.innerHTML = '<span class="empty-note">No sales for this selection</span>';
    return;
  }
  let offset = 0;
  const slices = entries.map(([, value], index) => {
    const start = offset;
    offset += Math.max(0, value) / totalSales * 100;
    return `${SEGMENT_COLORS[index % SEGMENT_COLORS.length]} ${start.toFixed(2)}% ${offset.toFixed(2)}%`;
  });
  elements.donut.style.background = `conic-gradient(${slices.join(", ")})`;
  elements.donut.setAttribute("aria-label", entries.map(([name, value]) =>
    `${name}: ${percentage(value / totalSales * 100)}`
  ).join(", "));
  elements.segmentLegend.innerHTML = entries.map(([name, value], index) =>
    `<div class="segment-row"><span class="segment-swatch" style="background:${SEGMENT_COLORS[index % SEGMENT_COLORS.length]}"></span>
      <span class="segment-name">${escapeHtml(name)}</span><span class="segment-share">${percentage(value / totalSales * 100)}</span></div>`
  ).join("");
}

function renderBars(container, group, colorClass, maxItems) {
  const entries = [...group.entries()].sort((a, b) => b[1] - a[1]).slice(0, maxItems);
  if (!entries.length) {
    container.innerHTML = '<span class="empty-note">No data for this selection</span>';
    return;
  }
  const max = Math.max(...entries.map(([, value]) => value), 0);
  container.innerHTML = entries.map(([label, value]) => {
    const width = max > 0 ? Math.max(value > 0 ? 2 : 0, value / max * 100) : 0;
    return `<div class="bar-row"><span class="bar-label" title="${escapeHtml(label)}">${escapeHtml(label)}</span>
      <div class="bar-track"><div class="bar-fill ${colorClass}" style="width:${width.toFixed(2)}%"></div></div>
      <span class="bar-value">${escapeHtml(compactMoney(value))}</span></div>`;
  }).join("");
}

function renderDiscounts(discounts) {
  const values = DISCOUNT_ORDER.map(label => [label, discounts.get(label) || 0])
    .filter(([label, value]) => discounts.has(label) || value !== 0);
  if (!values.length) {
    elements.discounts.innerHTML = '<span class="empty-note">No data for this selection</span>';
    return;
  }
  const max = Math.max(...values.map(([, value]) => value), 0);
  elements.discounts.innerHTML = values.map(([label, value]) => {
    const height = max > 0 ? Math.max(value > 0 ? 3 : 0, value / max * 100) : 0;
    return `<div class="discount-col"><span class="discount-value">${escapeHtml(compactMoney(value))}</span>
      <div class="discount-bar-wrap"><div class="discount-bar" style="height:${height.toFixed(2)}%"><title>${escapeHtml(label)}: ${escapeHtml(fullMoney(value))}</title></div></div>
      <span class="discount-label" title="${escapeHtml(label)}">${escapeHtml(label)}</span></div>`;
  }).join("");
}

function renderProducts(products) {
  const entries = [...products.entries()].sort((a, b) => b[1].sales - a[1].sales).slice(0, 6);
  if (!entries.length) {
    elements.products.innerHTML = '<tr><td class="table-empty" colspan="5">No products for this selection</td></tr>';
    return;
  }
  elements.products.innerHTML = entries.map(([name, product]) =>
    `<tr><td>${escapeHtml(name)}</td><td><span class="product-category">${escapeHtml(product.category)}</span></td>
      <td class="numeric">${integer(product.orders.size)}</td><td class="numeric">${fullMoney(product.sales)}</td>
      <td class="numeric">${fullMoney(product.profit)}</td></tr>`
  ).join("");
}

function renderDashboard() {
  if (!rows.length) return;
  const records = filteredRows();
  const data = aggregate(records);
  renderKpis(data);
  renderTrend(data.months);
  renderDonut(data.segments, data.sales);
  renderBars(elements.categoryChart, data.categories, "category-fill", 5);
  renderBars(elements.regions, data.regions, "region-fill", 7);
  renderDiscounts(data.discounts);
  renderProducts(data.products);
  elements.recordCount.textContent = `${integer(records.length)} of ${integer(rows.length)} order lines`;
}

function setStatus(message, state) {
  elements.status.classList.toggle("is-ready", state === "ready");
  elements.status.classList.toggle("is-error", state === "error");
  elements.status.querySelector("span:last-child").textContent = message;
}

function showError(message) {
  elements.toast.textContent = message;
  elements.toast.hidden = false;
}

function loadDataset(csvText) {
  rows = parseCsv(csvText);
  if (!rows.length || !rows[0].Sales || !rows[0]["Order ID"]) {
    rows = [];
    throw new Error("The selected file does not look like the cleaned Superstore CSV. It should include Sales and Order ID columns.");
  }
  setupFilters();
  renderDashboard();
  setStatus(`Dataset loaded · ${integer(rows.length)} rows`, "ready");
}

async function initialize() {
  try {
    if (location.protocol === "file:") {
      throw new Error("Browsers block automatic CSV loading when this page is opened directly. Start a local web server in the project folder, or choose the cleaned CSV file below.");
    }
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`Could not load the dataset (${response.status}). Choose the cleaned CSV file below.`);
    loadDataset(await response.text());
  } catch (error) {
    setStatus("Dataset not loaded", "error");
    elements.recordCount.textContent = "Dataset connection required";
    elements.file.hidden = false;
    showError(error.message);
    const statusText = elements.status.querySelector("span:last-child");
    statusText.textContent = "Choose cleaned CSV";
    elements.status.setAttribute("role", "button");
    elements.status.tabIndex = 0;
    elements.status.addEventListener("click", () => elements.file.click(), { once: true });
    elements.status.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") elements.file.click();
    });
  }
}

elements.file.addEventListener("change", async event => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    loadDataset(await file.text());
    elements.toast.hidden = true;
  } catch (error) {
    setStatus("Dataset not loaded", "error");
    showError(error.message);
  }
});

initialize();
