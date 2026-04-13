from flask import Flask, request, jsonify, send_from_directory
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from pathlib import Path
import pickle
import pandas as pd
import datetime
import random

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR.parent / "frontend"
MODEL_PATH = BASE_DIR / "water_leak_model.pkl"

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")
CORS(app)

# Database Configuration
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///database.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = 'aqua-guard-secret-key'
db = SQLAlchemy(app)

# Models
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(120), nullable=False)

class SensorLog(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.datetime.utcnow)
    flow_rate = db.Column(db.Float)
    pressure = db.Column(db.Float)
    usage = db.Column(db.Float)
    status = db.Column(db.String(20)) # Normal / Leak Detected

class Config(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    sensitivity = db.Column(db.Float, default=0.5) # Threshold for prediction probability

# Load ML Model
if MODEL_PATH.exists():
    with open(MODEL_PATH, 'rb') as f:
        model = pickle.load(f)
else:
    model = None

# Initialize Database
with app.app_context():
    db.create_all()
    # Add default config if not exists
    if not Config.query.first():
        db.session.add(Config(sensitivity=0.5))
        db.session.commit()
    # Add default user if not exists
    if not User.query.filter_by(username='admin').first():
        db.session.add(User(username='admin', password='password123'))
        db.session.commit()

@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(username=data.get('username'), password=data.get('password')).first()
    if user:
        return jsonify({"message": "Login successful", "success": True})
    return jsonify({"message": "Invalid credentials", "success": False}), 401

@app.route('/predict', methods=['POST'])
def predict():
    if model is None:
        return jsonify({"error": "Model not loaded"}), 500
    
    data = request.json
    flow_rate = float(data.get('flow_rate', 0))
    pressure = float(data.get('pressure', 0))
    usage = float(data.get('usage', 0))
    
    # ML Prediction
    features = pd.DataFrame([{
        "flow_rate": flow_rate,
        "pressure": pressure,
        "usage": usage,
    }])
    prediction_prob = model.predict_proba(features)[0][1] # Probability of leak
    
    threshold = Config.query.first().sensitivity
    is_leak = prediction_prob > threshold
    status = "Leak Detected" if is_leak else "Normal"
    
    # Log to DB
    new_log = SensorLog(
        flow_rate=flow_rate,
        pressure=pressure,
        usage=usage,
        status=status
    )
    db.session.add(new_log)
    db.session.commit()
    
    return jsonify({
        "status": status,
        "probability": float(prediction_prob),
        "timestamp": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    })

@app.route('/simulation-data', methods=['GET'])
def get_simulation_data():
    chance = random.random()
    if chance > 0.95: # 5% chance of a leak scenario in simulation
        flow_rate = random.uniform(70, 95)
        pressure = random.uniform(15, 25)
        usage = random.uniform(5, 15)
    else:
        flow_rate = random.uniform(20, 45)
        pressure = random.uniform(40, 55)
        usage = flow_rate * random.uniform(0.9, 1.1)

    return jsonify({
        "flow_rate": round(flow_rate, 2),
        "pressure": round(pressure, 2),
        "usage": round(usage, 2)
    })

@app.route('/history', methods=['GET'])
def get_history():
    logs = SensorLog.query.order_by(SensorLog.timestamp.desc()).limit(50).all()
    output = []
    for log in logs:
        output.append({
            "timestamp": log.timestamp.strftime("%H:%M:%S"),
            "flow_rate": log.flow_rate,
            "pressure": log.pressure,
            "usage": log.usage,
            "status": log.status
        })
    return jsonify(output)

@app.route('/settings', methods=['GET', 'POST'])
def settings():
    config = Config.query.first()
    if request.method == 'POST':
        data = request.json
        config.sensitivity = float(data.get('sensitivity', 0.5))
        db.session.commit()
        return jsonify({"message": "Settings updated", "sensitivity": config.sensitivity})
    
    return jsonify({"sensitivity": config.sensitivity})

@app.route('/export/csv')
def export_csv():
    import csv
    from io import StringIO
    from flask import make_response
    
    logs = SensorLog.query.all()
    si = StringIO()
    cw = csv.writer(si)
    cw.writerow(['ID', 'Timestamp', 'Flow Rate', 'Pressure', 'Usage', 'Status'])
    for log in logs:
        cw.writerow([log.id, log.timestamp, log.flow_rate, log.pressure, log.usage, log.status])
    
    output = make_response(si.getvalue())
    output.headers["Content-Disposition"] = "attachment; filename=water_leak_report.csv"
    output.headers["Content-type"] = "text/csv"
    return output

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory(app.static_folder, path)

if __name__ == '__main__':
    app.run(host="127.0.0.1", port=5000, debug=False, use_reloader=False)
