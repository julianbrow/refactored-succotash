const STEPS = ['Centers', 'Edges', '3x3'];
const mainTimerEl = document.getElementById('mainTimer');
const currentStepEl = document.getElementById('currentStep');
const centersTimeEl = document.getElementById('centersTime');
const edgesTimeEl = document.getElementById('edgesTime');
const threeTimeEl = document.getElementById('threeTime');
const avgTotalEl = document.getElementById('avgTotal');
const avgCentersEl = document.getElementById('avgCenters');
const avgEdgesEl = document.getElementById('avgEdges');
const avgThreeEl = document.getElementById('avgThree');
const historyBody = document.getElementById('historyBody');
const startButton = document.getElementById('startButton');
const splitButton = document.getElementById('splitButton');
const resetButton = document.getElementById('resetButton');
const cubeSizeSelect = document.getElementById('cubeSizeSelect');
const cubeSizeDisplay = document.getElementById('cubeSizeDisplay');
const graphMetric = document.getElementById('graphMetric');
const graphView = document.getElementById('graphView');
const themeToggle = document.getElementById('themeToggle');

let currentCubeSize = '4x4';
let currentTheme = 'dark';
let chart = null;
let timerInterval;
let solveStartTime = 0;
let segmentStartTime = 0;
let currentStepIndex = 0;
let segmentTimes = [0, 0, 0];
let running = false;

function formatTime(ms) {
    const totalHundredths = Math.floor(ms / 10);
    const hundredths = totalHundredths % 100;
    const totalSeconds = Math.floor(totalHundredths / 100);
    const seconds = totalSeconds % 60;
    const minutes = Math.floor(totalSeconds / 60);

    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

function updateTimerDisplay() {
    const now = performance.now();
    const totalElapsed = now - solveStartTime;
    mainTimerEl.textContent = formatTime(totalElapsed);
    currentStepEl.textContent = STEPS[currentStepIndex];
}

function updateSplitDisplays() {
    centersTimeEl.textContent = formatTime(segmentTimes[0] || 0);
    edgesTimeEl.textContent = formatTime(segmentTimes[1] || 0);
    threeTimeEl.textContent = formatTime(segmentTimes[2] || 0);
}

function setInitialState() {
    currentStepIndex = 0;
    segmentTimes = [0, 0, 0];
    solveStartTime = 0;
    segmentStartTime = 0;
    running = false;
    mainTimerEl.textContent = '00:00.00';
    currentStepEl.textContent = 'Ready';
    updateSplitDisplays();
    startButton.textContent = 'Start';
    splitButton.disabled = true;
    resetButton.disabled = true;
    resetButton.classList.remove('btn-active');
    cubeSizeSelect.disabled = false;
}

function saveSolve() {
    const totalTime = segmentTimes.reduce((sum, value) => sum + value, 0);
    const solve = {
        date: new Date().toISOString(),
        cubeSize: currentCubeSize,
        totalTime,
        centersTime: segmentTimes[0],
        edgesTime: segmentTimes[1],
        threeTime: segmentTimes[2],
    };

    fetch('/api/solves', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(solve),
    })
        .then((res) => res.json())
        .then(() => {
            fetchHistory();
        })
        .catch((error) => {
            console.warn('Server not available, solve not saved:', error);
            // Still update the UI even if save failed
            fetchHistory();
        });
}

function completeSolve() {
    running = false;
    clearInterval(timerInterval);
    splitButton.disabled = true;
    startButton.textContent = 'Start';
    currentStepEl.textContent = 'Complete';
    saveSolve();
}

function onSplit() {
    if (!running) {
        return;
    }

    const now = performance.now();
    const elapsed = now - segmentStartTime;
    segmentTimes[currentStepIndex] = elapsed;
    updateSplitDisplays();

    currentStepIndex += 1;

    if (currentStepIndex >= STEPS.length) {
        completeSolve();
        return;
    }

    segmentStartTime = now;
    currentStepEl.textContent = STEPS[currentStepIndex];
}

