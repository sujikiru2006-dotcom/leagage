import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
import joblib
import os

def train_model():
    print("Generating synthetic dataset...")
    np.random.seed(42)
    
    # Normal data
    n_normal = 2000
    flow_normal = np.random.normal(30, 4, n_normal)
    pressure_normal = np.random.normal(50, 2, n_normal)
    temp_normal = np.random.normal(20, 1, n_normal)
    
    # Anomalies
    n_anom = 100
    flow_anom = np.random.uniform(75, 120, n_anom)
    pressure_anom = np.random.uniform(5, 15, n_anom)
    temp_anom = np.random.uniform(30, 45, n_anom)
    
    df = pd.DataFrame({
        'flow_rate': np.concatenate([flow_normal, flow_anom]),
        'pressure': np.concatenate([pressure_normal, pressure_anom]),
        'temperature': np.concatenate([temp_normal, temp_anom])
    })
    
    print("Training Isolation Forest model...")
    model = IsolationForest(contamination=0.05, random_state=42)
    model.fit(df)
    
    joblib.dump(model, 'model.pkl')
    print("Model saved as model.pkl")

if __name__ == "__main__":
    train_model()
