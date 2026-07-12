/**
 * Ames Housing Valuation Dashboard - Core Controller Logic
 * Computes regression equations, renders the SHAP waterfall chart, handles the CMA Canvas Map,
 * drives Chart.js pricing histories, and processes client-side mortgage/proceeds calculators.
 */

// Local state tracking
let currentValuation = 0;
let currentNeighborhood = "CollgCr";
let chartInstance = null;
let hoveredComp = null;
let selectedCompId = null;

// DOM Elements
const elements = {
  neighborhoodSelect: document.getElementById("neighborhood-select"),
  grLivAreaInput: document.getElementById("gr-liv-area"),
  grLivAreaVal: document.getElementById("gr-liv-area-val"),
  totalBsmtSFInput: document.getElementById("total-bsmt-sf"),
  totalBsmtSFVal: document.getElementById("total-bsmt-sf-val"),
  overallQualBtns: document.querySelectorAll(".qual-btn[data-qual]"),
  overallCondInput: document.getElementById("overall-cond"),
  overallCondVal: document.getElementById("overall-cond-val"),
  yearBuiltInput: document.getElementById("year-built"),
  yearBuiltVal: document.getElementById("year-built-val"),
  yearRemodInput: document.getElementById("year-remod"),
  yearRemodVal: document.getElementById("year-remod-val"),
  bedroomsBtns: document.querySelectorAll('input[name="bedrooms"]'),
  bathroomsBtns: document.querySelectorAll('input[name="bathrooms"]'),
  garageCarsBtns: document.querySelectorAll('input[name="garage-cars"]'),
  kitchenQualSelect: document.getElementById("kitchen-qual"),
  fireplacesInput: document.getElementById("fireplaces"),
  fireplacesVal: document.getElementById("fireplaces-val"),
  
  // Output targets
  valPrice: document.getElementById("val-price"),
  valRange: document.getElementById("val-range"),
  confidenceBadge: document.getElementById("confidence-badge"),
  confidenceScore: document.getElementById("confidence-score"),
  pricePerSqFt: document.getElementById("price-per-sqft"),
  rentEstimate: document.getElementById("rent-estimate"),
  capRate: document.getElementById("cap-rate"),
  
  // Custom Components
  waterfallChart: document.getElementById("waterfall-chart"),
  waterfallInsights: document.getElementById("waterfall-insights"),
  mapCanvas: document.getElementById("map-canvas"),
  mapOverlay: document.getElementById("map-overlay"),
  cmaTableBody: document.getElementById("cma-table-body"),
  themeToggleBtn: document.getElementById("theme-toggle-btn"),
  downloadReportBtn: document.getElementById("download-report-btn"),
  
  // Calculators
  netCommission: document.getElementById("net-commission"),
  netCommissionVal: document.getElementById("net-commission-val"),
  netCommissionPct: document.getElementById("net-commission-pct"),
  netClosing: document.getElementById("net-closing"),
  netClosingVal: document.getElementById("net-closing-val"),
  netClosingPct: document.getElementById("net-closing-pct"),
  netPayoff: document.getElementById("net-payoff"),
  netProceeds: document.getElementById("net-proceeds"),
  
  mortgageDownPayment: document.getElementById("mortgage-downpayment"),
  mortgageDownPaymentVal: document.getElementById("mortgage-downpayment-val"),
  mortgageRate: document.getElementById("mortgage-rate"),
  mortgagePayment: document.getElementById("mortgage-payment")
};

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
  setupEventListeners();
  loadNeighborhoods();
  calculateValuation();
  toggleTheme(true); // Load saved theme or dark mode default
});

