from security import hash_password, encrypt_profile

try:
    print("Testing hash...")
    h = hash_password("password")
    print(f"Hash success: {h}")
except Exception as e:
    print(f"Hash Error: {e}")

try:
    print("Testing encrypt...")
    e = encrypt_profile("{}", "password")
    print(f"Encrypt success: {e}")
except Exception as e:
    print(f"Encrypt Error: {e}")
