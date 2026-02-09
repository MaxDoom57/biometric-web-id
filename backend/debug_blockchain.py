from web3 import Web3
import json

# Connect to Hardhat
w3 = Web3(Web3.HTTPProvider("http://127.0.0.1:8545"))

# Addresses (Must match deployment)
ACTIVITY_ADDRESS = "0x0DCd1Bf9A1b36cE34237eEaFef220932846BCD82"

# ABI
with open("../blockchain/artifacts/contracts/ActivityLog.sol/ActivityLog.json", "r") as f:
    artifact = json.load(f)
    abi = artifact["abi"]

# Contract
contract = w3.eth.contract(address=ACTIVITY_ADDRESS, abi=abi)

print(f"Connected to blockchain: {w3.is_connected()}")
print(f"Contract address: {ACTIVITY_ADDRESS}")

# Get all events
try:
    # Try getting past events (Fix: from_block)
    events = contract.events.Activity.create_filter(from_block=0).get_all_entries()
    print(f"Total Events Found: {len(events)}")
    
    for e in events:
        print("--- Event ---")
        print(f"Action: {e.args.action}")
        print(f"DID: {e.args.did}")
        print(f"Time: {e.args.timestamp}")

    # Try creating a test event manually
    print("\nAttempting to write test event...")
    # Requires a funded account. Hardhat node usually has accounts[0] unlocked.
    w3.eth.default_account = w3.eth.accounts[0]
    tx_hash = contract.functions.logActivity("did:test:123", "DEBUG_TEST").transact()
    print(f"Test Write TX: {tx_hash.hex()}")
    
except Exception as e:
    print(f"Error: {e}")
