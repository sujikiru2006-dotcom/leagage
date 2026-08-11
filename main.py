from fastapi import FastAPI, HTTPException, Depends, status, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel
from sqlalchemy import Column, Integer, Float, String, DateTime, create_engine
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.orm import declarative_base
from jose import JWTError, jwt
from passlib.context import CryptContext
import joblib
import pandas as pd
import numpy as np
import datetime
import os
import asyncio
import random
import math
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
UI_DIST_DIR = BASE_DIR / "aqua-guard-ui" / "dist"

# --- Security Configuration ---
SECRET_KEY = "Sujith mavva"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

# --- Database Configuration ---
DATABASE_URL = "sqlite:///./leak_detection.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    hashed_password = Column(String)

class LeakLog(Base):
    __tablename__ = "leak_logs"
    id = Column(Integer, primary_key=True, index=True)
    flow = Column(Float)
    pressure = Column(Float)
    temp = Column(Float)
    status = Column(String)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

Base.metadata.create_all(bind=engine)

# --- Dependency Functions ---
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.datetime.utcnow() + datetime.timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None: raise Exception()
    except:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    
    user = db.query(User).filter(User.username == username).first()
    if user is None: raise Exception()
    return user

# --- ML Model Loading ---
MODEL_PATH = "model.pkl"
model = joblib.load(MODEL_PATH) if os.path.exists(MODEL_PATH) else None

# --- Advanced Analytics Engine ---

# Water cost per liter (in INR)
WATER_COST_PER_LITER = 0.05

# Simulated weather data
def get_simulated_weather():
    """Simulate weather conditions that affect pipe integrity."""
    hour = datetime.datetime.now().hour
    # Temperature varies by time of day
    base_temp = 28 + 8 * math.sin((hour - 6) * math.pi / 12)
    humidity = random.uniform(40, 95)
    conditions = random.choice(["Clear", "Cloudy", "Rain", "Storm"])
    # Storm and rain increase pipe stress
    weather_risk = 0
    if conditions == "Storm":
        weather_risk = 35
    elif conditions == "Rain":
        weather_risk = 15
    elif conditions == "Cloudy":
        weather_risk = 5
    return {
        "ambient_temp": round(base_temp + random.uniform(-2, 2), 1),
        "humidity": round(humidity, 1),
        "condition": conditions,
        "weather_risk_factor": weather_risk
    }

# Pipe network zones
ZONES = [
    {"id": "zone-A", "name": "Main Inlet", "lat": 13.0827, "lng": 80.2707, "type": "inlet"},
    {"id": "zone-B", "name": "Distribution Hub", "lat": 13.0850, "lng": 80.2750, "type": "hub"},
    {"id": "zone-C", "name": "Residential Block", "lat": 13.0870, "lng": 80.2680, "type": "residential"},
    {"id": "zone-D", "name": "Industrial Sector", "lat": 13.0800, "lng": 80.2760, "type": "industrial"},
    {"id": "zone-E", "name": "Storage Tank", "lat": 13.0830, "lng": 80.2640, "type": "storage"},
]

# Sensor devices
DEVICES = [
    {"id": "dev-001", "name": "P-Alpha", "zone": "zone-A", "type": "pressure", "battery": 92, "installed": "2025-01-15", "firmware": "v3.2.1"},
    {"id": "dev-002", "name": "J-Beta", "zone": "zone-B", "type": "junction", "battery": 45, "installed": "2024-06-20", "firmware": "v3.1.0"},
    {"id": "dev-003", "name": "Outlet-4", "zone": "zone-C", "type": "flow", "battery": 88, "installed": "2025-03-10", "firmware": "v3.2.1"},
    {"id": "dev-004", "name": "Pump-Main", "zone": "zone-A", "type": "pump", "battery": 100, "installed": "2024-12-01", "firmware": "v4.0.0"},
    {"id": "dev-005", "name": "Valve-7", "zone": "zone-D", "type": "valve", "battery": 71, "installed": "2025-02-28", "firmware": "v3.2.1"},
    {"id": "dev-006", "name": "Intake-Primary", "zone": "zone-E", "type": "intake", "battery": 96, "installed": "2025-04-01", "firmware": "v3.2.1"},
    {"id": "dev-007", "name": "FlowMeter-9", "zone": "zone-C", "type": "flow", "battery": 63, "installed": "2024-09-15", "firmware": "v3.0.2"},
    {"id": "dev-008", "name": "PressureReg-2", "zone": "zone-D", "type": "pressure", "battery": 34, "installed": "2024-03-12", "firmware": "v2.8.0"},
    {"id": "dev-009", "name": "TempSensor-C", "zone": "zone-B", "type": "temperature", "battery": 82, "installed": "2025-01-22", "firmware": "v3.2.1"},
]

