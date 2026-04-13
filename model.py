import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
import joblib
import os

"""
AquaGuard ML Model: Isolation Forest for Water Leakage Detection
--------------------------------------------------------------
Features:
1. flow_rate: Rate of water flow (L/min)
2. pressure: Water pressure (Bar)
3. temperature: Water temperature (Celsius)

The Isolation Forest algorithm is excellent for anomaly detection as it
isolates observations by randomly selecting a feature and then randomly
selecting a split value between the maximum and minimum values of the selected feature.
"""

def generate_synthetic_data(n_samples=1000):
    """
    Generate synthetic dataset for water sensor data.
    """
    np.random.seed(42)
    
    # 1. Generate Normal Data (approx 95% of data)
    n_normal = int(n_samples * 0.95)
    flow_normal = np.random.normal(30, 5, n_normal)        # Stable flow around 30 L/min
    pressure_normal = np.random.normal(50, 2, n_normal)    # Stable pressure around 50 Bar
    temp_normal = np.random.normal(20, 1, n_normal)        # Stable temp around 20 C
    
    # 2. Generate Anomalies (Leakage patterns - approx 5% of data)
    n_anom = n_samples - n_normal
    flow_anom = np.random.uniform(70, 100, n_anom)         # Unusually high flow
    pressure_anom = np.random.uniform(10, 20, n_anom)      # Sudden pressure drop
    temp_anom = np.random.uniform(25, 35, n_anom)          # Temperature fluctuations linked to exposure/leaks
    
    # Combine data
    flow = np.concatenate([flow_normal, flow_anom])
    pressure = np.concatenate([pressure_normal, pressure_anom])
    temp = np.concatenate([temp_normal, temp_anom])
    
    data = pd.DataFrame({
        'flow_rate': flow,
        'pressure': pressure,
        'temperature': temp
    })
    
    # Shuffle the dataset
    data = data.sample(frac=1).reset_index(drop=True)
    return data

def train_model():
    """
    Train Isolation Forest and save the model.
    """
    print("Step 1: Generating synthetic data...")
    df = generate_synthetic_data(1000)
    
    # Isolation Forest initialization
    # contamination=0.05 means we expect 5% of data to be anomalies
    model = IsolationForest(n_estimators=100, contamination=0.05, random_state=42)
    
    print("Step 2: Training Isolation Forest algorithm...")
    model.fit(df)
    
    # Save model
    model_filename = 'model.pkl'
    joblib.dump(model, model_filename)
    print(f"Step 3: Model successfully saved as {model_filename}")
    
    # Test prediction
    test_data = [[85.5, 12.0, 28.5]] # High flow, low pressure, high temp (Likely leak)
    prediction = model.predict(test_data)
    # Isolation Forest returns -1 for anomalies, 1 for normal
    status = "Leakage Detected (Anomaly)" if prediction[0] == -1 else "Normal Operations"
    print(f"\nTest Prediction for {test_data}:")
    print(f"Result: {status}")

if __name__ == "__main__":
    print("=== Water Leakage Detection System (ML Trainer) ===")
    train_model()
    print("\nRun Instructions:")
    print("1. Ensure 'scikit-learn', 'pandas', 'numpy', and 'joblib' are installed.")
    print("2. Execute: python model.py")
    print("3. The 'model.pkl' will be generated in the current directory.")