// Setup event listeners for inputs
function setupEventListeners() {
  elements.neighborhoodSelect.addEventListener("change", (e) => {
    currentNeighborhood = e.target.value;
    updateNeighborhoodDescription();
    // Calibrate slider limits based on neighborhood averages
    adjustSliderLimits(currentNeighborhood);
    calculateValuation();
    updateTrendsChart();
  });

  // Sliders and Selects
  const inputs = [
    elements.grLivAreaInput, elements.totalBsmtSFInput, elements.overallCondInput,
    elements.yearBuiltInput, elements.yearRemodInput, elements.kitchenQualSelect, elements.fireplacesInput
  ];

  inputs.forEach(input => {
    input.addEventListener("input", (e) => {
      // Sync label values
      const valEl = document.getElementById(`${e.target.id}-val`);
      if (valEl) {
        valEl.textContent = e.target.value;
      }
      // YearRemod cannot be before YearBuilt
      if (e.target.id === "year-built") {
        elements.yearRemodInput.min = e.target.value;
        if (parseInt(elements.yearRemodInput.value) < parseInt(e.target.value)) {
          elements.yearRemodInput.value = e.target.value;
          elements.yearRemodVal.textContent = e.target.value;
        }
      }
      calculateValuation();
    });
  });

  // Quality Buttons
  elements.overallQualBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      elements.overallQualBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      calculateValuation();
    });
  });

  // Radio Toggles
  const radios = [...elements.bedroomsBtns, ...elements.bathroomsBtns, ...elements.garageCarsBtns];
  radios.forEach(radio => {
    radio.addEventListener("change", calculateValuation);
  });

  // Calculators Live Inputs
  elements.netCommission.addEventListener("input", (e) => {
    elements.netCommissionVal.textContent = e.target.value + "%";
    updateCalculators();
  });
  elements.netClosing.addEventListener("input", (e) => {
    elements.netClosingVal.textContent = e.target.value + "%";
    updateCalculators();
  });
  elements.netPayoff.addEventListener("input", updateCalculators);
  elements.mortgageDownPayment.addEventListener("input", (e) => {
    elements.mortgageDownPaymentVal.textContent = e.target.value + "%";
    updateCalculators();
  });
  elements.mortgageRate.addEventListener("input", updateCalculators);

  // Theme Switcher
  elements.themeToggleBtn.addEventListener("click", () => toggleTheme(false));

  // PDF Download Trigger
  elements.downloadReportBtn.addEventListener("click", () => {
    window.print();
  });

  // Canvas Map Listeners
  setupMapInteraction();
}

// Adjust sliders depending on chosen neighborhood
function adjustSliderLimits(neighborhood) {
  const nData = AMES_DATA.neighborhoods[neighborhood];
  
  // Set ranges based on neighborhood bands to prevent out-of-bound spec combinations
  if (neighborhood === "NridgHt" || neighborhood === "StoneBr") {
    // Premium houses
    elements.grLivAreaInput.min = 1400;
    elements.grLivAreaInput.max = 4000;
    if (elements.grLivAreaInput.value < 1400) elements.grLivAreaInput.value = 2200;
  } else if (neighborhood === "Edwards" || neighborhood === "OldTown") {
    // Compact/affordable
    elements.grLivAreaInput.min = 700;
    elements.grLivAreaInput.max = 2200;
    if (elements.grLivAreaInput.value > 2200) elements.grLivAreaInput.value = 1200;
  } else {
    // Midrange
    elements.grLivAreaInput.min = 900;
    elements.grLivAreaInput.max = 3000;
  }
  
  elements.grLivAreaVal.textContent = elements.grLivAreaInput.value;
  elements.totalBsmtSFVal.textContent = elements.totalBsmtSFInput.value;
}

// Populate neighborhood selection
function loadNeighborhoods() {
  elements.neighborhoodSelect.innerHTML = "";
  for (const key in AMES_DATA.neighborhoods) {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = AMES_DATA.neighborhoods[key].name;
    if (key === currentNeighborhood) opt.selected = true;
    elements.neighborhoodSelect.appendChild(opt);
  }
  updateNeighborhoodDescription();
}

function updateNeighborhoodDescription() {
  const descEl = document.getElementById("neighborhood-desc");
  if (descEl) {
    descEl.textContent = AMES_DATA.neighborhoods[currentNeighborhood].description;
  }
}

// Theme handling
function toggleTheme(initial = false) {
  const root = document.documentElement;
  const isDark = root.classList.contains("dark");
  
  if (initial) {
    const saved = localStorage.getItem("theme");
    if (saved === "light") {
      root.classList.remove("dark");
      elements.themeToggleBtn.innerHTML = "🌙";
    } else {
      root.classList.add("dark");
      elements.themeToggleBtn.innerHTML = "☀️";
    }
  } else {
    if (isDark) {
      root.classList.remove("dark");
      elements.themeToggleBtn.innerHTML = "🌙";
      localStorage.setItem("theme", "light");
    } else {
      root.classList.add("dark");
      elements.themeToggleBtn.innerHTML = "☀️";
      localStorage.setItem("theme", "dark");
    }
    // Redraw graphs/map with new theme styling colors
    updateTrendsChart();
    drawMap();
  }
}

