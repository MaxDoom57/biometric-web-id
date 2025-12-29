from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from web3 import Web3
import json

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

w3 = Web3(Web3.HTTPProvider("http://127.0.0.1:8545"))
w3.eth.default_account = w3.eth.accounts[0]

with open("../blockchain/artifacts/contracts/DIDRegistry.sol/DIDRegistry.json") as f:
    did_json = json.load(f)

with open("../blockchain/artifacts/contracts/ConsentRegistry.sol/ConsentRegistry.json") as f:
    consent_json = json.load(f)

DID_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3"
CONSENT_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"

did_contract = w3.eth.contract(
    address=DID_ADDRESS,
    abi=did_json["abi"]
)

consent_contract = w3.eth.contract(
    address=CONSENT_ADDRESS,
    abi=consent_json["abi"]
)

class RegisterRequest(BaseModel):
    did: str

class LoginRequest(BaseModel):
    did: str

@app.post("/register")
def register_user(data: RegisterRequest):
    tx = did_contract.functions.registerDID(data.did).transact()
    w3.eth.wait_for_transaction_receipt(tx)

    return {"message": "DID registered"}

@app.post("/grant-consent")
def grant_consent(data: RegisterRequest):
    # For prototype simplification, we assume the backend (Account 0)
    # is acting on behalf of the user, granting consent to Account 1 (Verifier).
    # In a real app, this would be signed by the user's wallet.
    verifier = w3.eth.accounts[1]

    tx = consent_contract.functions.grantConsent(
        data.did, verifier
    ).transact()

    w3.eth.wait_for_transaction_receipt(tx)

    return {"message": "Consent granted"}

@app.post("/login")
def login_user(data: LoginRequest):
    try:
        print(f"Login attempt for DID: {data.did}")
        verifier = w3.eth.accounts[1]
        print(f"Verifier address: {verifier}")

        is_registered = did_contract.functions.isRegistered(data.did).call()
        print(f"Is Registered: {is_registered}")
        
        # Check if consent exists
        has_consent = consent_contract.functions.hasConsent(
            data.did, verifier
        ).call()
        print(f"Has Consent: {has_consent}")

        if is_registered and has_consent:
            return {
                "status": "success",
                "message": "Login successful (Verified + Consented)"
            }
        elif not is_registered:
            return {
                "status": "failed",
                "message": "DID not registered"
            }
        else:
            return {
                "status": "failed",
                "message": "Access denied (Consent missing)"
            }
    except Exception as e:
        print(f"LOGIN ERROR: {e}")
        import traceback
        traceback.print_exc()
        return {
            "status": "error",
            "message": str(e)
        }
