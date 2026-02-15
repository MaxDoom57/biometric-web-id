# How to Run the Biometric Web ID System

## 🚀 **Option 1: Control Panel (Recommended)**
The easiest way to start everything is using the new Launcher which manages all services for you.

1. **Double-click** `START_CONTROL_PANEL.bat` in the project root.
2. A browser window will open at **[http://localhost:3333](http://localhost:3333)**.
3. Click the **"Start All Services"** button.
4. Access your app at **[http://localhost:5173](http://localhost:5173)**.

---

## 🛠️ **Option 2: Manual Start (Advanced)**
Follow these steps if you prefer to run services individually in separate terminals.

## Prerequisites
- Node.js & npm
- Python 3.8+
- MetaMask (Browser Extension) configured for Localhost:8545

## 1. Start Blockchain (Terminal 1)
Start the local Hardhat network. This mimics the Ethereum blockchain.
```powershell
cd blockchain
npx hardhat node
```
*Keep this terminal running.*

## 2. Deploy Contracts (Terminal 2)
Deploy the smart contracts to your local node.
```powershell
cd blockchain
npx hardhat run scripts/deploy.js --network localhost
```
**Important:**
- Copy the **Contract Addresses** from the output.
- Update `backend/main.py` (lines ~90) and `frontend/src/config/wagmi.js` if they differ from the defaults.
- Default expected: `DIDRegistry` at `0x5FbDB...`.

## 3. Start Backend (Terminal 2 or 3)
Start the Python FastAPI server.
```powershell
cd backend
# Activate virtualenv if you have one (optional but recommended)
# .\venv\Scripts\activate
uvicorn main:app --reload --port 8000
```
- API Docs: [http://localhost:8000/docs](http://localhost:8000/docs)

## 4. Start Frontend (Terminal 3 or 4)
Start the React application.
```powershell
cd frontend
npm run dev
```
- App URL: [http://localhost:5173](http://localhost:5173)

## 5. Usage
1.  Open **[http://localhost:5173](http://localhost:5173)**.
2.  **Connect Wallet** (Metamask). switch to **Localhost 8545**.
3.  **Register**: Create a DID.
4.  **Profile**: Upload encrypted data to IPFS.
5.  **Consents**: Grant minimal access to verifiers.
6.  **Offline**: Test offline proof generation (disconnect wifi/simulated).