def categorize_anomaly(flow, pressure, temp):
    """Advanced multi-class anomaly categorization."""
    if flow > 80 and pressure < 20:
        return "Critical Burst"
    elif flow > 60 and pressure < 30:
        return "Major Leak"
    elif flow > 50 and pressure < 40:
        return "Micro-Leak"
    elif temp > 35:
        return "Thermal Anomaly"
    elif pressure < 25:
        return "Pressure Drop"
    return "Normal"

def calculate_risk_score(flow, pressure, temp, weather_risk=0):
    """Calculate a composite risk score 0-100."""
    if model:
        input_df = pd.DataFrame([{"flow_rate": flow, "pressure": pressure, "temperature": temp}])
        score = model.decision_function(input_df)[0]
        # Convert isolation forest score (-0.5 to 0.5) to 0-100
        ml_risk = round(min(100, max(0, (0.5 - score) * 100)), 2)
    else:
        ml_risk = 50
    
    # Combine ML risk with rule-based factors
    flow_risk = max(0, (flow - 40) * 1.5)
    pressure_risk = max(0, (50 - pressure) * 1.5)
    temp_risk = max(0, (temp - 22) * 2)
    
    composite = (ml_risk * 0.4) + (flow_risk * 0.2) + (pressure_risk * 0.2) + (temp_risk * 0.1) + (weather_risk * 0.1)
    return round(min(100, max(0, composite)), 1)

def estimate_water_loss(flow_rate, duration_seconds=3):
    """Estimate water lost in liters."""
    # flow_rate is in L/min, convert to liters for the given duration
    return round((flow_rate / 60) * duration_seconds, 3)

def estimate_financial_impact(total_liters_lost):
    """Estimate financial damage in INR."""
    return round(total_liters_lost * WATER_COST_PER_LITER, 2)

def predict_maintenance(device):
    """Predict days until maintenance needed based on battery and age."""
    battery = device["battery"]
    installed = datetime.datetime.strptime(device["installed"], "%Y-%m-%d")
    age_days = (datetime.datetime.now() - installed).days
    
    # Battery drain rate estimate (% per day)
    drain_rate = max(0.1, battery / max(age_days, 1))
    days_remaining = round(battery / drain_rate) if drain_rate > 0 else 999
    
    health = "Healthy"
    if battery < 30:
        health = "Critical"
    elif battery < 50:
        health = "Warning"
    elif battery < 70:
        health = "Fair"
    
    return {
        **device,
        "health": health,
        "days_until_maintenance": min(days_remaining, 365),
        "age_days": age_days,
        "drain_rate": round(drain_rate, 2)
    }

def generate_forecast(current_flow, current_pressure, current_temp, steps=6):
    """Generate a simple trend forecast for the next N intervals."""
    forecast = []
    f, p, t = current_flow, current_pressure, current_temp
    for i in range(1, steps + 1):
        # Add slight random drift with mean reversion
        f = f + random.uniform(-3, 3) + (30 - f) * 0.05
        p = p + random.uniform(-2, 2) + (50 - p) * 0.05
        t = t + random.uniform(-1, 1) + (20 - t) * 0.05
        forecast.append({
            "step": i,
            "time": f"+{i * 3}s",
            "flow": round(max(0, f), 1),
            "pressure": round(max(0, p), 1),
            "temp": round(max(0, t), 1)
        })
    return forecast

