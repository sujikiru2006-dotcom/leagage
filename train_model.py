import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
import pickle
import os

def generate_data(n_samples=1000):
    np.random.seed(42)
    
    # Normal data
    flow_rate_normal = np.random.uniform(10, 50, n_samples // 2)
    pressure_normal = np.random.uniform(30, 60, n_samples // 2)
    usage_normal = flow_rate_normal * np.random.uniform(0.8, 1.2, n_samples // 2)
    target_normal = np.zeros(n_samples // 2)
    
    # Leak data (High flow, Low usage, Lower pressure)
    flow_rate_leak = np.random.uniform(60, 100, n_samples // 2)
    pressure_leak = np.random.uniform(10, 25, n_samples // 2)
    usage_leak = np.random.uniform(5, 20, n_samples // 2) # usage doesn't match flow
    target_leak = np.ones(n_samples // 2)
    
    data = pd.DataFrame({
        'flow_rate': np.concatenate([flow_rate_normal, flow_rate_leak]),
        'pressure': np.concatenate([pressure_normal, pressure_leak]),
        'usage': np.concatenate([usage_normal, usage_leak]),
        'is_leak': np.concatenate([target_normal, target_leak])
    })
    
    # Shuffle
    data = data.sample(frac=1).reset_index(drop=True)
    return data

def train():
    print("Generating synthetic data...")
    df = generate_data()
    
    X = df[['flow_rate', 'pressure', 'usage']]
    y = df['is_leak']
    
    print("Training RandomForest model...")
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X, y)
    
    # Save model
    model_path = 'water_leak_model.pkl'
    with open(model_path, 'wb') as f:
        pickle.dump(model, f)
    
    print(f"Model saved to {model_path}")

if __name__ == "__main__":
    train()