// Core Ames-Calibrated Valuation Calculations
function calculateValuation() {
  // 1. Gather specs
  const neighborhoodKey = elements.neighborhoodSelect.value;
  const grLivArea = parseInt(elements.grLivAreaInput.value);
  const totalBsmtSF = parseInt(elements.totalBsmtSFInput.value);
  
  let overallQual = 6;
  elements.overallQualBtns.forEach(btn => {
    if (btn.classList.contains("active")) overallQual = parseInt(btn.dataset.qual);
  });
  
  const overallCond = parseInt(elements.overallCondInput.value);
  const yearBuilt = parseInt(elements.yearBuiltInput.value);
  const yearRemod = parseInt(elements.yearRemodInput.value);
  
  let bedrooms = 3;
  elements.bedroomsBtns.forEach(btn => { if (btn.checked) bedrooms = parseInt(btn.value); });
  
  let bathrooms = 2.0;
  elements.bathroomsBtns.forEach(btn => { if (btn.checked) bathrooms = parseFloat(btn.value); });
  
  let garageCars = 2;
  elements.garageCarsBtns.forEach(btn => { if (btn.checked) garageCars = parseInt(btn.value); });
  
  const kitchenQual = elements.kitchenQualSelect.value;
  const fireplaces = parseInt(elements.fireplacesInput.value);
  
  // 2. Linear Regression Formula
  const nData = AMES_DATA.neighborhoods[neighborhoodKey];
  const coef = AMES_DATA.coefficients;
  
  // Compute individual SHAP contributions for waterfall visualization
  const drivers = {};
  
  // Base intercept
  drivers.base = coef.basePrice + nData.basePrice;
  
  // Size (Above ground living area & basement)
  drivers.grLivArea = (grLivArea - 1400) * nData.pricePerSqFt; // relative to 1400 sf base
  drivers.totalBsmtSF = (totalBsmtSF - 900) * coef.totalBsmtSF; // relative to 900 sf base
  
  // Material Quality and Condition
  drivers.overallQual = (overallQual - coef.overallQualBase) * nData.qualityMultiplier;
  drivers.overallCond = (overallCond - coef.overallCondBase) * coef.overallCondFactor;
  
  // Construction age & Remodeling
  const age = 2026 - yearBuilt;
  const remAge = 2026 - yearRemod;
  const rawDepreciation = -age * coef.depreciationRate;
  const remodPremium = (yearRemod - yearBuilt) * coef.remodelAppreciation;
  drivers.ageRemod = rawDepreciation + remodPremium;
  
  // Amenities & Specs
  drivers.bedrooms = (bedrooms - coef.bedroomsBase) * coef.bedroomFactor;
  drivers.bathrooms = (bathrooms - coef.bathroomsBase) * coef.bathroomFactor;
  drivers.garageCars = (garageCars - coef.garageCarsBase) * coef.garageCarsFactor;
  drivers.kitchenQual = coef.kitchenQual[kitchenQual] || 0;
  drivers.fireplaces = fireplaces * coef.fireplacesFactor;
  
  // 3. Compute final predicted price
  let predictedPrice = Object.values(drivers).reduce((sum, current) => sum + current, 0);
  
  // Floor limit for model stability
  if (predictedPrice < 35000) predictedPrice = 35000;
  currentValuation = Math.round(predictedPrice);
  
  // 4. Update UI Outputs
  animateNumberDisplay(elements.valPrice, currentValuation, "$");
  
  // Price Range (Confidence interval +/- 7.5% based on overall variability in Ames)
  const rangeMin = Math.round(currentValuation * 0.925);
  const rangeMax = Math.round(currentValuation * 1.075);
  elements.valRange.textContent = `$${rangeMin.toLocaleString()} - $${rangeMax.toLocaleString()}`;
  
  // Price per Sq Ft
  const ppsf = Math.round(currentValuation / grLivArea);
  elements.pricePerSqFt.textContent = `$${ppsf}/sqft`;
  
  // Rent Estimate & Yield (Ames standard ~0.75% of sales price monthly yield cap)
  const rent = Math.round(currentValuation * 0.0068);
  elements.rentEstimate.textContent = `$${rent.toLocaleString()}/mo`;
  
  const annualRent = rent * 12;
  const cap = ((annualRent / currentValuation) * 100).toFixed(1);
  elements.capRate.textContent = `${cap}%`;
  
  // 5. Confidence Score Calculations (based on how far inputs deviate from neighborhood averages)
  const confidence = computeConfidenceScore(neighborhoodKey, grLivArea, overallQual, yearBuilt);
  updateConfidenceUI(confidence);
  
  // 6. Draw SHAP Waterfall Chart
  renderWaterfallChart(drivers, currentValuation);
  
  // 7. Update Calculators & CMA tables
  updateCalculators();
  updateCmaTable(neighborhoodKey, grLivArea, overallQual, yearBuilt);
  drawMap();
}

