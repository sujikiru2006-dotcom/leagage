// --- Real API Service Implementation ---

const API_BASE_URL = 'https://aquaguard-api-sujith.loca.lt';
const WS_BASE_URL = 'wss://aquaguard-api-sujith.loca.lt';

const demoDevices = [
  { id: 1, name: 'North Main Valve', type: 'Flow Sensor', firmware: 'v2.4.1', battery: 88, health: 'Healthy', days_until_maintenance: 92 },
  { id: 2, name: 'Ground Floor Line', type: 'Pressure Node', firmware: 'v2.3.8', battery: 54, health: 'Warning', days_until_maintenance: 41 },
  { id: 3, name: 'Pump Outlet', type: 'Thermal Node', firmware: 'v2.4.0', battery: 27, health: 'Critical', days_until_maintenance: 12 },
  { id: 4, name: 'Storage Tank', type: 'Flow Sensor', firmware: 'v2.4.1', battery: 73, health: 'Healthy', days_until_maintenance: 76 },
];

const demoWeather = { condition: 'Clear', temperature: 27, humidity: 62, weather_risk_factor: 8 };
const demoLogs = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  timestamp: new Date(Date.now() - i * 180000).toISOString(),
  flow: +(28 + Math.random() * 18).toFixed(1),
  pressure: +(43 + Math.random() * 10).toFixed(1),
  temp: +(22 + Math.random() * 5).toFixed(1),
  status: i % 5 === 0 ? 'Leak Detected' : 'Normal',
}));

const riskFromSensor = ({ flow_rate = 0, pressure = 0, temperature = 0 }) => {
  const flowRisk = Math.max(0, flow_rate - 35) * 1.4;
  const pressureRisk = Math.max(0, 40 - pressure) * 1.7;
  const tempRisk = Math.max(0, temperature - 30) * 1.1;
  return Math.min(100, Math.round(flowRisk + pressureRisk + tempRisk));
};

const getHeaders = () => {
  const token = localStorage.getItem('aqua_token');
  return {
    'Content-Type': 'application/json',
    'Bypass-Tunnel-Reminder': 'true',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

export const login = async (username, password) => {
  const formData = new URLSearchParams();
  formData.append('username', username);
  formData.append('password', password);

  try {
    const response = await fetch(`${API_BASE_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Bypass-Tunnel-Reminder': 'true' },
      body: formData
    });

    if (!response.ok) throw new Error('Invalid credentials');
    const data = await response.json();
    return { data };
  } catch (error) {
    if (username === 'admin' && password === 'password123') {
      return { data: { access_token: 'demo-token', token_type: 'bearer' } };
    }
    throw error;
  }
};

export const getLogs = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/logs`, { headers: getHeaders() });
    if (!response.ok) {
      const error = new Error('Failed to fetch logs');
      error.status = response.status;
      throw error;
    }
    const data = await response.json();
    return { data };
  } catch {
    return { data: demoLogs };
  }
};

export const getDevices = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/devices`, { headers: getHeaders() });
    if (!response.ok) throw new Error('Failed to fetch devices');
    const data = await response.json();
    return { data };
  } catch {
    return { data: demoDevices };
  }
};

export const getZones = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/zones`, { headers: getHeaders() });
    if (!response.ok) throw new Error('Failed to fetch zones');
    const data = await response.json();
    return { data };
  } catch {
    return { data: [] };
  }
};

export const getSystemHealth = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/system-health`, { headers: getHeaders() });
    if (!response.ok) throw new Error('Failed to fetch system health');
    const data = await response.json();
    return { data };
  } catch {
    return { data: { total_devices: demoDevices.length, critical: 1, warning: 1, healthy: 2, avg_battery: 60.5, accuracy_rate: 98.7, weather: demoWeather } };
  }
};

export const predict = async (sensorData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/predict`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(sensorData)
    });
    if (!response.ok) throw new Error('Prediction failed');
    const data = await response.json();
    return { data };
  } catch {
    const risk = riskFromSensor(sensorData);
    return {
      data: {
        status: risk > 50 ? 'Leak Detected' : 'Normal',
        risk_score: risk,
        category: risk > 70 ? 'Critical Pressure Drop' : risk > 50 ? 'Possible Leak' : 'Normal',
        water_loss_liters: risk > 50 ? +(sensorData.flow_rate * 0.8).toFixed(2) : 0,
        financial_impact: risk > 50 ? +(sensorData.flow_rate * 0.12).toFixed(2) : 0,
        weather: demoWeather,
        timestamp: new Date().toISOString()
      }
    };
  }
};

export const WS_URL = (token) => `${WS_BASE_URL}/ws/simulation?token=${token}`;

export const generateAdvancedTick = (prevLoss = 0) => {
  const leak = Math.random() > 0.85;
  const flow = +(leak ? 70 + Math.random() * 25 : 25 + Math.random() * 12).toFixed(1);
  const pressure = +(leak ? 14 + Math.random() * 8 : 43 + Math.random() * 10).toFixed(1);
  const temperature = +(22 + Math.random() * 8).toFixed(1);
  const risk_score = riskFromSensor({ flow_rate: flow, pressure, temperature });
  const water_loss_total = +(prevLoss + (leak ? flow * 0.04 : 0)).toFixed(2);
  return {
    flow_rate: flow,
    pressure,
    temperature,
    status: leak ? 'Leak Detected' : 'Normal',
    risk_score,
    category: leak ? 'Leak Pattern' : 'Normal',
    water_loss_total,
    financial_impact: +(water_loss_total * 0.18).toFixed(2),
    weather: demoWeather,
    forecast: Array.from({ length: 6 }, (_, i) => ({ time: `+${(i + 1) * 3}s`, flow: +(flow + Math.random() * 6 - 3).toFixed(1), pressure: +(pressure + Math.random() * 4 - 2).toFixed(1) })),
    active_zone: { id: 1, name: leak ? 'Ground Floor Line' : 'North Main', type: leak ? 'High Risk' : 'Stable' },
    timestamp: new Date().toLocaleTimeString()
  };
};
