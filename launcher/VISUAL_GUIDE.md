# 🎮 Control Panel - Visual Guide

## 🖥️ Control Panel Interface Preview

```
╔════════════════════════════════════════════════════════════════════════════╗
║                                                                            ║
║  🔐  Biometric Web ID                    [▶️ Start All] [⏹️ Stop All] [🔄]  ║
║      Control Panel                                                         ║
║                                                                            ║
╚════════════════════════════════════════════════════════════════════════════╝

┌─────────────────────────────┐  ┌─────────────────────────────┐
│ ⛓️  Blockchain              │  │ ⚙️  Backend                 │
│     Hardhat Local Node      │  │     FastAPI Server          │
│                             │  │                             │
│ Status: ● Running           │  │ Status: ● Running           │
│                             │  │                             │
│ Port: 8545                  │  │ Port: 8000                  │
│ Network: localhost          │  │ API Docs: Open →            │
│                             │  │                             │
│ [▶️ Start Node]             │  │ [▶️ Start Server]           │
│ [📜 Deploy Contracts]       │  │ [⏹️ Stop]                   │
│ [⏹️ Stop]                   │  │                             │
│                             │  │                             │
│ 📋 Logs            [🗑️]     │  │ 📋 Logs            [🗑️]     │
│ ┌─────────────────────────┐ │  │ ┌─────────────────────────┐ │
│ │ Started HTTP server at  │ │  │ │ INFO: Uvicorn running   │ │
│ │ http://127.0.0.1:8545   │ │  │ │ on http://0.0.0.0:8000  │ │
│ │ Account #0: 0xf39Fd...  │ │  │ │ [REGISTER] Request for  │ │
│ │ Private Key: 0xac0...   │ │  │ │ user: alice             │ │
│ │ ✅ Contracts deployed   │ │  │ │ [LOGIN] DID Verified.   │ │
│ └─────────────────────────┘ │  │ └─────────────────────────┘ │
└─────────────────────────────┘  └─────────────────────────────┘

┌─────────────────────────────┐  ┌─────────────────────────────┐
│ 🖥️  Frontend                │  │ 📊 Subgraph                 │
│     React + Vite            │  │     The Graph               │
│                             │  │                             │
│ Status: ● Running           │  │ Status: ○ Stopped           │
│                             │  │                             │
│ Port: 5173                  │  │ GraphQL: 8000               │
│ App URL: Open →             │  │ Status: Build Only          │
│                             │  │                             │
│ [▶️ Start Dev Server]       │  │ [🔨 Build Subgraph]         │
│ [⏹️ Stop]                   │  │ [⏹️ Stop]                   │
│                             │  │                             │
│ 📋 Logs            [🗑️]     │  │ 📋 Logs            [🗑️]     │
│ ┌─────────────────────────┐ │  │ ┌─────────────────────────┐ │
│ │ VITE v7.2.4 ready in    │ │  │ │ No logs yet...          │ │
│ │ 1234 ms                 │ │  │ │                         │ │
│ │ ➜ Local: http://local   │ │  │ │                         │ │
│ │   host:5173             │ │  │ │                         │ │
│ │ ✅ HMR enabled          │ │  │ │                         │ │
│ └─────────────────────────┘ │  │ └─────────────────────────┘ │
└─────────────────────────────┘  └─────────────────────────────┘

╔════════════════════════════════════════════════════════════════════════════╗
║                         🚀 Quick Start Guide                               ║
╚════════════════════════════════════════════════════════════════════════════╝

┌───┐  Start Blockchain          ┌───┐  Deploy Contracts
│ 1 │  Click "Start Node" on     │ 2 │  Once blockchain is running,
└───┘  Blockchain card            └───┘  click "Deploy Contracts"

┌───┐  Start Backend             ┌───┐  Start Frontend
│ 3 │  Click "Start Server" on   │ 4 │  Click "Start Dev Server"
└───┘  Backend card               └───┘  on Frontend card

┌───┐  Access Application
│ 5 │  Open http://localhost:5173 in your browser
└───┘
```

---

## 🎯 Button Guide

### Header Buttons
- **▶️ Start All** - Starts all services in the correct order (blockchain → deploy → backend → frontend)
- **⏹️ Stop All** - Stops all running services gracefully
- **🔄 Refresh** - Manually refresh status and logs

### Service Card Buttons
- **▶️ Start** - Start the specific service
- **⏹️ Stop** - Stop the specific service
- **📜 Deploy Contracts** - Deploy smart contracts (blockchain only)
- **🔨 Build Subgraph** - Build the subgraph (subgraph only)
- **🗑️ Clear Logs** - Clear the log output for that service

