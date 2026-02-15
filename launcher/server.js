const express = require('express');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3333;

// Store running processes
const processes = {
    blockchain: null,
    backend: null,
    frontend: null,
    subgraph: null
};

// Store process logs
const logs = {
    blockchain: [],
    backend: [],
    frontend: [],
    subgraph: []
};

const MAX_LOG_LINES = 500;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper function to add log
function addLog(service, message) {
    const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
    logs[service].push(`[${timestamp}] ${message}`);
    if (logs[service].length > MAX_LOG_LINES) {
        logs[service].shift();
    }
}

// Helper function to kill process tree on Windows
function killProcessTree(pid) {
    try {
        spawn('taskkill', ['/pid', pid, '/f', '/t']);
    } catch (error) {
        console.error(`Error killing process ${pid}:`, error);
    }
}

// Start Blockchain (Hardhat Node)
app.post('/api/start/blockchain', (req, res) => {
    if (processes.blockchain) {
        return res.json({ success: false, message: 'Blockchain is already running' });
    }

    const blockchainPath = path.join(__dirname, '..', 'blockchain');

    logs.blockchain = [];
    addLog('blockchain', '🚀 Starting Hardhat node...');

    const proc = spawn('npx', ['hardhat', 'node'], {
        cwd: blockchainPath,
        shell: true,
        env: { ...process.env, FORCE_COLOR: '0' }
    });

    processes.blockchain = proc;

    proc.stdout.on('data', (data) => {
        const lines = data.toString().split('\n').filter(l => l.trim());
        lines.forEach(line => addLog('blockchain', line));
    });

    proc.stderr.on('data', (data) => {
        const lines = data.toString().split('\n').filter(l => l.trim());
        lines.forEach(line => addLog('blockchain', `❌ ${line}`));
    });

    proc.on('close', (code) => {
        addLog('blockchain', `Process exited with code ${code}`);
        processes.blockchain = null;
    });

    res.json({ success: true, message: 'Blockchain started', pid: proc.pid });
});

// Deploy Smart Contracts
app.post('/api/deploy/contracts', (req, res) => {
    const blockchainPath = path.join(__dirname, '..', 'blockchain');

    addLog('blockchain', '📜 Deploying smart contracts...');

    const proc = spawn('npx', ['hardhat', 'run', 'scripts/deploy.js', '--network', 'localhost'], {
        cwd: blockchainPath,
        shell: true,
        env: { ...process.env, FORCE_COLOR: '0' }
    });

    let output = '';

    proc.stdout.on('data', (data) => {
        const lines = data.toString().split('\n').filter(l => l.trim());
        lines.forEach(line => {
            addLog('blockchain', line);
            output += line + '\n';
        });
    });

    proc.stderr.on('data', (data) => {
        const lines = data.toString().split('\n').filter(l => l.trim());
        lines.forEach(line => addLog('blockchain', `❌ ${line}`));
    });

    proc.on('close', (code) => {
        if (code === 0) {
            addLog('blockchain', '✅ Contracts deployed successfully');
            res.json({ success: true, message: 'Contracts deployed', output });
        } else {
            addLog('blockchain', `❌ Deployment failed with code ${code}`);
            res.json({ success: false, message: 'Deployment failed', output });
        }
    });
});

// Start Backend (FastAPI)
app.post('/api/start/backend', (req, res) => {
    if (processes.backend) {
        return res.json({ success: false, message: 'Backend is already running' });
    }

    const backendPath = path.join(__dirname, '..', 'backend');

    logs.backend = [];
    addLog('backend', '🚀 Starting FastAPI server...');

    const proc = spawn('uvicorn', ['main:app', '--reload', '--port', '8000'], {
        cwd: backendPath,
        shell: true,
        env: { ...process.env, FORCE_COLOR: '0' }
    });

    processes.backend = proc;

    proc.stdout.on('data', (data) => {
        const lines = data.toString().split('\n').filter(l => l.trim());
        lines.forEach(line => addLog('backend', line));
    });

    proc.stderr.on('data', (data) => {
        const lines = data.toString().split('\n').filter(l => l.trim());
        lines.forEach(line => addLog('backend', line));
    });

    proc.on('close', (code) => {
        addLog('backend', `Process exited with code ${code}`);
        processes.backend = null;
    });

    res.json({ success: true, message: 'Backend started', pid: proc.pid });
});

// Start Frontend (Vite)
app.post('/api/start/frontend', (req, res) => {
    if (processes.frontend) {
        return res.json({ success: false, message: 'Frontend is already running' });
    }

    const frontendPath = path.join(__dirname, '..', 'frontend');

    logs.frontend = [];
    addLog('frontend', '🚀 Starting Vite dev server...');

    const proc = spawn('npm', ['run', 'dev'], {
        cwd: frontendPath,
        shell: true,
        env: { ...process.env, FORCE_COLOR: '0' }
    });

    processes.frontend = proc;

    proc.stdout.on('data', (data) => {
        const lines = data.toString().split('\n').filter(l => l.trim());
        lines.forEach(line => addLog('frontend', line));
    });

    proc.stderr.on('data', (data) => {
        const lines = data.toString().split('\n').filter(l => l.trim());
        lines.forEach(line => addLog('frontend', line));
    });

    proc.on('close', (code) => {
        addLog('frontend', `Process exited with code ${code}`);
        processes.frontend = null;
    });

    res.json({ success: true, message: 'Frontend started', pid: proc.pid });
});

