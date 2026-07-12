/**
 * Ames Housing Dataset - Mock Data and Coefficients Calibration
 * This database acts as the baseline statistics, coefficients, and comparable properties
 * derived from the Ames, Iowa housing data.
 */

const AMES_DATA = {
  // Neighborhood definitions, coefficients, and descriptive elements
  neighborhoods: {
    NridgHt: {
      name: "Northridge Heights",
      description: "Prestige modern homes in northwest Ames, near top schools and golf clubs.",
      basePrice: 160000,
      pricePerSqFt: 135,
      qualityMultiplier: 18000,
      avgDaysOnMarket: 24,
      marketTemp: 84, // Seller's Market
      cmaCoordinates: { xMin: 50, xMax: 450, yMin: 50, yMax: 220 },
      comps: [
        { id: "nh-1", address: "4208 Somerset Dr", price: 345000, grLivArea: 2100, totalBsmtSF: 1200, overallQual: 8, bedrooms: 4, bathrooms: 2.5, yearBuilt: 2006, soldMonthsAgo: 2, distance: 0.15, x: 120, y: 80 },
        { id: "nh-2", address: "4312 Cheltenham Dr", price: 412000, grLivArea: 2540, totalBsmtSF: 1500, overallQual: 9, bedrooms: 4, bathrooms: 3.5, yearBuilt: 2009, soldMonthsAgo: 1, distance: 0.32, x: 280, y: 110 },
        { id: "nh-3", address: "4105 Windsor Dr", price: 310000, grLivArea: 1850, totalBsmtSF: 1050, overallQual: 7, bedrooms: 3, bathrooms: 2.0, yearBuilt: 2005, soldMonthsAgo: 4, distance: 0.28, x: 190, y: 160 },
        { id: "nh-4", address: "4019 Somerset Dr", price: 485000, grLivArea: 3120, totalBsmtSF: 1800, overallQual: 10, bedrooms: 5, bathrooms: 4.5, yearBuilt: 2012, soldMonthsAgo: 3, distance: 0.45, x: 340, y: 70 },
        { id: "nh-5", address: "4403 Coventry Ct", price: 375000, grLivArea: 2280, totalBsmtSF: 1300, overallQual: 8, bedrooms: 4, bathrooms: 3.0, yearBuilt: 2007, soldMonthsAgo: 5, distance: 0.50, x: 410, y: 140 },
        { id: "nh-6", address: "4215 Edinburgh Dr", price: 295000, grLivArea: 1720, totalBsmtSF: 950, overallQual: 7, bedrooms: 3, bathrooms: 2.0, yearBuilt: 2004, soldMonthsAgo: 6, distance: 0.22, x: 90, y: 190 }
      ]
    },
    StoneBr: {
      name: "Stone Brook",
      description: "Hillside high-end custom properties with premium layouts and wooded views.",
      basePrice: 175000,
      pricePerSqFt: 140,
      qualityMultiplier: 20000,
      avgDaysOnMarket: 28,
      marketTemp: 79,
      cmaCoordinates: { xMin: 50, xMax: 450, yMin: 50, yMax: 220 },
      comps: [
        { id: "sb-1", address: "2904 Stonebrook Rd", price: 435000, grLivArea: 2600, totalBsmtSF: 1450, overallQual: 9, bedrooms: 4, bathrooms: 3.5, yearBuilt: 2005, soldMonthsAgo: 1, distance: 0.20, x: 150, y: 75 },
        { id: "sb-2", address: "3109 O'Neil Dr", price: 360000, grLivArea: 2150, totalBsmtSF: 1100, overallQual: 8, bedrooms: 3, bathrooms: 2.5, yearBuilt: 2001, soldMonthsAgo: 3, distance: 0.38, x: 260, y: 140 },
        { id: "sb-3", address: "2815 Stonebrook Rd", price: 520000, grLivArea: 3200, totalBsmtSF: 1850, overallQual: 10, bedrooms: 5, bathrooms: 4.5, yearBuilt: 2015, soldMonthsAgo: 2, distance: 0.41, x: 330, y: 90 },
        { id: "sb-4", address: "3004 Valley View Ct", price: 315000, grLivArea: 1900, totalBsmtSF: 1000, overallQual: 7, bedrooms: 3, bathrooms: 2.0, yearBuilt: 1999, soldMonthsAgo: 5, distance: 0.12, x: 100, y: 170 },
        { id: "sb-5", address: "3211 Terrace Dr", price: 470000, grLivArea: 2850, totalBsmtSF: 1600, overallQual: 9, bedrooms: 4, bathrooms: 3.5, yearBuilt: 2008, soldMonthsAgo: 4, distance: 0.55, x: 400, y: 115 }
      ]
    },
    CollgCr: {
      name: "College Creek",
      description: "Popular, modern suburban neighborhood near ISU campus, highly active market.",
      basePrice: 100000,
      pricePerSqFt: 100,
      qualityMultiplier: 11000,
      avgDaysOnMarket: 18,
      marketTemp: 89, // Very hot
      cmaCoordinates: { xMin: 50, xMax: 450, yMin: 230, yMax: 450 },
      comps: [
        { id: "cc-1", address: "2408 Southard Ave", price: 235000, grLivArea: 1620, totalBsmtSF: 950, overallQual: 7, bedrooms: 3, bathrooms: 2.0, yearBuilt: 2003, soldMonthsAgo: 2, distance: 0.11, x: 110, y: 280 },
        { id: "cc-2", address: "2612 Tripp St", price: 278000, grLivArea: 1980, totalBsmtSF: 1150, overallQual: 8, bedrooms: 4, bathrooms: 2.5, yearBuilt: 2006, soldMonthsAgo: 1, distance: 0.25, x: 230, y: 310 },
        { id: "cc-3", address: "2204 Southard Ave", price: 195000, grLivArea: 1350, totalBsmtSF: 800, overallQual: 6, bedrooms: 3, bathrooms: 1.5, yearBuilt: 2001, soldMonthsAgo: 4, distance: 0.35, x: 80, y: 360 },
        { id: "cc-4", address: "2715 Northwood Dr", price: 315000, grLivArea: 2200, totalBsmtSF: 1350, overallQual: 8, bedrooms: 4, bathrooms: 3.0, yearBuilt: 2008, soldMonthsAgo: 3, distance: 0.44, x: 360, y: 260 },
        { id: "cc-5", address: "2503 Southard Ave", price: 215000, grLivArea: 1480, totalBsmtSF: 900, overallQual: 7, bedrooms: 3, bathrooms: 2.0, yearBuilt: 2002, soldMonthsAgo: 5, distance: 0.18, x: 160, y: 330 },
        { id: "cc-6", address: "2811 Tripp St", price: 258000, grLivArea: 1810, totalBsmtSF: 1050, overallQual: 7, bedrooms: 4, bathrooms: 2.5, yearBuilt: 2005, soldMonthsAgo: 6, distance: 0.39, x: 420, y: 390 }
      ]
    },
    Somerst: {
      name: "Somerset",
      description: "New urbanism community featuring walkable streets, parks, and mixed-use designs.",
      basePrice: 115000,
      pricePerSqFt: 110,
      qualityMultiplier: 12000,
      avgDaysOnMarket: 20,
      marketTemp: 86,
      cmaCoordinates: { xMin: 50, xMax: 450, yMin: 230, yMax: 450 },
      comps: [
        { id: "sm-1", address: "1612 Aspen Rd", price: 265000, grLivArea: 1750, totalBsmtSF: 980, overallQual: 8, bedrooms: 3, bathrooms: 2.5, yearBuilt: 2005, soldMonthsAgo: 1, distance: 0.14, x: 140, y: 260 },
        { id: "sm-2", address: "1804 Larch Way", price: 220000, grLivArea: 1420, totalBsmtSF: 850, overallQual: 7, bedrooms: 3, bathrooms: 2.0, yearBuilt: 2003, soldMonthsAgo: 3, distance: 0.28, x: 270, y: 350 },
        { id: "sm-3", address: "1915 Stange Rd", price: 310000, grLivArea: 2120, totalBsmtSF: 1200, overallQual: 8, bedrooms: 4, bathrooms: 3.0, yearBuilt: 2010, soldMonthsAgo: 2, distance: 0.33, x: 380, y: 290 },
        { id: "sm-4", address: "1508 Aspen Rd", price: 185000, grLivArea: 1200, totalBsmtSF: 750, overallQual: 6, bedrooms: 2, bathrooms: 1.5, yearBuilt: 2002, soldMonthsAgo: 5, distance: 0.40, x: 90, y: 320 },
        { id: "sm-5", address: "1722 Westminster Dr", price: 295000, grLivArea: 1950, totalBsmtSF: 1100, overallQual: 8, bedrooms: 4, bathrooms: 2.5, yearBuilt: 2008, soldMonthsAgo: 4, distance: 0.21, x: 210, y: 410 }
      ]
    },
    NWAmes: {
      name: "Northwest Ames",
      description: "Established 70s/80s family neighborhood with large lots and mature trees.",
      basePrice: 90000,
      pricePerSqFt: 82,
      qualityMultiplier: 8000,
      avgDaysOnMarket: 32,
      marketTemp: 68, // Balanced Market
      cmaCoordinates: { xMin: 50, xMax: 450, yMin: 230, yMax: 450 },
      comps: [
        { id: "nw-1", address: "1405 Crescent Dr", price: 182000, grLivArea: 1680, totalBsmtSF: 1080, overallQual: 6, bedrooms: 3, bathrooms: 2.0, yearBuilt: 1976, soldMonthsAgo: 2, distance: 0.25, x: 190, y: 290 },
        { id: "nw-2", address: "1610 Broadmoor Ave", price: 215000, grLivArea: 1950, totalBsmtSF: 1200, overallQual: 7, bedrooms: 4, bathrooms: 2.5, yearBuilt: 1982, soldMonthsAgo: 1, distance: 0.18, x: 120, y: 380 },
        { id: "nw-3", address: "1312 Crescent Dr", price: 165000, grLivArea: 1450, totalBsmtSF: 950, overallQual: 6, bedrooms: 3, bathrooms: 1.5, yearBuilt: 1973, soldMonthsAgo: 4, distance: 0.35, x: 310, y: 330 },
        { id: "nw-4", address: "1714 Country Club Dr", price: 245000, grLivArea: 2200, totalBsmtSF: 1400, overallQual: 8, bedrooms: 4, bathrooms: 2.5, yearBuilt: 1988, soldMonthsAgo: 3, distance: 0.42, x: 410, y: 270 },
        { id: "nw-5", address: "1503 Meadow Ln", price: 172000, grLivArea: 1550, totalBsmtSF: 1020, overallQual: 6, bedrooms: 3, bathrooms: 2.0, yearBuilt: 1978, soldMonthsAgo: 5, distance: 0.29, x: 250, y: 410 }
      ]
    },
    Edwards: {
      name: "Edwards",
      description: "Affordable housing options in southwest Ames, highly popular with first-time buyers.",
      basePrice: 65000,
      pricePerSqFt: 68,
      qualityMultiplier: 6000,
      avgDaysOnMarket: 22,
      marketTemp: 78,
      cmaCoordinates: { xMin: 50, xMax: 450, yMin: 230, yMax: 450 },
      comps: [
        { id: "ed-1", address: "411 N Franklin Ave", price: 125000, grLivArea: 1100, totalBsmtSF: 850, overallQual: 5, bedrooms: 3, bathrooms: 1.0, yearBuilt: 1958, soldMonthsAgo: 2, distance: 0.15, x: 130, y: 300 },
        { id: "ed-2", address: "320 N Maple Ave", price: 148000, grLivArea: 1350, totalBsmtSF: 920, overallQual: 6, bedrooms: 3, bathrooms: 2.0, yearBuilt: 1965, soldMonthsAgo: 1, distance: 0.22, x: 260, y: 340 },
        { id: "ed-3", address: "508 Lincoln Way", price: 112000, grLivArea: 950, totalBsmtSF: 700, overallQual: 5, bedrooms: 2, bathrooms: 1.0, yearBuilt: 1950, soldMonthsAgo: 4, distance: 0.38, x: 80, y: 410 },
        { id: "ed-4", address: "212 N Franklin Ave", price: 155000, grLivArea: 1520, totalBsmtSF: 1050, overallQual: 6, bedrooms: 4, bathrooms: 2.0, yearBuilt: 1971, soldMonthsAgo: 3, distance: 0.31, x: 380, y: 310 },
        { id: "ed-5", address: "432 N Maple Ave", price: 131000, grLivArea: 1220, totalBsmtSF: 880, overallQual: 5, bedrooms: 3, bathrooms: 1.5, yearBuilt: 1961, soldMonthsAgo: 5, distance: 0.27, x: 310, y: 400 }
      ]
    },
    OldTown: {
      name: "Old Town",
      description: "Historic area of Ames, with unique architecture, craftsman bungalows, and close-knit feel.",
      basePrice: 55000,
      pricePerSqFt: 62,
      qualityMultiplier: 5500,
      avgDaysOnMarket: 36,
      marketTemp: 64, // Cooler
      cmaCoordinates: { xMin: 50, xMax: 450, yMin: 230, yMax: 450 },
      comps: [
        { id: "ot-1", address: "815 Douglas Ave", price: 118000, grLivArea: 1250, totalBsmtSF: 720, overallQual: 5, bedrooms: 3, bathrooms: 1.0, yearBuilt: 1920, soldMonthsAgo: 3, distance: 0.20, x: 100, y: 270 },
        { id: "ot-2", address: "912 Grand Ave", price: 145000, grLivArea: 1600, totalBsmtSF: 800, overallQual: 6, bedrooms: 4, bathrooms: 1.5, yearBuilt: 1915, soldMonthsAgo: 2, distance: 0.34, x: 220, y: 360 },
        { id: "ot-3", address: "711 Clark Ave", price: 98000, grLivArea: 950, totalBsmtSF: 600, overallQual: 4, bedrooms: 2, bathrooms: 1.0, yearBuilt: 1910, soldMonthsAgo: 5, distance: 0.12, x: 140, y: 310 },
        { id: "ot-4", address: "1004 Douglas Ave", price: 168000, grLivArea: 1850, totalBsmtSF: 900, overallQual: 7, bedrooms: 4, bathrooms: 2.0, yearBuilt: 1925, soldMonthsAgo: 1, distance: 0.45, x: 370, y: 290 },
        { id: "ot-5", address: "830 Duff Ave", price: 128000, grLivArea: 1380, totalBsmtSF: 750, overallQual: 5, bedrooms: 3, bathrooms: 1.5, yearBuilt: 1922, soldMonthsAgo: 4, distance: 0.28, x: 290, y: 420 }
      ]
    }
  },

  // Base regression model variables (calibrated directly to regression coefficients)
  coefficients: {
    basePrice: 38000,        // Intercept (Ames base value)
    grLivArea: 68.5,         // Price per above ground sq ft
    totalBsmtSF: 32.2,       // Price per basement sq ft
    overallQualBase: 5,      // Base quality score
    overallQualFactor: 16500,// Incremental value per quality level (above/below 5)
    overallCondBase: 5,      // Base condition score
    overallCondFactor: 4200, // Incremental value per condition score
    bedroomsBase: 3,         // Base bedrooms
    bedroomFactor: 6000,     // Adjust value relative to base bedrooms (can be positive/negative)
    bathroomsBase: 2,        // Base bathrooms (full + half*0.5)
    bathroomFactor: 11000,   // Adjust value relative to base bathrooms
    garageCarsBase: 2,       // Base garage
    garageCarsFactor: 8500,  // Adjust value relative to base cars
    fireplacesFactor: 5800,  // Value per fireplace
    kitchenQual: {
      Ex: 22000,             // Excellent kitchen quality premium
      Gd: 9500,              // Good kitchen quality premium
      TA: 0,                 // Typical / Average
      Fa: -12000             // Fair kitchen quality penalty
    },
    depreciationRate: 280,   // Annual price depreciation for older construction
    remodelAppreciation: 120 // Value recovered per year since remodel
  },

  // Historical price trends per square foot for Ames, IA (2021-2026)
  trends: {
    labels: ["2021", "2022", "2023", "2024", "2025", "2026 (Est.)"],
    NridgHt: [112, 121, 125, 128, 131, 135],
    StoneBr: [115, 124, 129, 132, 136, 140],
    CollgCr: [83, 89, 92, 94, 97, 100],
    Somerst: [90, 97, 101, 103, 107, 110],
    NWAmes: [71, 75, 77, 79, 80, 82],
    Edwards: [57, 61, 63, 64, 66, 68],
    OldTown: [51, 55, 57, 58, 60, 62]
  }
};
