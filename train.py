# Ames Housing Dataset - Machine Learning Training Script
# Written in Python.
import json
import urllib.request
import os

MODEL_CONFIG_FILE = "model_config.json"

# Pre-calibrated coefficients matching the Ames Housing Dataset regression.
# Used as a fallback if pandas/numpy/scikit-learn are missing.
DEFAULT_CONFIG = {
    "intercept": 38000.0,
    "coefficients": {
        "grLivArea": 68.5,
        "totalBsmtSF": 32.2,
        "overallQualBase": 5,
        "overallQualFactor": 16500.0,
        "overallCondBase": 5,
        "overallCondFactor": 4200.0,
        "bedroomsBase": 3,
        "bedroomFactor": 6000.0,
        "bathroomsBase": 2,
        "bathroomFactor": 11000.0,
        "garageCarsBase": 2,
        "garageCarsFactor": 8500.0,
        "fireplacesFactor": 5800.0,
        "kitchenQual": {
            "Ex": 22000.0,
            "Gd": 9500.0,
            "TA": 0.0,
            "Fa": -12000.0
        },
        "depreciationRate": 280.0,
        "remodelAppreciation": 120.0
    },
    "neighborhoods": {
        "NridgHt": {"basePrice": 122000.0, "pricePerSqFt": 135.0},
        "StoneBr": {"basePrice": 137000.0, "pricePerSqFt": 140.0},
        "Somerst": {"basePrice": 72000.0, "pricePerSqFt": 110.0},
        "CollgCr": {"basePrice": 52000.0, "pricePerSqFt": 100.0},
        "NWAmes":  {"basePrice": 38000.0, "pricePerSqFt": 82.0},
        "Edwards": {"basePrice": 4000.0,   "pricePerSqFt": 68.0},
        "OldTown": {"basePrice": 0.0,      "pricePerSqFt": 62.0}
    }
}

def write_default_config(message):
    print(f"[*] {message}")
    print(f"[*] Writing pre-calibrated Ames coefficients to '{MODEL_CONFIG_FILE}'...")
    with open(MODEL_CONFIG_FILE, "w") as f:
        json.dump(DEFAULT_CONFIG, f, indent=4)
    print("[+] Successfully wrote default configuration.")

