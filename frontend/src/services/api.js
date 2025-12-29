export async function registerUser(did) {
    const response = await fetch("http://127.0.0.1:8000/register", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ did })
    });

    const data = await response.json();
    return data;
}

export async function grantConsent(did) {
    const response = await fetch("http://127.0.0.1:8000/grant-consent", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ did })
    });

    return await response.json();
}

export async function loginUser(did) {
    const response = await fetch("http://127.0.0.1:8000/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ did })
    });

    return await response.json();
}
