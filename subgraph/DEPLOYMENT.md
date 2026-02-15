# The Graph Deployment Guide

## Prerequisites

1. **Install Graph CLI**:
```bash
npm install -g @graphprotocol/graph-cli
```

2. **Start Local Graph Node** (Docker):
```bash
# Clone graph-node
git clone https://github.com/graphprotocol/graph-node
cd graph-node/docker

# Start services
docker-compose up
```

This starts:
- Graph Node (port 8020)
- IPFS (port 5001)
- PostgreSQL (port 5432)
- GraphQL endpoint (port 8000)

## Deployment Steps

### 1. Prepare Contract ABIs

```bash
# Copy contract ABIs from blockchain/artifacts
cd subgraph
mkdir -p abis

# Copy ABIs
cp ../blockchain/artifacts/contracts/DIDRegistry.sol/DIDRegistry.json abis/
cp ../blockchain/artifacts/contracts/ConsentRegistry.sol/ConsentRegistry.json abis/
cp ../blockchain/artifacts/contracts/ActivityLog.sol/ActivityLog.json abis/
```

### 2. Update Contract Addresses

Edit `subgraph.yaml` and update contract addresses:

```yaml
# DIDRegistry
source:
  address: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"

# ConsentRegistry
source:
  address: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"

# ActivityLog
source:
  address: "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9"
```

### 3. Generate Code

```bash
cd subgraph
npm install
npm run codegen
```

This generates TypeScript types from your schema and ABIs.

### 4. Build Subgraph

```bash
npm run build
```

This compiles AssemblyScript to WebAssembly.

### 5. Create Subgraph

```bash
npm run create-local
```

### 6. Deploy Subgraph

```bash
npm run deploy-local
```

### 7. Verify Deployment

Visit GraphQL playground:
```
http://localhost:8000/subgraphs/name/biometric-web-id
```

## Testing Queries

### Query DIDs

```graphql
{
  dids(first: 10) {
    id
    owner
    registered
    registeredAt
    profileCID
    totalConsents
    activeConsents
  }
}
```

### Query Consents

```graphql
{
  consents(where: { isActive: true }, first: 10) {
    id
    user {
      id
    }
    verifier
    fields
    purpose
    grantedAt
    expiresAt
  }
}
```

### Query Activities

```graphql
{
  activityLogs(first: 20, orderBy: timestamp, orderDirection: desc) {
    id
    user
    action
    timestamp
    metadata
  }
}
```

### Query Global Stats

```graphql
{
  globalStats(id: "global") {
    totalDIDs
    totalConsents
    activeConsents
    totalProfiles
    totalActivities
  }
}
```

## Troubleshooting

### "Failed to connect to Graph Node"

**Solution**: Ensure Docker containers are running:
```bash
docker ps
# Should show graph-node, ipfs, postgres
```

### "Contract not found"

**Solution**: Verify contract addresses in `subgraph.yaml` match deployed contracts.

### "Indexing failed"

**Solution**: Check Graph Node logs:
```bash
docker logs docker_graph-node_1 -f
```

### "Schema validation error"

**Solution**: Run codegen again:
```bash
npm run codegen
```

## Production Deployment

### The Graph Studio

1. **Create Account**: https://thegraph.com/studio/

2. **Create Subgraph**:
```bash
graph init --studio biometric-web-id
```

3. **Authenticate**:
```bash
graph auth --studio <DEPLOY_KEY>
```

4. **Deploy**:
```bash
graph deploy --studio biometric-web-id
```

### Hosted Service (Deprecated)

The Graph Hosted Service is being sunset. Use The Graph Studio instead.

## Frontend Integration

Update `.env`:
```bash
VITE_SUBGRAPH_URL=http://localhost:8000/subgraphs/name/biometric-web-id
```

For production:
```bash
VITE_SUBGRAPH_URL=https://api.studio.thegraph.com/query/<SUBGRAPH_ID>/biometric-web-id/v1.0.0
```

## Monitoring

### Indexing Status

```graphql
{
  _meta {
    block {
      number
      hash
    }
    deployment
    hasIndexingErrors
  }
}
```

### Health Check

```bash
curl http://localhost:8030/graphql -X POST -d '{"query": "{indexingStatusForCurrentVersion(subgraphName: \"biometric-web-id\") { synced health fatalError { message } }}"}'
```

## Performance Tips

1. **Use Pagination**: Always use `first` and `skip` for large datasets
2. **Filter Early**: Use `where` clauses to reduce data
3. **Limit Fields**: Only query fields you need
4. **Cache Results**: Use Apollo Client cache
5. **Monitor Queries**: Check query performance in playground

## Updating Subgraph

1. **Update Schema**: Modify `schema.graphql`
2. **Update Mappings**: Modify `src/*.ts`
3. **Increment Version**: Update `package.json`
4. **Redeploy**:
```bash
npm run codegen
npm run build
npm run deploy-local
```

## Backup & Recovery

### Export Data

```bash
# Export PostgreSQL database
docker exec docker_postgres_1 pg_dump -U graph-node graph-node > backup.sql
```

### Restore Data

```bash
# Restore PostgreSQL database
docker exec -i docker_postgres_1 psql -U graph-node graph-node < backup.sql
```

---

**Last Updated**: 2026-02-10
**Version**: 1.0.0
**Status**: Ready for Deployment ✅