function onStart() {
    if (running) {
        return;
    }

    if (currentStepIndex > 0 || segmentTimes.some((time) => time > 0)) {
        setInitialState();
    }

    running = true;
    solveStartTime = performance.now();
    segmentStartTime = solveStartTime;
    startButton.textContent = 'Running...';
    splitButton.disabled = false;
    resetButton.disabled = false;
    resetButton.classList.add('btn-active');
    cubeSizeSelect.disabled = true;

    updateTimerDisplay();
    timerInterval = setInterval(updateTimerDisplay, 30);
}

function onReset() {
    clearInterval(timerInterval);
    setInitialState();
}

function openDatabase() {
    fetchHistory();
}

function formatDateLabel(isoString) {
    const date = new Date(isoString);
    return date.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
}

function fetchHistory() {
    fetch('/api/solves')
        .then((res) => res.json())
        .then((solves) => {
            const filtered = solves.filter((s) => s.cubeSize === currentCubeSize);
            updateAverages(filtered);
            renderHistory(filtered);
        })
        .catch((error) => {
            console.warn('Server not available, using local storage only:', error);
            // Initialize with empty data if server is not available
            updateAverages([]);
            renderHistory([]);
        });
}

function updateAverages(solves) {
    if (!solves.length) {
        avgTotalEl.textContent = '—';
        avgCentersEl.textContent = '—';
        avgEdgesEl.textContent = '—';
        avgThreeEl.textContent = '—';
        return;
    }

    const total = solves.reduce((sum, item) => sum + item.totalTime, 0);
    const centers = solves.reduce((sum, item) => sum + item.centersTime, 0);
    const edges = solves.reduce((sum, item) => sum + item.edgesTime, 0);
    const three = solves.reduce((sum, item) => sum + item.threeTime, 0);
    const count = solves.length;

    avgTotalEl.textContent = formatTime(total / count);
    avgCentersEl.textContent = formatTime(centers / count);
    avgEdgesEl.textContent = formatTime(edges / count);
    avgThreeEl.textContent = formatTime(three / count);
}

function deleteSolve(id) {
    if (typeof id !== 'number') {
        return;
    }

    fetch(`/api/solves/${id}`, {
        method: 'DELETE',
    })
        .then((res) => res.json())
        .then(() => {
            fetchHistory();
        })
        .catch((error) => {
            console.warn('Server not available, solve not deleted:', error);
        });
}

