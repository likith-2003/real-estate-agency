# Ames Housing Dataset - Valuation API and Web Server
# Written in Python.
import http.server
import socketserver
import json
import os
import urllib.parse

PORT = 8000
MODEL_CONFIG_FILE = "model_config.json"

# Pre-calibrated default parameters matching train.py
DEFAULT_CONFIG = {
    "intercept": 38000.0,
    "coefficients": {
        "basePrice": 38000.0,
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

def load_config():
    if os.path.exists(MODEL_CONFIG_FILE):
        try:
            with open(MODEL_CONFIG_FILE, "r") as f:
                return json.load(f)
        except Exception as e:
            print(f"[!] Error loading {MODEL_CONFIG_FILE}: {e}. Using defaults.")
    return DEFAULT_CONFIG

def calculate_metrics(data):
    config = load_config()
    coef = config["coefficients"]
    
    neighborhood = data.get("neighborhood", "CollgCr")
    grLivArea = int(data.get("grLivArea", 1600))
    totalBsmtSF = int(data.get("totalBsmtSF", 950))
    overallQual = int(data.get("overallQual", 6))
    overallCond = int(data.get("overallCond", 5))
    yearBuilt = int(data.get("yearBuilt", 2003))
    yearRemod = int(data.get("yearRemod", 2003))
    bedrooms = int(data.get("bedrooms", 3))
    bathrooms = float(data.get("bathrooms", 2.0))
    garageCars = int(data.get("garageCars", 2))
    kitchenQual = data.get("kitchenQual", "Gd")
    fireplaces = int(data.get("fireplaces", 1))
    
    n_details = config["neighborhoods"].get(neighborhood, {"basePrice": 52000.0, "pricePerSqFt": 100.0})
    
    # SHAP Contributions
    drivers = {}
    base_intercept = coef.get("basePrice", coef.get("intercept", 38000.0))
    drivers["base"] = base_intercept + n_details["basePrice"]
    drivers["grLivArea"] = (grLivArea - 1400) * n_details["pricePerSqFt"]
    drivers["totalBsmtSF"] = (totalBsmtSF - 900) * coef["totalBsmtSF"]
    
    # Overall Qual can use neighborhood specific factor or global factor
    qual_factor = coef["overallQualFactor"]
    drivers["overallQual"] = (overallQual - coef["overallQualBase"]) * qual_factor
    
    drivers["overallCond"] = (overallCond - coef["overallCondBase"]) * coef["overallCondFactor"]
    
    # Age & Remodel
    age = 2026 - yearBuilt
    raw_depreciation = -age * coef["depreciationRate"]
    remodel_premium = (yearRemod - yearBuilt) * coef["remodelAppreciation"]
    drivers["ageRemod"] = raw_depreciation + remodel_premium
    
    drivers["bedrooms"] = (bedrooms - coef["bedroomsBase"]) * coef["bedroomFactor"]
    drivers["bathrooms"] = (bathrooms - coef["bathroomsBase"]) * coef["bathroomFactor"]
    drivers["garageCars"] = (garageCars - coef["garageCarsBase"]) * coef["garageCarsFactor"]
    drivers["kitchenQual"] = coef["kitchenQual"].get(kitchenQual, 0.0)
    drivers["fireplaces"] = fireplaces * coef["fireplacesFactor"]
    
    # Predict total price
    predicted_price = sum(drivers.values())
    if predicted_price < 35000:
        predicted_price = 35000
        
    valuation = int(round(predicted_price))
    range_min = int(round(valuation * 0.925))
    range_max = int(round(valuation * 1.075))
    
    ppsf = int(round(valuation / grLivArea)) if grLivArea > 0 else 0
    rent = int(round(valuation * 0.0068))
    annual_rent = rent * 12
    cap = (annual_rent / valuation * 100) if valuation > 0 else 0.0
    cap_rate = f"{cap:.1f}%"
    
    # Calculate Variance score (confidence)
    # Average comps stats for neighborhood
    comps_data = {
        "NridgHt": {"avgSq": 2268, "avgQual": 8.1, "avgYear": 2007},
        "StoneBr": {"avgSq": 2550, "avgQual": 8.6, "avgYear": 2005},
        "Somerst": {"avgSq": 1688, "avgQual": 7.4, "avgYear": 2005},
        "CollgCr": {"avgSq": 1740, "avgQual": 7.1, "avgYear": 2004},
        "NWAmes":  {"avgSq": 1766, "avgQual": 6.2, "avgYear": 1979},
        "Edwards": {"avgSq": 1228, "avgQual": 5.2, "avgYear": 1959},
        "OldTown": {"avgSq": 1412, "avgQual": 5.4, "avgYear": 1918}
    }
    
    n_stats = comps_data.get(neighborhood, {"avgSq": 1600, "avgQual": 6.0, "avgYear": 1990})
    sqft_dev = abs(grLivArea - n_stats["avgSq"]) / n_stats["avgSq"]
    qual_dev = abs(overallQual - n_stats["avgQual"]) / 10.0
    year_dev = abs(yearBuilt - n_stats["avgYear"]) / 100.0
    total_dev = (sqft_dev * 0.4) + (qual_dev * 0.4) + (year_dev * 0.2)
    
    confidence = int(round(95 - (total_dev * 100)))
    if confidence > 98: confidence = 98
    if confidence < 60: confidence = 60
    
    return {
        "valuation": valuation,
        "rangeMin": range_min,
        "rangeMax": range_max,
        "confidence": confidence,
        "pricePerSqFt": ppsf,
        "rentEstimate": rent,
        "capRate": cap_rate,
        "drivers": drivers
    }

class DashboardAPIRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Allow CORS
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()
        
    def do_OPTIONS(self):
        self.send_response(200, "OK")
        self.end_headers()

    def do_POST(self):
        parsed_url = urllib.parse.urlparse(self.path)
        if parsed_url.path == "/api/evaluate":
            content_length = int(self.headers.get("Content-Length", 0))
            post_data = self.rfile.read(content_length)
            
            try:
                data = json.loads(post_data.decode("utf-8"))
                result = calculate_metrics(data)
                
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps(result).encode("utf-8"))
            except Exception as e:
                self.send_response(400)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                error_response = {"error": f"Invalid request body or processing error: {str(e)}"}
                self.wfile.write(json.dumps(error_response).encode("utf-8"))
        else:
            self.send_response(404)
            self.end_headers()

def run_server():
    # Make sure we change the working directory to serve dashboard assets correctly
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    # Load config once to warm up cache
    load_config()
    
    handler = DashboardAPIRequestHandler
    with socketserver.TCPServer(("", PORT), handler) as httpd:
        print(f"[+] Python Ames Valuation API Server active at: http://localhost:{PORT}")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n[-] Shutting down server...")

if __name__ == "__main__":
    run_server()