// Compute confidence score based on feature similarity
function computeConfidenceScore(neighborhoodKey, grLivArea, overallQual, yearBuilt) {
  const comps = AMES_DATA.neighborhoods[neighborhoodKey].comps;
  if (!comps.length) return 85;
  
  // Compute average stats of comps
  const avgSqft = comps.reduce((sum, c) => sum + c.grLivArea, 0) / comps.length;
  const avgQual = comps.reduce((sum, c) => sum + c.overallQual, 0) / comps.length;
  const avgYear = comps.reduce((sum, c) => sum + c.yearBuilt, 0) / comps.length;
  
  // Calculate percent deviations
  const sqftDev = Math.abs(grLivArea - avgSqft) / avgSqft;
  const qualDev = Math.abs(overallQual - avgQual) / 10;
  const yearDev = Math.abs(yearBuilt - avgYear) / 100;
  
  const totalDev = (sqftDev * 0.4) + (qualDev * 0.4) + (yearDev * 0.2);
  let score = Math.round(95 - (totalDev * 100));
  
  if (score > 98) score = 98;
  if (score < 60) score = 60;
  return score;
}

function updateConfidenceUI(score) {
  elements.confidenceScore.textContent = `${score}%`;
  
  // Clear classes
  elements.confidenceBadge.className = "badge-confidence";
  
  if (score >= 88) {
    elements.confidenceBadge.classList.add("badge-high");
    elements.confidenceBadge.innerHTML = `<span class="pulse-indicator" style="background-color: var(--success)"></span> High Confidence`;
  } else if (score >= 75) {
    elements.confidenceBadge.classList.add("badge-med");
    elements.confidenceBadge.innerHTML = `<span class="pulse-indicator" style="background-color: var(--warning)"></span> Med Confidence`;
  } else {
    elements.confidenceBadge.classList.add("badge-low");
    elements.confidenceBadge.innerHTML = `<span class="pulse-indicator" style="background-color: var(--danger)"></span> Low Data Density`;
  }
}

// Animate numbers for polished visuals
function animateNumberDisplay(element, endVal, prefix = "") {
  let startVal = parseInt(element.textContent.replace(/[^0-9]/g, '')) || 0;
  if (startVal === endVal) {
    element.textContent = prefix + endVal.toLocaleString();
    return;
  }
  
  const duration = 400;
  const startTime = performance.now();
  
  function updateNumber(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    // Ease out quad
    const easeProgress = progress * (2 - progress);
    const currentVal = Math.round(startVal + (endVal - startVal) * easeProgress);
    
    element.textContent = prefix + currentVal.toLocaleString();
    
    if (progress < 1) {
      requestAnimationFrame(updateNumber);
    }
  }
  requestAnimationFrame(updateNumber);
}

// Render dynamic SHAP Waterfall explanation chart
function renderWaterfallChart(drivers, finalValue) {
  elements.waterfallChart.innerHTML = "";
  
  // Format items chronologically for waterfall rendering
  const waterfallSteps = [
    { key: "base", label: "Ames Base + Neighborhood", val: drivers.base },
    { key: "grLivArea", label: "Above Grade Living Area", val: drivers.grLivArea },
    { key: "totalBsmtSF", label: "Basement Area", val: drivers.totalBsmtSF },
    { key: "overallQual", label: "Material Finish (Quality)", val: drivers.overallQual },
    { key: "overallCond", label: "Property Condition", val: drivers.overallCond },
    { key: "ageRemod", label: "Age & Remodel Status", val: drivers.ageRemod },
    { key: "bedrooms", label: "Bedrooms Layout", val: drivers.bedrooms },
    { key: "bathrooms", label: "Bathrooms Configuration", val: drivers.bathrooms },
    { key: "garageCars", label: "Garage Size", val: drivers.garageCars },
    { key: "kitchenQual", label: "Kitchen Upgrades", val: drivers.kitchenQual },
    { key: "fireplaces", label: "Fireplaces", val: drivers.fireplaces },
    { key: "total", label: "Estimated Market Value", val: finalValue, isTotal: true }
  ];
  
  // Filter out microscopic drivers (less than $1k change) to keep clean layout
  const filteredSteps = waterfallSteps.filter((s, idx) => {
    if (idx === 0 || idx === waterfallSteps.length - 1) return true;
    return Math.abs(s.val) >= 1000;
  });

  // Calculate the running values and coordinates
  let runningTotal = 0;
  let maxScaleVal = 0;
  
  // Determine scale maximum boundaries
  filteredSteps.forEach(step => {
    if (step.isTotal) {
      if (step.val > maxScaleVal) maxScaleVal = step.val;
    } else {
      const nextVal = runningTotal + step.val;
      if (runningTotal > maxScaleVal) maxScaleVal = runningTotal;
      if (nextVal > maxScaleVal) maxScaleVal = nextVal;
      runningTotal = nextVal;
    }
  });
  
  // Add margin padding to top of scale
  maxScaleVal *= 1.05;
  runningTotal = 0;
  
  // Render each step row
  filteredSteps.forEach((step, index) => {
    const row = document.createElement("div");
    row.className = "waterfall-row";
    
    // Label
    const labelEl = document.createElement("div");
    labelEl.className = "waterfall-label";
    labelEl.textContent = step.label;
    row.appendChild(labelEl);
    
    // Bar track
    const track = document.createElement("div");
    track.className = "waterfall-bar-track";
    
    const bar = document.createElement("div");
    bar.className = "waterfall-bar";
    
    let leftPct = 0;
    let widthPct = 0;
    
    if (step.isTotal) {
      // Bar spans from zero to final estimate
      leftPct = 0;
      widthPct = (step.val / maxScaleVal) * 100;
      bar.classList.add("total");
    } else if (step.key === "base") {
      // Bar spans from zero to base intercept
      leftPct = 0;
      widthPct = (step.val / maxScaleVal) * 100;
      bar.classList.add("base");
      runningTotal = step.val;
    } else {
      // Floating waterfall block
      const prevTotal = runningTotal;
      runningTotal += step.val;
      
      const minVal = Math.min(prevTotal, runningTotal);
      const absVal = Math.abs(step.val);
      
      leftPct = (minVal / maxScaleVal) * 100;
      widthPct = (absVal / maxScaleVal) * 100;
      
      bar.classList.add(step.val >= 0 ? "positive" : "negative");
    }
    
    bar.style.left = `${leftPct}%`;
    bar.style.width = `${widthPct}%`;
    track.appendChild(bar);
    row.appendChild(track);
    
    // Value label
    const valEl = document.createElement("div");
    valEl.className = "waterfall-value";
    
    if (step.isTotal) {
      valEl.textContent = `$${step.val.toLocaleString()}`;
      valEl.classList.add("total");
    } else if (step.key === "base") {
      valEl.textContent = `$${step.val.toLocaleString()}`;
      valEl.classList.add("base");
    } else {
      const prefix = step.val >= 0 ? "+" : "";
      valEl.textContent = `${prefix}$${Math.round(step.val).toLocaleString()}`;
      valEl.classList.add(step.val >= 0 ? "positive" : "negative");
    }
    
    row.appendChild(valEl);
    elements.waterfallChart.appendChild(row);
  });
  
  // Highlight driver text insights
  generateDriverInsights(drivers);
}

