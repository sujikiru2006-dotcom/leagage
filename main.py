from fastapi import FastAPI, HTTPException, Depends, status, WebSocket, WebSocketDisconnect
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
import datetime
import os
import asyncio
import random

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

# --- FastAPI App ---
app = FastAPI(title="AquaGuard WebSocket API")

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
    return {"message": "AquaGuard API is live"}

@app.post("/predict")
def predict_leak(data: SensorInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    input_df = pd.DataFrame([data.dict()])
    prediction = model.predict(input_df) if model else [1]
    status_text = "Leak Detected" if prediction[0] == -1 else "Normal"

    new_log = LeakLog(flow=data.flow_rate, pressure=data.pressure, temp=data.temperature, status=status_text)
    db.add(new_log)
    db.commit()
    return {"status": status_text, "timestamp": datetime.datetime.now().isoformat()}

@app.get("/logs")
def get_logs(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(LeakLog).order_by(LeakLog.timestamp.desc()).limit(100).all()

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

            # Log
            db.add(LeakLog(flow=flow, pressure=pressure, temp=temp, status=status_text))
            db.commit()

            # Broadcast
            await websocket.send_json({
                "flow_rate": flow, "pressure": pressure, "temperature": temp,
                "status": status_text, "timestamp": datetime.datetime.now().strftime("%H:%M:%S")
            })
            await asyncio.sleep(3)
    except WebSocketDisconnect:
        print("WS Disconnected")
    finally:
        db.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