# --- FastAPI App ---
app = FastAPI(title="AquaGuard Ultra-Advanced API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    db = SessionLocal()
    if not db.query(User).filter(User.username == "admin").first():
        db.add(User(username="admin", hashed_password=get_password_hash("password123")))
        db.commit()
    db.close()

# --- Endpoints ---

@app.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {"access_token": create_access_token(data={"sub": user.username}), "token_type": "bearer"}

class SensorInput(BaseModel):
    flow_rate: float
    pressure: float
    temperature: float

@app.get("/")
def home():
    index_file = UI_DIST_DIR / "index.html"
    if index_file.exists():
        return FileResponse(index_file)
    return {"message": "AquaGuard Ultra-Advanced API is live", "version": "2.0"}

@app.post("/predict")
def predict_leak(data: SensorInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    input_df = pd.DataFrame([data.dict()])
    prediction = model.predict(input_df) if model else [1]
    status_text = "Leak Detected" if prediction[0] == -1 else "Normal"
    
    weather = get_simulated_weather()
    risk = calculate_risk_score(data.flow_rate, data.pressure, data.temperature, weather["weather_risk_factor"])
    category = categorize_anomaly(data.flow_rate, data.pressure, data.temperature)
    loss = estimate_water_loss(data.flow_rate)

    new_log = LeakLog(flow=data.flow_rate, pressure=data.pressure, temp=data.temperature, status=status_text)
    db.add(new_log)
    db.commit()
    return {
        "status": status_text,
        "risk_score": risk,
        "category": category,
        "water_loss_liters": loss,
        "financial_impact": estimate_financial_impact(loss),
        "weather": weather,
        "timestamp": datetime.datetime.now().isoformat()
    }

@app.get("/logs")
def get_logs(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(LeakLog).order_by(LeakLog.timestamp.desc()).limit(100).all()

@app.get("/devices")
def get_devices():
    """Get all devices with predictive maintenance data."""
    return [predict_maintenance(d) for d in DEVICES]

@app.get("/zones")
def get_zones():
    """Get pipe network zone data."""
    enriched = []
    for z in ZONES:
        zone_devices = [d for d in DEVICES if d["zone"] == z["id"]]
        avg_battery = sum(d["battery"] for d in zone_devices) / len(zone_devices) if zone_devices else 0
        enriched.append({
            **z,
            "device_count": len(zone_devices),
            "avg_battery": round(avg_battery, 1),
            "zone_status": "Critical" if avg_battery < 40 else "Warning" if avg_battery < 60 else "Healthy"
        })
    return enriched

@app.get("/system-health")
def system_health():
    """Comprehensive system health overview."""
    device_data = [predict_maintenance(d) for d in DEVICES]
    critical = sum(1 for d in device_data if d["health"] == "Critical")
    warning = sum(1 for d in device_data if d["health"] == "Warning")
    healthy = sum(1 for d in device_data if d["health"] in ["Healthy", "Fair"])
    
    avg_battery = sum(d["battery"] for d in DEVICES) / len(DEVICES)
    weather = get_simulated_weather()
    
    return {
        "total_devices": len(DEVICES),
        "critical": critical,
        "warning": warning,
        "healthy": healthy,
        "avg_battery": round(avg_battery, 1),
        "system_uptime_hours": round(random.uniform(720, 2160), 1),
        "total_predictions_today": random.randint(200, 500),
        "accuracy_rate": round(random.uniform(97.5, 99.9), 1),
        "weather": weather
    }

# --- WebSocket Real-Time Simulation ---

@app.websocket("/ws/simulation")
async def websocket_simulation(websocket: WebSocket, token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        if not username: raise Exception()
    except:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    await websocket.accept()
    db = SessionLocal()
    total_loss = 0.0
    leak_start_time = None
    
    try:
        while True:
            # Generate Random Data
            is_anom = random.random() > 0.9
            flow = round(70 + random.random() * 30, 1) if is_anom else round(25 + random.random() * 10, 1)
            pressure = round(10 + random.random() * 10, 1) if is_anom else round(45 + random.random() * 10, 1)
            temp = round(25 + random.random() * 10, 1) if is_anom else round(18 + random.random() * 4, 1)

            # Predict
            input_df = pd.DataFrame([{"flow_rate": flow, "pressure": pressure, "temperature": temp}])
            prediction = model.predict(input_df) if model else [1]
            status_text = "Leak Detected" if prediction[0] == -1 else "Normal"
            
            # Advanced analytics
            weather = get_simulated_weather()
            risk = calculate_risk_score(flow, pressure, temp, weather["weather_risk_factor"])
            category = categorize_anomaly(flow, pressure, temp)
            interval_loss = estimate_water_loss(flow, 3) if status_text == "Leak Detected" else 0
            total_loss += interval_loss
            
            # Track leak duration
            if status_text == "Leak Detected" and leak_start_time is None:
                leak_start_time = datetime.datetime.now()
            elif status_text == "Normal":
                leak_start_time = None
            
            leak_duration = 0
            if leak_start_time:
                leak_duration = (datetime.datetime.now() - leak_start_time).seconds
            
            # Forecast
            forecast = generate_forecast(flow, pressure, temp)
            
            # Pick a random active zone for the event
            active_zone = random.choice(ZONES)

            # Log
            db.add(LeakLog(flow=flow, pressure=pressure, temp=temp, status=status_text))
            db.commit()

            # Broadcast ultra-advanced telemetry
            await websocket.send_json({
                "flow_rate": flow,
                "pressure": pressure,
                "temperature": temp,
                "status": status_text,
                "risk_score": risk,
                "category": category,
                "water_loss_interval": interval_loss,
                "water_loss_total": round(total_loss, 2),
                "financial_impact": estimate_financial_impact(total_loss),
                "leak_duration_seconds": leak_duration,
                "weather": weather,
                "forecast": forecast,
                "active_zone": active_zone,
                "timestamp": datetime.datetime.now().strftime("%H:%M:%S")
            })
            await asyncio.sleep(3)
    except WebSocketDisconnect:
        print("WS Disconnected")
    finally:
        db.close()

@app.get("/{full_path:path}", include_in_schema=False)
def serve_react_app(full_path: str):
    requested_file = (UI_DIST_DIR / full_path).resolve()
    dist_root = UI_DIST_DIR.resolve()

    if UI_DIST_DIR.exists() and requested_file.is_file() and dist_root in requested_file.parents:
        return FileResponse(requested_file)

    index_file = UI_DIST_DIR / "index.html"
    if index_file.exists():
        return FileResponse(index_file)

    raise HTTPException(status_code=404, detail="Frontend build not found. Run: npm --prefix aqua-guard-ui run build")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
