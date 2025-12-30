export async function registerUser(data) {
    const res = await fetch("http://127.0.0.1:8000/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.detail || "Error");
    return json;
}

export async function loginUser(data) {
    const res = await fetch("http://127.0.0.1:8000/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.detail || "Login failed");
    return json;
}

export async function fetchActivities() {
    const res = await fetch("http://127.0.0.1:8000/activities");
    return await res.json();
}