// Generate human readable insights
function generateDriverInsights(drivers) {
  elements.waterfallInsights.innerHTML = "";
  
  // Sort drivers by magnitude to find top impactors
  const driverEntries = Object.entries(drivers)
    .filter(([key]) => key !== "base")
    .map(([key, val]) => ({ key, val }));
    
  const positiveDrivers = driverEntries.filter(d => d.val > 0).sort((a,b) => b.val - a.val);
  const negativeDrivers = driverEntries.filter(d => d.val < 0).sort((a,b) => a.val - b.val);
  
  const list = document.createElement("ul");
  list.className = "insights-list";
  
  const labelsMap = {
    grLivArea: "above-ground living space",
    totalBsmtSF: "basement size",
    overallQual: "overall building finishes",
    overallCond: "present property condition",
    ageRemod: "year of build/remodel",
    bedrooms: "bedrooms distribution",
    bathrooms: "bathrooms count",
    garageCars: "garage capacity",
    kitchenQual: "kitchen remodel upgrades",
    fireplaces: "fireplaces presence"
  };

  // Top positive driver
  if (positiveDrivers.length > 0) {
    const topPos = positiveDrivers[0];
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="insights-icon" style="color: var(--success)">🟢</span>
      <span><strong>Top Appreciation Driver:</strong> Superior <strong>${labelsMap[topPos.key]}</strong> added an estimated <strong>+$${Math.round(topPos.val).toLocaleString()}</strong> to the base value.</span>
    `;
    list.appendChild(li);
  }
  
  // Top negative driver
  if (negativeDrivers.length > 0) {
    const topNeg = negativeDrivers[0];
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="insights-icon" style="color: var(--danger)">🔴</span>
      <span><strong>Top Depreciation Driver:</strong> Property age or spec constraints on <strong>${labelsMap[topNeg.key]}</strong> reduced overall potential by <strong>-$${Math.round(Math.abs(topNeg.val)).toLocaleString()}</strong>.</span>
    `;
    list.appendChild(li);
  } else {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="insights-icon" style="color: var(--info)">🔵</span>
      <span><strong>Model Insight:</strong> All customizable parameters are currently performing at or above baseline averages for this neighborhood.</span>
    `;
    list.appendChild(li);
  }
  
  elements.waterfallInsights.appendChild(list);
}

// Compare sales table and score similarity
function updateCmaTable(neighborhoodKey, grLivArea, overallQual, yearBuilt) {
  const comps = AMES_DATA.neighborhoods[neighborhoodKey].comps;
  elements.cmaTableBody.innerHTML = "";
  
  // Calculate similarity match score for each comp
  const ratedComps = comps.map(comp => {
    // Distance similarity
    const distScore = Math.max(0, 100 - (comp.distance * 100));
    // Sqft similarity
    const sqftScore = Math.max(0, 100 - (Math.abs(comp.grLivArea - grLivArea) / grLivArea * 200));
    // Quality similarity
    const qualScore = Math.max(0, 100 - (Math.abs(comp.overallQual - overallQual) * 20));
    // Age similarity
    const ageScore = Math.max(0, 100 - (Math.abs(comp.yearBuilt - yearBuilt) * 1.5));
    
    const similarity = Math.round((distScore * 0.2) + (sqftScore * 0.4) + (qualScore * 0.2) + (ageScore * 0.2));
    
    return { ...comp, similarity };
  });
  
  // Sort comps by highest similarity
  ratedComps.sort((a, b) => b.similarity - a.similarity);
  
  // Populate table rows
  ratedComps.forEach(comp => {
    const row = document.createElement("tr");
    row.dataset.compId = comp.id;
    if (comp.id === selectedCompId) {
      row.className = "active-comp";
    }
    
    row.innerHTML = `
      <td><strong>${comp.address}</strong></td>
      <td><strong>$${comp.price.toLocaleString()}</strong></td>
      <td>${comp.grLivArea} sqft</td>
      <td>${comp.overallQual}/10</td>
      <td>${comp.yearBuilt}</td>
      <td>${comp.distance} mi</td>
      <td><span class="similarity-badge">${comp.similarity}% Match</span></td>
    `;
    
    row.addEventListener("click", () => {
      selectedCompId = comp.id;
      // Re-trigger visual highlight
      updateCmaTable(neighborhoodKey, grLivArea, overallQual, yearBuilt);
      drawMap();
    });
    
    elements.cmaTableBody.appendChild(row);
  });
  
  // Save current neighborhood comps globally for map usage
  window.activeComps = ratedComps;
}

// Interactive Map Canvas Setup
function setupMapInteraction() {
  const canvas = elements.mapCanvas;
  
  // Set correct sizing resolving High DPI screens blur
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  
  // Mouse Move listener
  canvas.addEventListener("mousemove", (e) => {
    const cRect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - cRect.left;
    const mouseY = e.clientY - cRect.top;
    
    let found = null;
    const comps = window.activeComps || [];
    
    // Check if close to comp markers (radius ~ 10px)
    for (const comp of comps) {
      const dx = mouseX - comp.x;
      const dy = mouseY - comp.y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      
      if (dist < 12) {
        found = comp;
        break;
      }
    }
    
    if (found) {
      canvas.style.cursor = "pointer";
      hoveredComp = found;
      showMapPopup(e.clientX, e.clientY, found);
    } else {
      canvas.style.cursor = "default";
      hoveredComp = null;
      elements.mapOverlay.style.display = "none";
    }
    drawMap();
  });
  
  // Click listener
  canvas.addEventListener("click", () => {
    if (hoveredComp) {
      selectedCompId = hoveredComp.id;
      
      // Select the table row
      const rows = elements.cmaTableBody.querySelectorAll("tr");
      rows.forEach(row => {
        row.classList.remove("active-comp");
        if (row.dataset.compId === selectedCompId) {
          row.classList.add("active-comp");
          // Scroll row into view smoothly
          row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
      drawMap();
    }
  });

  // Watch resize to prevent distortion
  window.addEventListener("resize", () => {
    const r = canvas.getBoundingClientRect();
    canvas.width = r.width * dpr;
    canvas.height = r.height * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    drawMap();
  });
}

function showMapPopup(clientX, clientY, comp) {
  const overlay = elements.mapOverlay;
  overlay.style.display = "block";
  overlay.style.left = `${clientX - elements.mapCanvas.getBoundingClientRect().left + 15}px`;
  overlay.style.top = `${clientY - elements.mapCanvas.getBoundingClientRect().top + 15}px`;
  
  overlay.innerHTML = `
    <strong>${comp.address}</strong><br/>
    <span style="color:var(--primary);font-weight:700;font-size:0.9rem;">$${comp.price.toLocaleString()}</span><br/>
    Specs: ${comp.grLivArea} sf | ${comp.overallQual} Qual | ${comp.bedrooms} Bed<br/>
    Distance: ${comp.distance} mi (${comp.similarity}% match)
  `;
}

// Draw Ames streets, subject property, and comps on canvas
function drawMap() {
  const canvas = elements.mapCanvas;
  const ctx = canvas.getContext("2d");
  const rect = canvas.getBoundingClientRect();
  const width = rect.width;
  const height = rect.height;
  
  // Clear canvas
  ctx.clearRect(0, 0, width, height);
  
  // Get theme status
  const isDark = document.documentElement.classList.contains("dark");
  
  // Colors based on theme
  const streetColor = isDark ? "#1e293b" : "#e2e8f0";
  const gridColor = isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)";
  const waterColor = isDark ? "#172554" : "#eff6ff";
  
  // Draw grid lines
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;
  const gridSize = 30;
  for (let x = 0; x < width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  
  // Draw simulated stream/lake for Ames geography aesthetic
  ctx.fillStyle = waterColor;
  ctx.beginPath();
  ctx.arc(width * 0.9, height * 0.2, 50, 0, 2 * Math.PI);
  ctx.fill();
  
  // Draw Ames street grid system (mocked layout)
  ctx.strokeStyle = streetColor;
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  
  // Grand Avenue & Lincoln Way intersections
  const streets = [
    { x1: 50, y1: 0, x2: 50, y2: height },
    { x1: 250, y1: 0, x2: 250, y2: height },
    { x1: 400, y1: 0, x2: 400, y2: height },
    { x1: 0, y1: 120, x2: width, y2: 120 },
    { x1: 0, y1: 250, x2: width, y2: 250 },
    { x1: 0, y1: 380, x2: width, y2: 380 }
  ];
  
  streets.forEach(street => {
    ctx.beginPath();
    ctx.moveTo(street.x1, street.y1);
    ctx.lineTo(street.x2, street.y2);
    ctx.stroke();
  });
  
  // Draw secondary streets
  ctx.lineWidth = 6;
  ctx.strokeStyle = isDark ? "#1e293b" : "#cbd5e1";
  const subStreets = [
    { x1: 150, y1: 120, x2: 150, y2: 380 },
    { x1: 320, y1: 0, x2: 320, y2: 250 }
  ];
  subStreets.forEach(street => {
    ctx.beginPath();
    ctx.moveTo(street.x1, street.y1);
    ctx.lineTo(street.x2, street.y2);
    ctx.stroke();
  });
  
  // Draw street labels
  ctx.fillStyle = isDark ? "#475569" : "#94a3b8";
  ctx.font = "bold 9px sans-serif";
  ctx.fillText("GRAND AVE", 256, 40);
  ctx.fillText("LINCOLN WAY", 15, 244);
  
  // Draw Comps
  const comps = window.activeComps || [];
  comps.forEach(comp => {
    const isSelected = comp.id === selectedCompId;
    const isHovered = hoveredComp && comp.id === hoveredComp.id;
    
    // Draw outer halo
    if (isSelected || isHovered) {
      ctx.fillStyle = isSelected ? "rgba(99, 102, 241, 0.25)" : "rgba(16, 185, 129, 0.25)";
      ctx.beginPath();
      ctx.arc(comp.x, comp.y, 14, 0, 2 * Math.PI);
      ctx.fill();
      
      ctx.strokeStyle = isSelected ? "var(--primary)" : "var(--success)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(comp.x, comp.y, 14, 0, 2 * Math.PI);
      ctx.stroke();
    }
    
    // Core dot
    ctx.fillStyle = isSelected ? "var(--primary)" : "var(--success)";
    ctx.beginPath();
    ctx.arc(comp.x, comp.y, 7, 0, 2 * Math.PI);
    ctx.fill();
    
    // Draw dollar amount label above dot
    ctx.fillStyle = isDark ? "#cbd5e1" : "#1e293b";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`$${Math.round(comp.price / 1000)}k`, comp.x, comp.y - 12);
  });
  
  // Draw Subject Property in center
  const subX = 250;
  const subY = 250;
  
  // Pulsing ring effect based on timestamp
  const time = Date.now() / 1000;
  const pulseRadius = 14 + Math.sin(time * 5) * 3;
  ctx.fillStyle = "rgba(168, 85, 247, 0.2)";
  ctx.beginPath();
  ctx.arc(subX, subY, pulseRadius, 0, 2 * Math.PI);
  ctx.fill();
  
  // Subject pin border
  ctx.strokeStyle = "var(--accent)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(subX, subY, 9, 0, 2 * Math.PI);
  ctx.stroke();
  
  // Subject pin core
  ctx.fillStyle = "var(--accent)";
  ctx.beginPath();
  ctx.arc(subX, subY, 5, 0, 2 * Math.PI);
  ctx.fill();
  
  ctx.fillStyle = isDark ? "#ffffff" : "#0f172a";
  ctx.font = "bold 10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SUBJECT", subX, subY - 14);
}

// Setup Chart.js trends graph
function updateTrendsChart() {
  const ctx = document.getElementById("trends-chart").getContext("2d");
  const isDark = document.documentElement.classList.contains("dark");
  
  const gridColor = isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.05)";
  const textColor = isDark ? "#94a3b8" : "#475569";
  
  // Map neighborhood trends
  const labels = AMES_DATA.trends.labels;
  const currentTrendData = AMES_DATA.trends[currentNeighborhood];
  
  // Convert price index numbers to raw average estimates (using sqft multiplier)
  const sqft = parseInt(elements.grLivAreaInput.value);
  const dataPoints = currentTrendData.map(val => Math.round(val * sqft));

  if (chartInstance) {
    chartInstance.data.datasets[0].data = dataPoints;
    chartInstance.options.scales.x.grid.color = gridColor;
    chartInstance.options.scales.x.ticks.color = textColor;
    chartInstance.options.scales.y.grid.color = gridColor;
    chartInstance.options.scales.y.ticks.color = textColor;
    chartInstance.update();
  } else {
    // Check if Chart.js is loaded from CDN
    if (typeof Chart === "undefined") return;
    
    chartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels: labels,
        datasets: [{
          label: "Ames Sales Trend",
          data: dataPoints,
          borderColor: "#818cf8",
          backgroundColor: "rgba(129, 140, 248, 0.08)",
          borderWidth: 3,
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          pointBackgroundColor: "#c084fc"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function(context) {
                return ` Avg: $${context.raw.toLocaleString()}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { color: gridColor },
            ticks: { font: { family: "Outfit" }, color: textColor }
          },
          y: {
            grid: { color: gridColor },
            ticks: {
              font: { family: "Outfit" },
              color: textColor,
              callback: function(value) {
                return `$${Math.round(value/1000)}k`;
              }
            }
          }
        }
      }
    });
  }
  
  // Also update Market temperature gauge
  updateMarketGauge();
}

