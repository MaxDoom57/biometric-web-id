# 🚀 Quick Start Guide - Biometric Web ID

## ✅ Prerequisites

Before running the application, ensure you have:

- ✅ **Node.js** (v16 or higher)
- ✅ **Python** (v3.8 or higher)
- ✅ **npm** (comes with Node.js)
- ✅ **pip** (comes with Python)

---

## 🎯 Quick Start (Recommended)

### **Option 1: One-Click Startup** ⭐ EASIEST

Double-click the startup script:

```
START_ALL_SERVICES.bat
```

This will:
1. ✅ Start the blockchain (Hardhat Node)
2. ✅ Deploy smart contracts
3. ✅ Start the backend (FastAPI)
4. ✅ Start the frontend (Vite)
5. ✅ Open the application in your browser

**That's it!** The application will open at `http://localhost:5173`

---

### **Option 2: Control Panel** (Advanced)

For more control over individual services:

1. **Start the Control Panel:**
   ```
   START_CONTROL_PANEL.bat
   ```

2. **Open in browser:** `http://localhost:3333`

3. **Click "Start All"** button

4. **Access the app:** `http://localhost:5173`

---

## 🛑 Stopping Services

### **Quick Stop:**

Double-click:
```
STOP_ALL_SERVICES.bat
```

This will cleanly stop all running services.

---

## 📋 Manual Startup (For Developers)

If you prefer to start services manually:

### **Step 1: Start Blockchain**
```bash
cd blockchain
npx hardhat node
```
Wait for: `Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545`

### **Step 2: Deploy Contracts** (New Terminal)
```bash
cd blockchain
npx hardhat run scripts/deploy.js --network localhost
```
Wait for contract addresses to be displayed.

### **Step 3: Start Backend** (New Terminal)
```bash
cd backend
uvicorn main:app --reload --port 8000
```
Wait for: `Application startup complete`

### **Step 4: Start Frontend** (New Terminal)
```bash
cd frontend
npm run dev
```
Wait for: `Local: http://localhost:5173/`

### **Step 5: Open Application**
Navigate to: `http://localhost:5173`

---

## 🌐 Service URLs

| Service | URL | Purpose |
|---------|-----|---------|
| **Frontend** | http://localhost:5173 | Main application |
| **Backend API** | http://localhost:8000/docs | API documentation |
| **Blockchain** | http://localhost:8545 | Hardhat node RPC |
| **Control Panel** | http://localhost:3333 | Service management |

---

## ✅ Verification

After starting, verify all services are running:

1. **Blockchain:** Check terminal shows account list
2. **Backend:** Visit http://localhost:8000/docs (should show API docs)
3. **Frontend:** Visit http://localhost:5173 (should show login/register page)

---

## 🔧 Troubleshooting

### **Port Already in Use**

If you see "port already in use" errors:

1. Run `STOP_ALL_SERVICES.bat`
2. Wait 5 seconds
3. Run `START_ALL_SERVICES.bat` again

### **Frontend Not Loading**

If the frontend shows errors:

```bash
cd frontend
rm -r -fo node_modules/.vite
npm run dev
```

### **Backend Errors**

If the backend fails to start:

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### **Blockchain Connection Failed**

Make sure the blockchain is running first:
```bash
cd blockchain
npx hardhat node
```

---

## 📝 First Time Setup

If this is your first time running the application:

### **1. Install Dependencies**

**Frontend:**
```bash
cd frontend
npm install
```

**Backend:**
```bash
cd backend
pip install -r requirements.txt
```

**Blockchain:**
```bash
cd blockchain
npm install
```

**Control Panel:**
```bash
cd launcher
npm install
```

### **2. Run the Application**

After installing dependencies, use:
```
START_ALL_SERVICES.bat
```

---

## 🎨 Recent Fixes Applied

✅ **Private Key Format Error** - Fixed ES256KSigner issue  
✅ **Vite HMR Configuration** - Fixed WebSocket connection errors  
✅ **Service Worker** - Properly configured for development  
✅ **Module Loading** - Optimized Apollo Client and dependencies  

---

## 📚 Additional Documentation

- **`IMPLEMENTATION_GUIDE.md`** - Professional improvements guide
- **`PROFESSIONAL_FIXES_PLAN.md`** - Complete fix plan
- **`CONTROL_PANEL_GUIDE.md`** - Control panel usage
- **`RUN_INSTRUCTIONS.md`** - Detailed manual instructions

---

## 🆘 Getting Help

If you encounter issues:

1. Check the console logs in each terminal
2. Verify all prerequisites are installed
3. Try stopping and restarting services
4. Check the troubleshooting section above
5. Review error messages in browser console (F12)

---

## 🎯 Quick Reference

**Start Everything:**
```
START_ALL_SERVICES.bat
```

**Stop Everything:**
```
STOP_ALL_SERVICES.bat
```

**Control Panel:**
```
START_CONTROL_PANEL.bat
```

**Application URL:**
```
http://localhost:5173
```

---

**That's it! You're ready to use the Biometric Web ID application!** 🎉
