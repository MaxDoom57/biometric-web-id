from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from web3 import Web3
import json

from database import SessionLocal
from models import User
from security import (
    hash_password,
    verify_password,
    encrypt_profile,
    decrypt_profile
)

app = FastAPI()

# -----------------------------
# Database
# -----------------------------
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# -----------------------------
# Blockchain
# -----------------------------
w3 = Web3(Web3.HTTPProvider("http://127.0.0.1:8545"))
w3.eth.default_account = w3.eth.accounts[0]

def load_contract(path, address):
    with open(path) as f:
        abi = json.load(f)["abi"]
    return w3.eth.contract(address=address, abi=abi)

DID_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"
CONSENT_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
ACTIVITY_ADDRESS = "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9"

did_contract = load_contract(
    "../blockchain/artifacts/contracts/DIDRegistry.sol/DIDRegistry.json",
    DID_ADDRESS
)

activity_contract = load_contract(
    "../blockchain/artifacts/contracts/ActivityLog.sol/ActivityLog.json",
    ACTIVITY_ADDRESS
)

# -----------------------------
# Schemas
# -----------------------------
class RegisterRequest(BaseModel):
    username: str
    password: str
    did: str
    full_name: str
    birthday: str
    gender: str

class LoginRequest(BaseModel):
    username: str
    password: str
    did: str

# -----------------------------
# Routes
# -----------------------------
@app.post("/register")
def register_user(
    data: RegisterRequest,
    db: Session = Depends(get_db)
):
    if db.query(User).filter(User.username == data.username).first():
        raise HTTPException(status_code=400, detail="Username exists")

    profile_json = f"""
    {{
      "full_name": "{data.full_name}",
      "birthday": "{data.birthday}",
      "gender": "{data.gender}"
    }}
    """

    encrypted_profile = encrypt_profile(profile_json, data.password)

    user = User(
        username=data.username,
        password_hash=hash_password(data.password),
        did=data.did,
        encrypted_profile=encrypted_profile
    )

    db.add(user)
    db.commit()

    did_contract.functions.registerDID(data.did).transact()
    activity_contract.functions.logActivity(
        data.did, "REGISTER"
    ).transact()

    return {"message": "Registered and logged on blockchain"}

@app.post("/login")
def login_user(
    data: LoginRequest,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.username == data.username).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid credentials")

    if not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Invalid credentials")

    if user.did != data.did:
        raise HTTPException(status_code=400, detail="Biometric verification failed")

    activity_contract.functions.logActivity(
        data.did, "LOGIN"
    ).transact()

    decrypted_profile = decrypt_profile(
        user.encrypted_profile,
        data.password
    )

    return {
        "message": "Login successful",
        "profile": decrypted_profile
    }

@app.get("/activities")
def get_activities():
    events = activity_contract.events.Activity.create_filter(
        fromBlock=0
    ).get_all_entries()

    result = []
    for e in events:
        result.append({
            "did": e["args"]["did"],
            "action": e["args"]["action"],
            "timestamp": e["args"]["timestamp"]
        })

    return result
