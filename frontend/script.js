const API_BASE = 'http://127.0.0.1:5000';
let liveChart;
let dataHistory = {
    labels: [],
    flow: [],
    pressure: []
};

// --- Initialization ---

document.addEventListener('DOMContentLoaded', () => {
    initChart();
    setupEventListeners();
    
    // Check if "logged in" (using local storage for demo simplicity)
    if (localStorage.getItem('aquaGuardAuth')) {
        showDashboard();
    }
});

function setupEventListeners() {
    document.getElementById('login-btn').addEventListener('click', handleLogin);
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    document.getElementById('sensitivity-slider').addEventListener('input', updateSensitivityUI);
    document.getElementById('sensitivity-slider').addEventListener('change', saveSensitivity);
    document.getElementById('download-report').addEventListener('click', () => {
        window.location.href = `${API_BASE}/export/csv`;
    });
}

// --- Auth logic ---

async function handleLogin() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    try {
        const res = await fetch(`${API_BASE}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (data.success) {
            localStorage.setItem('aquaGuardAuth', 'true');
            showDashboard();
        } else {
            document.getElementById('login-error').classList.remove('hidden');
        }
    } catch (err) {
        showToast("Error connecting to backend!", "error");
    }
}

function handleLogout() {
    localStorage.removeItem('aquaGuardAuth');
    location.reload();
}

function showDashboard() {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('main-dashboard').classList.remove('hidden');
    startSimulation();
    loadHistory();
    loadSettings();
}

// --- Dashboard Logic ---

function startSimulation() {
    // Fetch data every 3 seconds
    setInterval(async () => {
        try {
            // 1. Get simulation sensor data
            const simRes = await fetch(`${API_BASE}/simulation-data`);
            const simData = await simRes.json();

            // 2. Get prediction for this data
            const predRes = await fetch(`${API_BASE}/predict`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(simData)
            });
            const predData = await predRes.json();

            updateUI(simData, predData);
        } catch (err) {
            console.error("Simulation error:", err);
        }
    }, 3000);
}

function updateUI(sim, pred) {
    // Update labels
    document.getElementById('current-flow').innerText = `${sim.flow_rate} L/min`;
    document.getElementById('current-pressure').innerText = `${sim.pressure} Bar`;
    document.getElementById('current-usage').innerText = `${sim.usage} L`;
    document.getElementById('system-status').innerText = pred.status;

    const statusCard = document.getElementById('status-card');
    const statusIcon = document.getElementById('status-icon');
    const alertBox = document.getElementById('alert-box');

    if (pred.status === "Leak Detected") {
        statusCard.classList.add('leak-active'); // To be added in CSS if needed, or inline
        statusIcon.innerHTML = `<i class="fas fa-exclamation-triangle"></i>`;
        statusIcon.className = "stat-icon red";
        alertBox.classList.remove('hidden');
        document.getElementById('alert-time').innerText = `Timestamp: ${pred.timestamp}`;
        triggerAlert();
    } else {
        statusCard.classList.remove('leak-active');
        statusIcon.innerHTML = `<i class="fas fa-check-circle"></i>`;
        statusIcon.className = "stat-icon gray";
        alertBox.classList.add('hidden');
    }

    // Update Chart
    const time = new Date().toLocaleTimeString();
    updateChart(time, sim.flow_rate, sim.pressure);
    
    // Add to table
    updateHistoryTable(pred.timestamp, sim, pred.status);
}

function triggerAlert() {
    const sound = document.getElementById('alert-sound');
    sound.play().catch(e => console.log("Sound interaction blocked"));
    showToast("CRITICAL: Water Leak Detected!", "danger");
}

// --- Charting ---

function initChart() {
    const ctx = document.getElementById('liveChart').getContext('2d');
    liveChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'Flow Rate (L/min)',
                    borderColor: '#58a6ff',
                    backgroundColor: 'rgba(88, 166, 255, 0.1)',
                    data: [],
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Pressure (Bar)',
                    borderColor: '#bc8cff',
                    backgroundColor: 'rgba(188, 140, 255, 0.1)',
                    data: [],
                    fill: true,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8b949e' } },
                x: { grid: { display: false }, ticks: { color: '#8b949e' } }
            },
            plugins: {
                legend: { labels: { color: '#c9d1d9' } }
            }
        }
    });
}

function updateChart(label, flow, pressure) {
    liveChart.data.labels.push(label);
    liveChart.data.datasets[0].data.push(flow);
    liveChart.data.datasets[1].data.push(pressure);

    if (liveChart.data.labels.length > 20) {
        liveChart.data.labels.shift();
        liveChart.data.datasets[0].data.shift();
        liveChart.data.datasets[1].data.shift();
    }
    liveChart.update();
}

// --- Settings & History ---

async function loadSettings() {
    const res = await fetch(`${API_BASE}/settings`);
    const data = await res.json();
    document.getElementById('sensitivity-slider').value = data.sensitivity;
    document.getElementById('sensitivity-val').innerText = data.sensitivity;
}

function updateSensitivityUI() {
    document.getElementById('sensitivity-val').innerText = this.value;
}

async function saveSensitivity() {
    await fetch(`${API_BASE}/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sensitivity: this.value })
    });
    showToast("Sensitivity Updated");
}

async function loadHistory() {
    const res = await fetch(`${API_BASE}/history`);
    const logs = await res.json();
    const tbody = document.getElementById('history-body');
    tbody.innerHTML = '';
    logs.forEach(log => {
        addTableRow(log.timestamp, log.flow_rate, log.pressure, log.usage, log.status);
    });
}

function updateHistoryTable(timestamp, sim, status) {
    const tbody = document.getElementById('history-body');
    const timeOnly = timestamp.split(' ')[1] || timestamp;
    addTableRow(timeOnly, sim.flow_rate, sim.pressure, sim.usage, status, true);
    
    if (tbody.rows.length > 10) {
        tbody.deleteRow(tbody.rows.length - 1);
    }
}

function addTableRow(time, flow, pressure, usage, status, prepend = false) {
    const tbody = document.getElementById('history-body');
    const row = prepend ? tbody.insertRow(0) : tbody.insertRow();
    
    const statusClass = status === 'Normal' ? 'normal' : 'leak';
    
    row.innerHTML = `
        <td>${time}</td>
        <td>${flow}</td>
        <td>${pressure}</td>
        <td>${usage}</td>
        <td><span class="status-tag ${statusClass}">${status}</span></td>
    `;
}

// --- Utilities ---

function showToast(message, type = "info") {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fas fa-info-circle"></i> ${message}`;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 500);
    }, 4000);
}
