# AquaGuard: Intelligent Water Leakage Prediction & Early Warning System

AquaGuard is a full-stack IoT dashboard and machine learning system designed to detect water leakages in real-time using sensor data (Flow Rate, Pressure, and Usage).

## 🚀 Features
- **ML-Powered Detection**: Uses a Random Forest classifier to detect anomalies in water flow patterns.
- **Real-Time Dashboard**: Live charts using Chart.js, auto-refreshing every 3 seconds.
- **Visual & Audio Alerts**: Toast notifications, pulse animations, and sound alerts on leak detection.
- **Data Persistence**: Stores sensor history and security logs in a SQLite database.
- **Export Reports**: Download historical data as a CSV file.
- **Admin Control**: Secure login and threshold sensitivity control.

---

## 📂 Project Structure
```text
/ML project
├── backend/
│   ├── app.py              # Flask API & Static Server
│   ├── water_leak_model.pkl # Trained ML Model
│   └── database.db         # SQLite Database (Auto-created)
├── frontend/
│   ├── index.html          # Dashboard UI
│   ├── styles.css          # Premium Dark Theme
│   └── script.js           # Real-time Logic & Polling
├── train_model.py          # ML Model Training Script
├── requirements.txt        # Python Dependencies
└── README.md               # Documentation
```

---

## 🛠️ Setup Instructions

### 1. Install Dependencies
Ensure you have Python installed. Run:
```bash
pip install -r requirements.txt
```

### 2. Train the Model (Optional)
The model is already included, but you can retrain it if needed:
```bash
python train_model.py
```

### 3. Run the Application
Navigate to the `backend` folder and run `app.py`:
```bash
cd backend
python app.py
```

### 4. Access the Dashboard
Open your browser and go to:
** [http://localhost:5173 ](https://aquaguard-api-sujith.loca.lt)(**

**Default Credentials:**
- **Username:** `admin`
- **Password:** `password123`

---

## 🧪 Simulation
The system is currently in **Simulation Mode**. 
- It generates random sensor data every few seconds.
- Every few cycles, it simulates a "Leak Pattern" (High Flow + Low Pressure + Abnormal Usage).
- You can adjust the **Sensitivity Slider** in the Control Center to change how strictly the ML model flags leaks.

---

## 🛠️ Advanced Features implemented:
1. **Real-time alerts**: Toast notifications appear immediately.
2. **Sound Alert**: A warning sound plays when a leak is detected.
3. **CSV Export**: Click the "Download CSV Report" button to get historical logs.
4. **Login System**: Secure access gate.
5. **Threshold Control**: UI slider to adjust model sensitivity.
6. **Charts**: Live historical data tracking.
7. **History Logs**: Interactive table showing the last 50 events.
