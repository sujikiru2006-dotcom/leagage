from fastapi import FastAPI, HTTPException, Depends, status, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel
from sqlalchemy import Column, Integer, Float, String, DateTime, create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from jose import JWTError, jwt
from passlib.context import CryptContext
import joblib
import pandas as pd
import datetime
import os
import asyncio
import random

# --- Security ---
SECRET_KEY = "aqua-guard-industrial-secret"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 480

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

# --- Database ---
DATABASE_URL = "sqlite:///./leak_detection.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True)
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

# --- Dependencies ---
def get_db():
    db = SessionLocal()
    try: yield db
    finally: db.close()

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        return db.query(User).filter(User.username == username).first()
    except:
        raise HTTPException(status_code=401, detail="Invalid Session")

# --- Model Loading ---
model = joblib.load('model.pkl') if os.path.exists('model.pkl') else None

# --- FastAPI App ---
app = FastAPI(title="AquaGuard Industrial IoT API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

@app.on_event("startup")
def startup():
    db = SessionLocal()
    if not db.query(User).filter(User.username == "admin").first():
        db.add(User(username="admin", hashed_password=pwd_context.hash("password123")))
        db.commit()
    db.close()

@app.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not pwd_context.verify(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid Credentials")
    token = jwt.encode({"sub": user.username, "exp": datetime.datetime.utcnow() + datetime.timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)}, SECRET_KEY, algorithm=ALGORITHM)
    return {"access_token": token, "token_type": "bearer"}

class SensorInput(BaseModel):
    flow_rate: float
    pressure: float
    temperature: float

@app.post("/predict")
def predict_leak(data: SensorInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    input_df = pd.DataFrame([data.dict()])
    prediction = model.predict(input_df) if model else [1]
    status_text = "Leak Detected" if prediction[0] == -1 else "Normal"
    
    if status_text == "Leak Detected":
        print(f"🚨 [ALERT] Anomaly detected at {datetime.datetime.now()}. INITIALIZING AUTO-SHUTOFF SIMULATION...")

    new_log = LeakLog(flow=data.flow_rate, pressure=data.pressure, temp=data.temperature, status=status_text)
    db.add(new_log)
    db.commit()
    return {"status": status_text, "timestamp": datetime.datetime.now().isoformat()}

@app.get("/logs")
def get_logs(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(LeakLog).order_by(LeakLog.timestamp.desc()).limit(100).all()

@app.websocket("/ws/simulation")
async def websocket_simulation(websocket: WebSocket, token: str):
    await websocket.accept()
    db = SessionLocal()
    try:
        while True:
            is_anom = random.random() > 0.95
            flow = round(80 + random.random() * 20, 1) if is_anom else round(25 + random.random() * 5, 1)
            pressure = round(5 + random.random() * 10, 1) if is_anom else round(48 + random.random() * 4, 1)
            temp = round(35 + random.random() * 10, 1) if is_anom else round(20 + random.random() * 2, 1)
            
            input_df = pd.DataFrame([{"flow_rate": flow, "pressure": pressure, "temperature": temp}])
            status_text = "Leak Detected" if (model.predict(input_df)[0] == -1 if model else False) else "Normal"
            
            log = LeakLog(flow=flow, pressure=pressure, temp=temp, status=status_text)
            db.add(log)
            db.commit()
            
            await websocket.send_json({
                "flow": flow, "pressure": pressure, "temp": temp, 
                "status": status_text, "timestamp": datetime.datetime.now().strftime("%H:%M:%S")
            })
            await asyncio.sleep(3)
    except: pass
    finally: db.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