// Start Subgraph
app.post('/api/start/subgraph', (req, res) => {
    if (processes.subgraph) {
        return res.json({ success: false, message: 'Subgraph is already running' });
    }

    const subgraphPath = path.join(__dirname, '..', 'subgraph');

    logs.subgraph = [];
    addLog('subgraph', '🚀 Starting Graph build process...');
    addLog('subgraph', 'ℹ️ Note: This validates subgraph code compilation');

    // Helper function to run codegen
    const runCodegen = (callback) => {
        addLog('subgraph', '🔧 Running code generation...');
        const codegenProc = spawn('npm', ['run', 'codegen'], {
            cwd: subgraphPath,
            shell: true,
            env: { ...process.env, FORCE_COLOR: '0' }
        });

        codegenProc.stdout.on('data', (data) => {
            const lines = data.toString().split('\n').filter(l => l.trim());
            lines.forEach(line => addLog('subgraph', line));
        });

        codegenProc.stderr.on('data', (data) => {
            const lines = data.toString().split('\n').filter(l => l.trim());
            lines.forEach(line => addLog('subgraph', line));
        });

        codegenProc.on('close', (code) => {
            if (code === 0) {
                addLog('subgraph', '✅ Code generation completed');
                callback(true);
            } else {
                addLog('subgraph', `❌ Code generation failed with code ${code}`);
                callback(false);
            }
        });
    };

    // Helper function to run build
    const runBuild = () => {
        addLog('subgraph', '🔨 Building subgraph...');
        const buildProc = spawn('npm', ['run', 'build'], {
            cwd: subgraphPath,
            shell: true,
            env: { ...process.env, FORCE_COLOR: '0' }
        });

        let hasError = false;
        let errorOutput = '';

        buildProc.stdout.on('data', (data) => {
            const lines = data.toString().split('\n').filter(l => l.trim());
            lines.forEach(line => {
                addLog('subgraph', line);
                // Detect common errors
                if (line.includes('AssemblyScript compiler has crashed') ||
                    line.includes('Failed to compile') ||
                    line.includes('assertion failed')) {
                    hasError = true;
                    errorOutput += line + '\n';
                }
            });
        });

        buildProc.stderr.on('data', (data) => {
            const lines = data.toString().split('\n').filter(l => l.trim());
            lines.forEach(line => {
                addLog('subgraph', line);
                errorOutput += line + '\n';
            });
        });

        buildProc.on('close', (code) => {
            if (code === 0) {
                addLog('subgraph', '✅ Subgraph built successfully!');
                addLog('subgraph', 'ℹ️ Ready for deployment to Graph node');
            } else {
                addLog('subgraph', `❌ Build failed with code ${code}`);

                // Check if error might be fixed by regenerating code
                if (errorOutput.includes('generated') || errorOutput.includes('schema')) {
                    addLog('subgraph', '🔄 Attempting automatic fix: regenerating code...');
                    runCodegen((success) => {
                        if (success) {
                            addLog('subgraph', '🔄 Retrying build after code generation...');
                            // Retry build once
                            setTimeout(() => runBuild(), 1000);
                        } else {
                            addLog('subgraph', '❌ Automatic fix failed. Please check the errors above.');
                        }
                    });
                } else {
                    addLog('subgraph', '❌ Build failed. Check the logs for details.');
                    addLog('subgraph', 'ℹ️ Tip: The issue might be in src/*.ts files');
                }
            }
            processes.subgraph = null;
        });

        processes.subgraph = buildProc;
    };

    // Start with code generation, then build
    runCodegen((success) => {
        if (success) {
            runBuild();
        } else {
            addLog('subgraph', '❌ Cannot proceed with build due to codegen failure');
            processes.subgraph = null;
        }
    });

    res.json({ success: true, message: 'Subgraph build process started' });
});

// Stop services
app.post('/api/stop/:service', (req, res) => {
    const service = req.params.service;

    if (!processes[service]) {
        return res.json({ success: false, message: `${service} is not running` });
    }

    addLog(service, '🛑 Stopping service...');

    killProcessTree(processes[service].pid);
    processes[service] = null;

    res.json({ success: true, message: `${service} stopped` });
});

// Get status
app.get('/api/status', (req, res) => {
    res.json({
        blockchain: !!processes.blockchain,
        backend: !!processes.backend,
        frontend: !!processes.frontend,
        subgraph: !!processes.subgraph
    });
});

// Get logs
app.get('/api/logs/:service', (req, res) => {
    const service = req.params.service;
    res.json({ logs: logs[service] || [] });
});

// Clear logs
app.post('/api/logs/:service/clear', (req, res) => {
    const service = req.params.service;
    logs[service] = [];
    res.json({ success: true });
});

// Start all services in sequence
app.post('/api/start-all', async (req, res) => {
    res.json({ success: true, message: 'Starting all services in sequence...' });

    // Note: Actual implementation would need to wait for each service to be ready
    // This is a simplified version
});

// Stop all services
app.post('/api/stop-all', (req, res) => {
    Object.keys(processes).forEach(service => {
        if (processes[service]) {
            addLog(service, '🛑 Stopping service...');
            killProcessTree(processes[service].pid);
            processes[service] = null;
        }
    });

    res.json({ success: true, message: 'All services stopped' });
});

// Cleanup on exit
process.on('exit', () => {
    Object.values(processes).forEach(proc => {
        if (proc) {
            killProcessTree(proc.pid);
        }
    });
});

process.on('SIGINT', () => {
    console.log('\nShutting down launcher...');
    Object.values(processes).forEach(proc => {
        if (proc) {
            killProcessTree(proc.pid);
        }
    });
    process.exit();
});

app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║        🚀 Biometric Web ID - Control Panel 🚀             ║
║                                                            ║
║  Launcher Server Running on:                              ║
║  http://localhost:${PORT}                                    ║
║                                                            ║
║  Open this URL in your browser to control all services    ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
  `);
});
