const API_BASE = 'http://127.0.0.1:8000';
let liveChart;
let ws = null;
let currentToken = localStorage.getItem('aqua_token');

// Initialize Dashboard
document.addEventListener('DOMContentLoaded', () => {
    initChart();
    if (currentToken) showDashboard();

    document.getElementById('login-btn').addEventListener('click', handleLogin);
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    document.getElementById('sim-btn').addEventListener('click', toggleWebSocket);
    document.getElementById('export-btn').addEventListener('click', exportLogs);
});

// --- Authentication ---
async function handleLogin() {
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;
    
    const formData = new FormData();
    formData.append('username', user);
    formData.append('password', pass);

    try {
        const res = await fetch(`${API_BASE}/login`, { method: 'POST', body: formData });
        const data = await res.json();
        if (res.ok) {
            localStorage.setItem('aqua_token', data.access_token);
            currentToken = data.access_token;
            showDashboard();
        } else {
            alert(data.detail);
        }
    } catch (e) { alert("Backend Offline"); }
}

function handleLogout() {
    localStorage.removeItem('aqua_token');
    location.reload();
}

function showDashboard() {
    document.getElementById('login-overlay').classList.add('hidden');
    document.getElementById('dashboard').classList.remove('hidden');
    loadHistory();
}

// --- WebSocket & Simulation ---
function toggleWebSocket() {
    const btn = document.getElementById('sim-btn');
    if (ws) {
        ws.close();
        ws = null;
        btn.innerText = "Start WebSocket Stream";
        document.getElementById('conn-status').innerText = "STREAM PAUSED";
        return;
    }

    ws = new WebSocket(`ws://127.0.0.1:8000/ws/simulation?token=${currentToken}`);
    btn.innerText = "Stop WebSocket Stream";
    document.getElementById('conn-status').innerText = "SYSTEM LIVE";

    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        updateUI(data);
    };
    ws.onclose = () => { if (ws) toggleWebSocket(); };
}

function updateUI(data) {
    document.getElementById('flow-val').innerHTML = `${data.flow} <span>L/min</span>`;
    document.getElementById('pressure-val').innerHTML = `${data.pressure} <span>Bar</span>`;
    document.getElementById('temp-val').innerHTML = `${data.temp} <span>°C</span>`;
    
    const statusVal = document.getElementById('status-val');
    const statusCard = document.getElementById('status-card');
    const banner = document.getElementById('alarm-banner');
    
    statusVal.innerText = data.status;
    
    if (data.status === 'Leak Detected') {
        statusCard.classList.add('alert');
        banner.classList.remove('hidden');
        triggerAlert();
    } else {
        statusCard.classList.remove('alert');
        banner.classList.add('hidden');
    }

    updateChart(data);
    addLogToTable(data);
}

function triggerAlert() {
    document.getElementById('alert-sound').play().catch(() => {});
    if (Notification.permission === "granted") {
        new Notification("🚨 AquaGuard Industrial", { body: "WATER LEAKAGE DETECTED: Shutoff Simulation Active" });
    } else if (Notification.permission !== "denied") {
        Notification.requestPermission();
    }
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
                    label: 'Flow',
                    borderColor: '#58a6ff',
                    backgroundColor: 'rgba(88, 166, 255, 0.1)',
                    borderWidth: 2,
                    data: [],
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Pressure',
                    borderColor: '#bc8cff',
                    borderWidth: 2,
                    data: [],
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { grid: { color: '#21262d' }, ticks: { color: '#8b949e' } },
                x: { grid: { display: false }, ticks: { color: '#8b949e' } }
            },
            plugins: { legend: { display: false } }
        }
    });
}

function updateChart(data) {
    liveChart.data.labels.push(data.timestamp);
    liveChart.data.datasets[0].data.push(data.flow);
    liveChart.data.datasets[1].data.push(data.pressure);
    
    if (liveChart.data.labels.length > 30) {
        liveChart.data.labels.shift();
        liveChart.data.datasets.forEach(d => d.data.shift());
    }
    liveChart.update();
}

// --- History & Logs ---
async function loadHistory() {
    try {
        const res = await fetch(`${API_BASE}/logs`, {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const logs = await res.json();
        const body = document.getElementById('log-body');
        body.innerHTML = '';
        logs.forEach(addLogToTable);
    } catch (e) {}
}

function addLogToTable(log, prepend = true) {
    const body = document.getElementById('log-body');
    const row = prepend ? body.insertRow(0) : body.insertRow();
    const stClass = log.status === 'Normal' ? 'st-normal' : 'st-leak';
    
    row.innerHTML = `
        <td>${log.timestamp}</td>
        <td>${log.flow}</td>
        <td>${log.pressure}</td>
        <td>${log.temp}</td>
        <td><span class="${stClass}">${log.status}</span></td>
    `;
    
    if (body.rows.length > 100) body.deleteRow(100);
}

function exportLogs() {
    const table = document.getElementById('log-body');
    let csv = "Timestamp,Flow,Pressure,Temp,Status\n";
    for (const row of table.rows) {
        const cells = Array.from(row.cells).map(c => c.innerText);
        csv += cells.join(",") + "\n";
    }
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = window.URL.createObjectURL(blob);
    a.download = `water_logs_${new Date().getTime()}.csv`;
    a.click();
}