function renderHistory(solves) {
    historyBody.innerHTML = '';

    if (!solves.length) {
        const row = document.createElement('tr');
        row.innerHTML = '<td colspan="7" class="empty-row">No solves saved yet.</td>';
        historyBody.appendChild(row);
        return;
    }

    const sorted = solves.sort((a, b) => b.id - a.id).slice(0, 10);

    sorted.forEach((solve, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${formatDateLabel(solve.date)}</td>
            <td>${formatTime(solve.totalTime)}</td>
            <td>${formatTime(solve.centersTime)}</td>
            <td>${formatTime(solve.edgesTime)}</td>
            <td>${formatTime(solve.threeTime)}</td>
            <td><button type="button" data-solve-id="${solve.id}" class="btn btn-danger btn-small">Delete</button></td>
        `;
        historyBody.appendChild(row);
    });

    renderChart(solves);
}

function renderChart(solves) {
    const ctx = document.getElementById('performanceChart');
    if (!ctx) return;

    const filtered = solves.filter((s) => s.cubeSize === currentCubeSize);
    const metric = graphMetric.value;
    const view = graphView.value;

    if (chart) {
        chart.destroy();
    }

    let labels = [];
    let data = [];
    let title = '';

    if (view === 'individual') {
        // Individual times in minutes
        labels = filtered.slice().reverse().map((solve, index) => `Solve ${index + 1}`);
        data = filtered.slice().reverse().map(solve => Math.round((solve[metric] / 1000)) / 60); // round to nearest second, convert to minutes
        title = `${metric.replace('Time', '')} Times - Individual`;
    } else {
        // Daily averages in minutes
        const dailyData = {};
        filtered.forEach(solve => {
            const date = new Date(solve.date).toDateString();
            if (!dailyData[date]) {
                dailyData[date] = [];
            }
            dailyData[date].push(solve[metric]);
        });

        labels = Object.keys(dailyData).sort();
        data = labels.map(date => {
            const times = dailyData[date];
            const averageMs = times.reduce((sum, time) => sum + time, 0) / times.length;
            return Math.round((averageMs / 1000)) / 60; // average in minutes
        });
        title = `${metric.replace('Time', '')} Times - Daily Averages`;
    }

    const isDark = currentTheme === 'dark';
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: title,
                data: data,
                borderColor: isDark ? '#5f8bff' : '#3182ce',
                backgroundColor: isDark ? 'rgba(95, 139, 255, 0.1)' : 'rgba(49, 130, 206, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: isDark ? '#5f8bff' : '#3182ce',
                pointBorderColor: isDark ? '#ffffff' : '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: title,
                    color: isDark ? '#f8fbff' : '#08121f',
                    font: {
                        size: 16,
                        weight: 'bold'
                    }
                },
                legend: {
                    display: false
                }
            },
            scales: {
                x: {
                    grid: {
                        color: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
                    },
                    ticks: {
                        color: isDark ? '#9cabd6' : '#4a5568'
                    }
                },
                y: {
                    beginAtZero: true,
                    grid: {
                        color: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
                    },
                    ticks: {
                        color: isDark ? '#9cabd6' : '#4a5568',
                        callback: function(value) {
                            return value.toFixed(2) + ' min';
                        }
                    }
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });
}

function toggleTheme() {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', currentTheme);
    
    const button = themeToggle;
    
    if (currentTheme === 'dark') {
        button.textContent = 'Switch to Light Mode';
    } else {
        button.textContent = 'Switch to Dark Mode';
    }
    
    // Re-render chart with new theme
    fetch('/api/solves')
        .then(res => res.json())
        .then(solves => {
            const filtered = solves.filter(s => s.cubeSize === currentCubeSize);
            renderChart(filtered);
        })
        .catch(error => {
            console.warn('Server not available for chart update:', error);
            // Still update chart with empty data
            renderChart([]);
        });
    
    // Save theme preference
    localStorage.setItem('theme', currentTheme);
}

function loadTheme() {
    const saved = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved) {
        currentTheme = saved;
    } else {
        currentTheme = systemPrefersDark ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', currentTheme);
    
    const button = themeToggle;
    if (currentTheme === 'dark') {
        button.textContent = 'Switch to Light Mode';
    } else {
        button.textContent = 'Switch to Dark Mode';
    }
}

historyBody.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
        return;
    }

    const idAttr = target.dataset.solveId;
    if (idAttr) {
        const id = Number(idAttr);
        if (!Number.isNaN(id)) {
            deleteSolve(id);
        }
    }
});

function updateCubeSizeDisplay() {
    cubeSizeDisplay.textContent = `(${currentCubeSize})`;
}

function onCubeSizeChange() {
    currentCubeSize = cubeSizeSelect.value;
    updateCubeSizeDisplay();
    fetchHistory();
}

startButton.addEventListener('click', onStart);
splitButton.addEventListener('click', onSplit);
resetButton.addEventListener('click', onReset);
cubeSizeSelect.addEventListener('change', onCubeSizeChange);
graphMetric.addEventListener('change', () => fetchHistory());
graphView.addEventListener('change', () => fetchHistory());
themeToggle.addEventListener('click', toggleTheme);

setInitialState();
updateCubeSizeDisplay();
loadTheme();
openDatabase();
