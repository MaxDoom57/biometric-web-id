# 🎮 Control Panel - Quick Start Guide

## What is This?

A **beautiful web-based control panel** that lets you run all Biometric Web ID services (Frontend, Backend, Blockchain, Subgraph) **without typing any commands**! 

Just click buttons to start/stop services and monitor everything in real-time.

---

## 🚀 How to Use

### Option 1: Double-Click (Easiest)
1. Double-click `START_CONTROL_PANEL.bat` in the project root
2. Your browser will automatically open to http://localhost:3333
3. Click the buttons to control your services!

### Option 2: Manual Start
1. Open PowerShell/Terminal
2. Navigate to the launcher folder:
   ```powershell
   cd launcher
   ```
3. Start the control panel:
   ```powershell
   npm start
   ```
4. Open your browser to: http://localhost:3333

---

## 🎯 Using the Control Panel

### Starting All Services (Recommended)
1. Click the **"Start All"** button in the header
2. Wait about 10-15 seconds for everything to start
3. Open http://localhost:5173 to use the app

### Starting Services Individually
1. **Blockchain** → Click "Start Node" → Wait for "Started HTTP and WebSocket"
2. **Blockchain** → Click "Deploy Contracts" → Wait for deployment
3. **Backend** → Click "Start Server" → Wait for "Uvicorn running"
4. **Frontend** → Click "Start Dev Server" → Wait for "Local: http://localhost:5173"

### Monitoring
- **Status Badges**: Green = Running, Gray = Stopped
- **Live Logs**: Scroll through real-time logs for each service
- **Auto-Refresh**: Status updates every 2 seconds automatically

### Stopping Services
- Click **"Stop"** button on individual service cards
- Or click **"Stop All"** in the header to stop everything

---

## 📊 Service Details

| Service | Port | Purpose | Access |
|---------|------|---------|--------|
| **Blockchain** | 8545 | Local Ethereum node | N/A |
| **Backend** | 8000 | FastAPI server | [API Docs](http://localhost:8000/docs) |
| **Frontend** | 5173 | React application | [App](http://localhost:5173) |
| **Subgraph** | - | The Graph indexing | Build only |

---

## ✨ Features

✅ **One-Click Management** - Start/stop all services with single click  
✅ **Real-Time Monitoring** - Live status and logs  
✅ **Beautiful UI** - Modern dark theme with animations  
✅ **Smart Controls** - Prevents duplicate starts, handles errors  
✅ **No Code Changes** - Doesn't modify any existing files  
✅ **Toast Notifications** - Visual feedback for all actions  

---

## 🔧 Troubleshooting

### Control Panel Won't Start
- Make sure you ran `npm install` in the launcher folder
- Check if port 3333 is available
- Ensure Node.js is installed

### Service Won't Start
- Check the logs in the control panel
- Make sure prerequisites are installed (Python, Node.js, etc.)
- Verify ports are not in use by other programs

### Page Won't Load
- Clear browser cache
- Try a different browser
- Check if the control panel server is running

---

## 📁 Project Structure

```
biometric-web-id/
├── START_CONTROL_PANEL.bat  ← Double-click this!
├── launcher/
│   ├── server.js            ← Control panel server
│   ├── package.json
│   └── public/
│       ├── index.html       ← Beautiful UI
│       ├── styles.css       ← Modern styling
│       └── app.js           ← Frontend logic
├── frontend/                ← React app
├── backend/                 ← FastAPI server
├── blockchain/              ← Hardhat node
└── subgraph/                ← The Graph
```

---

## 🎨 Screenshots

The control panel features:
- 🎴 **Service Cards** - Each service has its own card with status, controls, and logs
- 📊 **Live Logs** - Real-time streaming logs with auto-scroll
- 🎯 **Quick Actions** - Start All, Stop All, Deploy Contracts
- 📱 **Responsive** - Works on desktop, tablet, and mobile
- 🌙 **Dark Theme** - Easy on the eyes with gradient accents

---

## 💡 Tips

- **First Time Setup**: Click "Start All" and wait for all services to initialize
- **Development**: Keep the control panel open in a separate browser tab
- **Debugging**: Check the logs in real-time to see what's happening
- **Shutdown**: Always use "Stop All" before closing to clean up processes

---

## 🆘 Need Help?

1. Check the logs in the control panel for error messages
2. Refer to the main [RUN_INSTRUCTIONS.md](../RUN_INSTRUCTIONS.md) for manual setup
3. Ensure all prerequisites are installed (Node.js, Python, MetaMask)

---

**Made with ❤️ to make your development easier!**
