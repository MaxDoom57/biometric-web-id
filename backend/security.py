from passlib.context import CryptContext
from cryptography.fernet import Fernet
import base64
import hashlib

pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)

# -----------------------------
# Password hashing
# -----------------------------
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(password: str, hashed: str) -> bool:
    return pwd_context.verify(password, hashed)

# -----------------------------
# Profile encryption
# -----------------------------
def derive_profile_key(password: str) -> bytes:
    key = hashlib.sha256(password.encode()).digest()
    return base64.urlsafe_b64encode(key)

def encrypt_profile(profile_json: str, password: str) -> bytes:
    key = derive_profile_key(password)
    fernet = Fernet(key)
    return fernet.encrypt(profile_json.encode())

def decrypt_profile(encrypted_data: bytes, password: str) -> str:
    key = derive_profile_key(password)
    fernet = Fernet(key)
    return fernet.decrypt(encrypted_data).decode()
