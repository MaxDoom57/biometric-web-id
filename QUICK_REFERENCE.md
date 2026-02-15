# Quick Reference Guide

## Common Commands

### Blockchain (Hardhat)

```bash
# Start local blockchain
npx hardhat node

# Deploy contracts
npx hardhat run scripts/deploy.js --network localhost

# Run tests
npx hardhat test

# Compile contracts
npx hardhat compile

# Clean artifacts
npx hardhat clean
```

### Frontend (React + Vite)

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

### Subgraph (The Graph)

```bash
# Install dependencies
npm install

# Generate types
npm run codegen

# Build subgraph
npm run build

# Create subgraph (local)
npm run create-local

# Deploy subgraph (local)
npm run deploy-local

# Remove subgraph (local)
npm run remove-local
```

### Docker (Graph Node)

```bash
# Start Graph Node
cd graph-node/docker
docker-compose up

# Start in background
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f

# Restart services
docker-compose restart
```

## Service URLs

### Development

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost:5173 | React application |
| **Blockchain** | http://localhost:8545 | Hardhat node RPC |
| **Graph Node** | http://localhost:8020 | Graph indexing node |
| **GraphQL** | http://localhost:8000 | GraphQL endpoint |
| **IPFS** | http://localhost:5001 | IPFS node |
| **PostgreSQL** | localhost:5432 | Graph database |

### GraphQL Playground

```
http://localhost:8000/subgraphs/name/biometric-web-id
```

## Quick Setup

### First Time Setup

```bash
# 1. Clone repository
git clone <repository-url>
cd biometric-web-id

# 2. Install blockchain dependencies
cd blockchain
npm install

# 3. Install frontend dependencies
cd ../frontend
npm install

# 4. Install subgraph dependencies
cd ../subgraph
npm install

# 5. Create environment file
cd ../frontend
cp .env.example .env
# Edit .env with your configuration
```

### Start All Services

```bash
# Terminal 1: Start blockchain
cd blockchain
npx hardhat node

# Terminal 2: Deploy contracts
cd blockchain
npx hardhat run scripts/deploy.js --network localhost

# Terminal 3: Start Graph Node
cd graph-node/docker
docker-compose up

# Terminal 4: Deploy subgraph
cd subgraph
npm run codegen
npm run build
npm run create-local
npm run deploy-local

# Terminal 5: Start frontend
cd frontend
npm run dev
```

## Environment Variables

### Frontend (.env)

```bash
# Blockchain
VITE_CHAIN_ID=31337
VITE_RPC_URL=http://localhost:8545

# Contracts (update after deployment)
VITE_DID_REGISTRY_ADDRESS=0x...
VITE_CONSENT_REGISTRY_ADDRESS=0x...
VITE_ACTIVITY_LOG_ADDRESS=0x...

# The Graph
VITE_SUBGRAPH_URL=http://localhost:8000/subgraphs/name/biometric-web-id

# IPFS
VITE_PINATA_API_KEY=your_key
VITE_PINATA_API_SECRET=your_secret
VITE_WEB3_STORAGE_TOKEN=your_token
```

## Testing

### Test Blockchain

```bash
cd blockchain
npx hardhat test
```

### Test Frontend

```bash
cd frontend
npm run test
```

### Test Subgraph Queries

Visit GraphQL playground and run:

```graphql
{
  globalStats(id: "global") {
    totalDIDs
    totalConsents
    activeConsents
  }
}
```

## Troubleshooting

### "Port already in use"

```bash
# Find process using port
netstat -ano | findstr :8545
netstat -ano | findstr :5173

# Kill process (Windows)
taskkill /PID <PID> /F

# Kill process (Linux/Mac)
kill -9 <PID>
```

### "Cannot connect to blockchain"

```bash
# Ensure Hardhat node is running
cd blockchain
npx hardhat node

# Check RPC URL in .env
VITE_RPC_URL=http://localhost:8545
```

### "Subgraph not syncing"

```bash
# Check Graph Node logs
docker logs docker_graph-node_1 -f

# Restart Graph Node
cd graph-node/docker
docker-compose restart

# Redeploy subgraph
cd subgraph
npm run deploy-local
```

### "IPFS upload failed"

```bash
# Check API keys in .env
VITE_PINATA_API_KEY=...
VITE_PINATA_API_SECRET=...

# Test connectivity
curl https://api.pinata.cloud/data/testAuthentication \
  -H "pinata_api_key: YOUR_KEY" \
  -H "pinata_secret_api_key: YOUR_SECRET"
```

## Git Workflow

```bash
# Create feature branch
git checkout -b feature/your-feature

# Stage changes
git add .

# Commit changes
git commit -m "feat: your feature description"

# Push to remote
git push origin feature/your-feature

# Create pull request
# (Use GitHub/GitLab UI)
```

## Production Deployment

### Frontend (Vercel/Netlify)

```bash
# Build
npm run build

# Deploy
# Follow platform-specific instructions
```

### Subgraph (The Graph Studio)

```bash
# Authenticate
graph auth --studio <DEPLOY_KEY>

# Deploy
graph deploy --studio biometric-web-id
```

### Contracts (Testnet/Mainnet)

```bash
# Deploy to testnet
npx hardhat run scripts/deploy.js --network sepolia

# Verify contracts
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
```

## Performance Monitoring

### Check Query Performance

```javascript
// In browser console
const start = performance.now();
await apolloClient.query({ query: GET_DIDS });
const end = performance.now();
console.log(`Query time: ${end - start}ms`);
```

### Check Indexing Status

```graphql
{
  _meta {
    block {
      number
      hash
    }
    hasIndexingErrors
  }
}
```

## Useful Links

- **Hardhat**: https://hardhat.org/docs
- **The Graph**: https://thegraph.com/docs
- **Wagmi**: https://wagmi.sh
- **RainbowKit**: https://rainbowkit.com
- **Pinata**: https://pinata.cloud/documentation
- **Web3.Storage**: https://web3.storage/docs

---

**Quick Start**: Run all services → Deploy contracts → Deploy subgraph → Start frontend  
**Status**: Ready for Development ✅
