// API Base URL
const API_BASE = 'http://localhost:3333/api';

// Auto-refresh interval (in milliseconds)
const REFRESH_INTERVAL = 2000;
let refreshTimer = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Control Panel Initialized');
    refreshStatus();
    startAutoRefresh();
});

// Start automatic status refresh
function startAutoRefresh() {
    refreshTimer = setInterval(() => {
        refreshStatus();
        refreshLogs();
    }, REFRESH_INTERVAL);
}

// Stop automatic refresh
function stopAutoRefresh() {
    if (refreshTimer) {
        clearInterval(refreshTimer);
        refreshTimer = null;
    }
}

// Show toast notification
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Refresh status of all services
async function refreshStatus() {
    try {
        const response = await fetch(`${API_BASE}/status`);
        const status = await response.json();

        updateServiceStatus('blockchain', status.blockchain);
        updateServiceStatus('backend', status.backend);
        updateServiceStatus('frontend', status.frontend);
        updateServiceStatus('subgraph', status.subgraph);
    } catch (error) {
        console.error('Error refreshing status:', error);
    }
}

// Update individual service status
function updateServiceStatus(service, isRunning) {
    const statusBadge = document.getElementById(`${service}-status`);
    const card = document.getElementById(`${service}-card`);

    if (isRunning) {
        statusBadge.classList.add('running');
        statusBadge.classList.remove('stopped');
        statusBadge.querySelector('.status-text').textContent = 'Running';
        card.style.borderColor = 'var(--success)';
    } else {
        statusBadge.classList.remove('running');
        statusBadge.classList.add('stopped');
        statusBadge.querySelector('.status-text').textContent = 'Stopped';
        card.style.borderColor = 'var(--border-color)';
    }
}

// Start a service
async function startService(service) {
    try {
        showToast(`Starting ${service}...`, 'info');

        const response = await fetch(`${API_BASE}/start/${service}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });

        const result = await response.json();

        if (result.success) {
            showToast(`${service} started successfully!`, 'success');
            setTimeout(() => refreshStatus(), 500);
        } else {
            showToast(`Failed to start ${service}: ${result.message}`, 'error');
        }
    } catch (error) {
        showToast(`Error starting ${service}: ${error.message}`, 'error');
    }
}

// Stop a service
async function stopService(service) {
    try {
        showToast(`Stopping ${service}...`, 'info');

        const response = await fetch(`${API_BASE}/stop/${service}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });

        const result = await response.json();

        if (result.success) {
            showToast(`${service} stopped successfully!`, 'success');
            setTimeout(() => refreshStatus(), 500);
        } else {
            showToast(`Failed to stop ${service}: ${result.message}`, 'error');
        }
    } catch (error) {
        showToast(`Error stopping ${service}: ${error.message}`, 'error');
    }
}

// Deploy smart contracts
async function deployContracts() {
    try {
        showToast('Deploying smart contracts...', 'info');

        const response = await fetch(`${API_BASE}/deploy/contracts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });

        const result = await response.json();

        if (result.success) {
            showToast('Smart contracts deployed successfully!', 'success');
        } else {
            showToast('Failed to deploy contracts: ' + result.message, 'error');
        }
    } catch (error) {
        showToast(`Error deploying contracts: ${error.message}`, 'error');
    }
}

// Start all services in sequence
async function startAll() {
    showToast('Starting all services...', 'info');

    // Start blockchain first
    await startService('blockchain');
    await sleep(3000); // Wait for blockchain to initialize

    // Deploy contracts
    await deployContracts();
    await sleep(2000);

    // Start backend
    await startService('backend');
    await sleep(2000);

    // Start frontend
    await startService('frontend');

    showToast('All services started!', 'success');
}

// Stop all services
async function stopAll() {
    try {
        showToast('Stopping all services...', 'info');

        const response = await fetch(`${API_BASE}/stop-all`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });

        const result = await response.json();

        if (result.success) {
            showToast('All services stopped!', 'success');
            setTimeout(() => refreshStatus(), 500);
        } else {
            showToast('Failed to stop all services', 'error');
        }
    } catch (error) {
        showToast(`Error stopping services: ${error.message}`, 'error');
    }
}

// Refresh logs for all services
async function refreshLogs() {
    const services = ['blockchain', 'backend', 'frontend', 'subgraph'];

    for (const service of services) {
        try {
            const response = await fetch(`${API_BASE}/logs/${service}`);
            const data = await response.json();
            updateLogs(service, data.logs);
        } catch (error) {
            console.error(`Error fetching logs for ${service}:`, error);
        }
    }
}

// Update logs display
function updateLogs(service, logs) {
    const logOutput = document.getElementById(`${service}-logs`);
    if (!logOutput) return;

    // Only update if logs have changed
    const newContent = logs.map(log => `<div class="log-line">${escapeHtml(log)}</div>`).join('');

    if (logOutput.innerHTML !== newContent) {
        const wasScrolledToBottom = logOutput.scrollHeight - logOutput.clientHeight <= logOutput.scrollTop + 1;

        logOutput.innerHTML = newContent || '<div class="log-line" style="color: var(--text-muted);">No logs yet...</div>';

        // Auto-scroll to bottom if user was already at bottom
        if (wasScrolledToBottom) {
            logOutput.scrollTop = logOutput.scrollHeight;
        }
    }
}

// Clear logs for a service
async function clearLogs(service) {
    try {
        const response = await fetch(`${API_BASE}/logs/${service}/clear`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });

        const result = await response.json();

        if (result.success) {
            updateLogs(service, []);
            showToast(`${service} logs cleared`, 'success');
        }
    } catch (error) {
        showToast(`Error clearing logs: ${error.message}`, 'error');
    }
}

// Utility function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Utility function to sleep
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Handle page visibility change
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        stopAutoRefresh();
    } else {
        refreshStatus();
        refreshLogs();
        startAutoRefresh();
    }
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    stopAutoRefresh();
});
