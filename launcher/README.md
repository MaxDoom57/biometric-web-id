# Biometric Web ID - Control Panel 🚀

A beautiful, modern web-based control panel to manage all Biometric Web ID services without using command line.

## Features

✨ **One-Click Service Management**
- Start/Stop all services with a single click
- Individual service control for fine-grained management
- Real-time status monitoring

📊 **Live Monitoring**
- Real-time service status indicators
- Live log streaming for all services
- Auto-refresh every 2 seconds

🎨 **Modern UI**
- Beautiful dark theme with gradient accents
- Smooth animations and transitions
- Fully responsive design
- Toast notifications for all actions

🔧 **Services Managed**
1. **Blockchain** - Hardhat local node (Port 8545)
2. **Backend** - FastAPI server (Port 8000)
3. **Frontend** - React + Vite dev server (Port 5173)
4. **Subgraph** - The Graph build tools

## Installation

1. Navigate to the launcher directory:
```powershell
cd launcher
```

2. Install dependencies:
```powershell
npm install
```

## Usage

1. Start the control panel:
```powershell
npm start
```

2. Open your browser and navigate to:
```
http://localhost:3333
```

3. Use the control panel to manage your services:
   - Click **"Start All"** to start all services in the correct order
   - Or start services individually as needed
   - Monitor logs in real-time
   - Click **"Stop All"** to stop all services

## Quick Start Guide

### Automated (Recommended)
1. Click the **"Start All"** button in the control panel
2. Wait for all services to start (about 10 seconds)
3. Open http://localhost:5173 to access the application

### Manual
1. Start **Blockchain** → Wait for "Started HTTP and WebSocket JSON-RPC server"
2. Click **Deploy Contracts** → Wait for deployment confirmation
3. Start **Backend** → Wait for "Uvicorn running on http://127.0.0.1:8000"
4. Start **Frontend** → Wait for "Local: http://localhost:5173"
5. Access the application at http://localhost:5173

## Service Details

### Blockchain (Hardhat Node)
- **Port**: 8545
- **Purpose**: Local Ethereum blockchain for development
- **Required**: Must be started first
- **Logs**: Shows account addresses, network info, and transactions

### Backend (FastAPI)
- **Port**: 8000
- **Purpose**: Python API server for biometric processing
- **API Docs**: http://localhost:8000/docs
- **Logs**: Shows API requests, database operations, and blockchain interactions

### Frontend (React + Vite)
- **Port**: 5173
- **Purpose**: User interface for the application
- **App URL**: http://localhost:5173
- **Logs**: Shows build status, hot reload events, and errors

### Subgraph (The Graph)
- **Purpose**: Blockchain data indexing
- **Note**: Requires Docker with Graph node running
- **Action**: Builds the subgraph for deployment

## Features in Detail

### Real-Time Status
- Green "Running" badge when service is active
- Gray "Stopped" badge when service is inactive
- Animated status indicators

### Live Logs
- Auto-scrolling log viewer
- Last 500 lines per service
- Clear logs button for each service
- Monospace font for easy reading

### Smart Controls
- Disabled buttons when service is already running/stopped
- Sequential startup for "Start All" feature
- Graceful shutdown with process tree termination

## Troubleshooting

### Control Panel Won't Start
- Ensure Node.js is installed
- Check if port 3333 is available
- Run `npm install` to install dependencies

### Service Won't Start
- Check the logs in the control panel
- Ensure all prerequisites are installed (Node.js, Python, etc.)
- Verify no other process is using the required ports

### Logs Not Updating
- Refresh the page
- Check browser console for errors
- Ensure the control panel server is running

## Technical Details

### Architecture
- **Backend**: Node.js + Express.js
- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Process Management**: Node.js child_process
- **Communication**: REST API

### API Endpoints
- `POST /api/start/:service` - Start a service
- `POST /api/stop/:service` - Stop a service
- `POST /api/deploy/contracts` - Deploy smart contracts
- `GET /api/status` - Get status of all services
- `GET /api/logs/:service` - Get logs for a service
- `POST /api/logs/:service/clear` - Clear logs
- `POST /api/start-all` - Start all services
- `POST /api/stop-all` - Stop all services

### File Structure
```
launcher/
├── server.js           # Express server & process management
├── package.json        # Dependencies
├── README.md          # This file
└── public/
    ├── index.html     # Control panel UI
    ├── styles.css     # Styling
    └── app.js         # Frontend logic
```

## Notes

- The control panel does **not** modify any existing project files
- All services run with the same configuration as manual startup
- Logs are stored in memory (cleared on restart)
- Process management uses Windows-specific commands (taskkill)

## License

MIT

---

Made with ❤️ for easier development workflow