// Render market dial using HSL-colored arcs
function updateMarketGauge() {
  const nData = AMES_DATA.neighborhoods[currentNeighborhood];
  const score = nData.marketTemp;
  
  const needle = document.getElementById("gauge-needle");
  const gaugeArc = document.getElementById("gauge-fill-arc");
  const gaugeVal = document.getElementById("gauge-val");
  const gaugeDesc = document.getElementById("gauge-desc");
  
  // Rotate needle: score goes 0-100, maps to -90 to +90 degrees rotation
  const angle = (score / 100) * 180 - 90;
  needle.style.transform = `rotate(${angle}deg)`;
  
  // Calculate SVG stroke offset: total arc stroke dasharray is 220
  const offset = 220 - (score / 100) * 220;
  gaugeArc.style.strokeDashoffset = offset;
  
  gaugeVal.textContent = score;
  
  if (score >= 80) {
    gaugeDesc.textContent = "Strong Seller's Market";
    gaugeDesc.style.color = "var(--positive-driver)";
  } else if (score >= 50) {
    gaugeDesc.textContent = "Balanced Market";
    gaugeDesc.style.color = "var(--primary)";
  } else {
    gaugeDesc.textContent = "Buyer's Market";
    gaugeDesc.style.color = "var(--negative-driver)";
  }
}

