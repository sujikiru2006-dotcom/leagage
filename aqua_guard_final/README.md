# AquaGuard: Industrial IoT Water Leakage Prediction System

A professional-grade, full-stack application for real-time water leakage detection using Machine Learning (Isolation Forest) and IoT telemetry.

## 🚀 Key Features
- **AI Engine**: Isolation Forest anomaly detection for flow, pressure, and temperature.
- **Real-time Telemetry**: High-speed data streaming via WebSockets.
- **Industrial Dashboard**: Modern Dark UI with Chart.js live analytics.
- **Security**: JWT-based authentication for all endpoints.
- **Persistence**: SQLite database logging every sensor pulse.
- **Alert System**: Synchronized audio alerts, browser notifications, and UI pulsing.
- **Export Control**: Instant CSV downloads for historical analysis.

## 📂 Project Structure
```text
/aqua_guard_final
├── backend/
│   ├── main.py        # FastAPI Server (Auth, DB, WebSockets)
│   ├── model.py       # ML Training Script
│   ├── model.pkl      # Trained Model (Isolation Forest)
│   └── ...
├── frontend/
│   ├── index.html     # Dashboard Core
│   ├── style.css      # Professional Styling
│   └── script.js      # Interaction & Charting
├── requirements.txt   # Dependencies
└── README.md          # Guide
```

## 🛠️ Installation & Run

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Prepare the AI
```bash
cd backend
python model.py
```

### 3. Launch the Server
```bash
python main.py
```

### 4. Access the Platform
- Open `frontend/index.html` in your browser.
- **Default Login**:
  - **Username**: `admin`
  - **Password**: `password123`

## 🧪 Simulation
Click **"Start WebSocket Stream"** to begin the real-time simulation. The system will push data every 3 seconds, with randomized "Leak Events" to demonstrate the AI detection and Auto-Shutoff alert system.