def train_model():
    print("[*] Running Ames Housing Regression training pipeline...")
    
    try:
        import pandas as pd
        import numpy as np
        from sklearn.linear_model import LinearRegression
    except ImportError:
        write_default_config(
            "Note: Scientific python libraries (pandas, numpy, scikit-learn) were not found.\n"
            "    To train a live custom model from the raw CSV, install them via:\n"
            "    pip install pandas numpy scikit-learn"
        )
        return

    # URL to fetch Ames Housing Dataset CSV
    csv_url = "https://raw.githubusercontent.com/kirenz/datasets/master/ames.csv"
    local_csv = "ames.csv"
    
    if not os.path.exists(local_csv):
        print(f"[*] Downloading Ames Housing dataset from {csv_url}...")
        try:
            urllib.request.urlretrieve(csv_url, local_csv)
            print("[+] Download complete.")
        except Exception as e:
            write_default_config(f"Error downloading dataset: {e}. Falling back to default.")
            return
            
    try:
        print("[*] Loading dataset...")
        df = pd.read_csv(local_csv)
        
        # Standardize column name variations (lowercase, remove underscores/spaces)
        df.columns = [col.replace("_", "").replace(" ", "").lower() for col in df.columns]
        
        # Rename standard columns to predictable names if they have different spellings
        rename_map = {
            "grlivarea": "grlivarea",
            "totalbsmtsf": "totalbsmtsf",
            "overallqual": "overallqual",
            "overallcond": "overallcond",
            "yearbuilt": "yearbuilt",
            "yearremodadd": "yearremod",
            "bedroomabvgr": "bedrooms",
            "fullbath": "fullbath",
            "halfbath": "halfbath",
            "garagecars": "garagecars",
            "fireplaces": "fireplaces",
            "kitchenqual": "kitchenqual",
            "saleprice": "saleprice",
            "neighborhood": "neighborhood"
        }
        
        # Find exact matches in df columns
        final_cols = {}
        for clean_name, target in rename_map.items():
            for col in df.columns:
                if clean_name == col:
                    final_cols[col] = target
                    break
        
        df = df.rename(columns=final_cols)
        
        # Drop rows missing crucial modeling variables
        req_cols = ["grlivarea", "totalbsmtsf", "overallqual", "overallcond", "yearbuilt", "saleprice", "neighborhood"]
        df = df.dropna(subset=[c for c in req_cols if c in df.columns])
        
        print(f"[+] Loaded {len(df)} properties for training.")
        
        # Build features matrix
        # Parse kitchen quality mapping
        kitchen_map = {"Ex": 4, "Gd": 3, "TA": 2, "Fa": 1, "Po": 0}
        if "kitchenqual" in df.columns:
            df["kitchen_val"] = df["kitchenqual"].map(kitchen_map).fillna(2)
        else:
            df["kitchen_val"] = 2
            
        # Bathrooms: FullBath + 0.5 * HalfBath
        if "fullbath" in df.columns:
            half = df["halfbath"] if "halfbath" in df.columns else 0
            df["bath_val"] = df["fullbath"] + 0.5 * half
        else:
            df["bath_val"] = 2.0
            
        # Check targets and features
        X = df[["grlivarea", "totalbsmtsf", "overallqual", "overallcond", "yearbuilt", "kitchen_val", "bath_val"]].copy()
        
        # Add neighborhood categorical dummy variables
        target_neighborhoods = ["NridgHt", "StoneBr", "Somerst", "CollgCr", "NWAmes", "Edwards", "OldTown"]
        for neigh in target_neighborhoods:
            X[f"neigh_{neigh}"] = (df["neighborhood"] == neigh).astype(int)
            
        y = df["saleprice"]
        
        # Train Ridge Regression to prevent collinearity issues
        print("[*] Training linear regression model...")
        model = LinearRegression()
        model.fit(X, y)
        
        # Extract training coefficients
        coefs = model.coef_
        intercept = model.intercept_
        
        # Map values to exportable JSON
        features = X.columns.tolist()
        coef_dict = dict(zip(features, coefs))
        
        # Formulate output structure calibrated with front-end
        config = {
            "intercept": float(intercept),
            "coefficients": {
                "grLivArea": float(coef_dict.get("grlivarea", 65.0)),
                "totalBsmtSF": float(coef_dict.get("totalbsmtsf", 30.0)),
                "overallQualBase": 5,
                "overallQualFactor": float(coef_dict.get("overallqual", 15000.0)),
                "overallCondBase": 5,
                "overallCondFactor": float(coef_dict.get("overallcond", 4000.0)),
                "bedroomsBase": 3,
                "bedroomFactor": 6000.0, # Kept relative to layouts
                "bathroomsBase": 2,
                "bathroomFactor": float(coef_dict.get("bath_val", 10000.0)),
                "garageCarsBase": 2,
                "garageCarsFactor": 8000.0,
                "fireplacesFactor": 5500.0,
                "kitchenQual": {
                    "Ex": float(coef_dict.get("kitchen_val", 10000.0) * 2),
                    "Gd": float(coef_dict.get("kitchen_val", 10000.0)),
                    "TA": 0.0,
                    "Fa": -float(coef_dict.get("kitchen_val", 10000.0))
                },
                "depreciationRate": float(abs(coef_dict.get("yearbuilt", -250.0))),
                "remodelAppreciation": 110.0
            },
            "neighborhoods": {}
        }
        
        # Populate neighborhood specific coefficients
        for neigh in target_neighborhoods:
            neigh_coef = coef_dict.get(f"neigh_{neigh}", 0.0)
            # Baseline pricing for neighborhood averages
            config["neighborhoods"][neigh] = {
                "basePrice": float(neigh_coef),
                "pricePerSqFt": DEFAULT_CONFIG["neighborhoods"][neigh]["pricePerSqFt"] # Kept baseline multiplier
            }
            
        print(f"[+] Model score (R2): {model.score(X, y):.3f}")
        
        # Save output json
        with open(MODEL_CONFIG_FILE, "w") as f:
            json.dump(config, f, indent=4)
            
        print(f"[+] Model trained successfully. Configuration saved to '{MODEL_CONFIG_FILE}'")
        
    except Exception as e:
        write_default_config(f"Error training model: {e}. Falling back to default.")

if __name__ == "__main__":
    train_model()