// Calculators updates
function updateCalculators() {
  const valuation = currentValuation;
  
  // 1. Seller proceeds
  const commissionPct = parseFloat(elements.netCommission.value);
  const closingPct = parseFloat(elements.netClosing.value);
  const payoff = parseFloat(elements.netPayoff.value) || 0;
  
  const commissionCost = Math.round(valuation * (commissionPct / 100));
  const closingCost = Math.round(valuation * (closingPct / 100));
  const proceeds = valuation - commissionCost - closingCost - payoff;
  
  elements.netCommissionPct.textContent = `-$${commissionCost.toLocaleString()}`;
  elements.netClosingPct.textContent = `-$${closingCost.toLocaleString()}`;
  elements.netProceeds.textContent = `$${Math.max(0, proceeds).toLocaleString()}`;
  
  // 2. Buyer Mortgage Affordability
  const downPct = parseFloat(elements.mortgageDownPayment.value);
  const rate = parseFloat(elements.mortgageRate.value) / 100;
  
  const downPaymentAmt = valuation * (downPct / 100);
  const loanAmt = valuation - downPaymentAmt;
  
  // Standard monthly formula
  const monthlyRate = rate / 12;
  const numPayments = 360; // 30 Years
  
  let monthlyPayment = 0;
  if (monthlyRate === 0) {
    monthlyPayment = loanAmt / numPayments;
  } else {
    monthlyPayment = loanAmt * (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) / (Math.pow(1 + monthlyRate, numPayments) - 1);
  }
  
  // Add estimated taxes and insurance (~1.5% of value annually divided by 12)
  const escrows = (valuation * 0.015) / 12;
  const totalMonthly = Math.round(monthlyPayment + escrows);
  
  elements.mortgagePayment.textContent = `$${totalMonthly.toLocaleString()}/mo`;
}

// Loop visual pulses
setInterval(() => {
  drawMap();
}, 200);
