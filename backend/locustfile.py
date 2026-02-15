from locust import HttpUser, task, between
import random
import uuid

class GovernmentUser(HttpUser):
    wait_time = between(1, 3)

    # Pre-defined DIDs for cache hits
    cached_dids = [f"did:biometric:{uuid.uuid4()}" for _ in range(10)]

    @task(3)
    def verify_identity_cached(self):
        """Simulate high-traffic verification (Cache Hits)"""
        did = random.choice(self.cached_dids)
        self.client.post("/gov/verify-identity", json={
            "did": did,
            "requester_id": "min_immigration"
        }, name="/gov/verify-identity (Cache Hit)")

    @task(1)
    def verify_identity_new(self):
        """Simulate new verifications (Cache Miss + Blockchain Read)"""
        did = f"did:biometric:{uuid.uuid4()}"
        self.client.post("/gov/verify-identity", json={
            "did": did,
            "requester_id": "dept_tax"
        }, name="/gov/verify-identity (New)")

    @task(1)
    def access_attributes(self):
        """Simulate attribute access request"""
        did = random.choice(self.cached_dids)
        self.client.post("/gov/access-attributes", json={
            "did": did,
            "requester_id": "dept_tax",
            "fields": ["income", "address"],
            "signature_proof": "0x12345"
        }, name="/gov/access-attributes")