---

## 📊 Status Indicators

```
● Running    - Green dot, service is active
○ Stopped    - Gray dot, service is inactive
```

---

## 🎨 Color Coding

```
🟢 Green    - Success, running, positive actions
🔴 Red      - Stop, danger, errors
🔵 Blue     - Primary actions, information
⚫ Gray     - Secondary actions, inactive states
🟣 Purple   - Accents, highlights, branding
```

---

## 📱 Responsive Layout

### Desktop (1400px+)
```
┌─────────────────────────────────────────┐
│  Header with all buttons                │
├──────────────┬──────────────────────────┤
│  Blockchain  │  Backend                 │
├──────────────┼──────────────────────────┤
│  Frontend    │  Subgraph                │
├──────────────┴──────────────────────────┤
│  Quick Start Guide                      │
└─────────────────────────────────────────┘
```

### Tablet (768px - 1400px)
```
┌─────────────────────────────────────────┐
│  Header (stacked buttons)               │
├─────────────────────────────────────────┤
│  Blockchain                             │
├─────────────────────────────────────────┤
│  Backend                                │
├─────────────────────────────────────────┤
│  Frontend                               │
├─────────────────────────────────────────┤
│  Subgraph                               │
├─────────────────────────────────────────┤
│  Quick Start Guide                      │
└─────────────────────────────────────────┘
```

---

## 🔔 Toast Notifications

Toast notifications appear in the bottom-right corner:

```
                                    ┌─────────────────────────┐
                                    │ ✅ Backend started      │
                                    │    successfully!        │
                                    └─────────────────────────┘
```

Types:
- **Success** (Green border) - Action completed successfully
- **Error** (Red border) - Something went wrong
- **Info** (Blue border) - Informational message

---

## 🎬 Animation Effects

### On Page Load
- Header slides down from top
- Service cards fade in one by one (staggered)
- Guide section fades in last

### On Hover
- Cards lift up slightly (translateY)
- Buttons show ripple effect
- Links change color smoothly

### On Status Change
- Status dot blinks when running
- Card border changes color
- Smooth color transitions

---

## 🖱️ Interactive Elements

### Clickable
- All buttons
- Service links (API Docs, App URL)
- Clear logs buttons

### Scrollable
- Log output areas (200px height)
- Page content (if needed)

### Auto-updating
- Service status (every 2 seconds)
- Log output (every 2 seconds)
- Status indicators

---

## 📐 Layout Measurements

```
Container Max Width: 1400px
Card Padding: 1.5rem (24px)
Card Gap: 1.5rem (24px)
Border Radius: 1rem (16px)
Log Height: 200px
Button Height: ~40px
```

---

## 🎨 Color Palette

```css
Primary:     #6366f1 (Indigo)
Success:     #10b981 (Green)
Danger:      #ef4444 (Red)
Warning:     #f59e0b (Orange)
Secondary:   #64748b (Slate)

Background:  #0f172a (Dark Blue)
Card BG:     #1e293b (Lighter Dark)
Border:      #334155 (Gray)

Text:        #f1f5f9 (Light)
Text Muted:  #94a3b8 (Gray)
```

---

## 🚀 Workflow Diagram

```
User Opens Browser
       ↓
http://localhost:3333
       ↓
Control Panel Loads
       ↓
   ┌───────────────────┐
   │  User clicks      │
   │  "Start All"      │
   └────────┬──────────┘
            ↓
   ┌────────────────────┐
   │ 1. Start Blockchain│
   └────────┬───────────┘
            ↓ (wait 3s)
   ┌────────────────────┐
   │ 2. Deploy Contracts│
   └────────┬───────────┘
            ↓ (wait 2s)
   ┌────────────────────┐
   │ 3. Start Backend   │
   └────────┬───────────┘
            ↓ (wait 2s)
   ┌────────────────────┐
   │ 4. Start Frontend  │
   └────────┬───────────┘
            ↓
   ┌────────────────────┐
   │ All Services Ready!│
   └────────────────────┘
            ↓
User accesses app at
http://localhost:5173
```

---

## 🔄 Status Update Flow

```
Every 2 seconds:
   ↓
Fetch /api/status
   ↓
Get service states
   ↓
Update UI badges
   ↓
Fetch /api/logs/:service
   ↓
Update log displays
   ↓
Auto-scroll if needed
   ↓
Repeat...
```

---

**This visual guide helps you understand the control panel layout and functionality at a glance!**
