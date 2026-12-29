"use strict";

const mapElement = document.querySelector("#world-map");
const statusElement = document.querySelector("#map-status");

async function renderCountrySalesMap() {
  try {
    if (!window.Plotly) {
      throw new Error("The map library did not load. Check your internet connection and refresh.");
    }

    const response = await fetch("country_sales.json");
    if (!response.ok) {
      throw new Error(`Country sales data could not be loaded (${response.status}).`);
    }

    const countries = await response.json();
    if (!Array.isArray(countries) || countries.length === 0) {
      throw new Error("Country sales data is empty or invalid.");
    }

    const validCountries = countries.filter(country =>
      typeof country.country === "string" &&
      country.country.length > 0 &&
      Number.isFinite(country.sales)
    );
    if (validCountries.length === 0) {
      throw new Error("No valid country sales values were found.");
    }

    await Plotly.newPlot(mapElement, [{
      type: "choropleth",
      locationmode: "country names",
      locations: validCountries.map(country => country.country),
      z: validCountries.map(country => country.sales),
      text: validCountries.map(country => country.country),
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
      marker: {
        line: { color: "#ffffff", width: 0.45 }
      },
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

    statusElement.hidden = true;
    window.addEventListener("resize", () => Plotly.Plots.resize(mapElement));
  } catch (error) {
    mapElement.hidden = true;
    statusElement.textContent = `Map unavailable: ${error.message}`;
    statusElement.classList.add("map-status-error");
  }
}

renderCountrySalesMap();
