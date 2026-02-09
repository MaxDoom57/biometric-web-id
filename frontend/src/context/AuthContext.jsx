import { createContext, useState, useContext, useEffect } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);

    useEffect(() => {
        // Check local storage on boot
        const stored = localStorage.getItem("webbio_user");
        if (stored) {
            setUser(JSON.parse(stored));
        }
    }, []);

    const login = (userData) => {
        setUser(userData);
        localStorage.setItem("webbio_user", JSON.stringify(userData));
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem("webbio_user");
    };

    return (
        <AuthContext.Provider value={{ user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
