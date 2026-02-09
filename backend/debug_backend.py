import requests
import json

url = "http://127.0.0.1:8000/register"
data = {
    "username": "DebugUser" + str(id(object())), # Unique
    "password": "password",
    "did": "did:debug:" + str(id(object())), # Unique
    "full_name": "Debug User",
    "birthday": "2000-01-01",
    "gender": "Male"
}

try:
    print(f"Sending to {url}...")
    res = requests.post(url, json=data)
    print(f"Status: {res.status_code}")
    print(f"Body: {res.text}")
except Exception as e:
    print(f"Error: {e}")
