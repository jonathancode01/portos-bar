import { useState } from "react";
import { AuthContext } from "./AuthContext";
import * as authService from "../services/auth.service.js";

// recupera a sessão salva para o usuário continuar logado após recarregar a página
function loadStoredUser() {
    try {
        if (!localStorage.getItem('token')) return null;
        return JSON.parse(localStorage.getItem('user'));
    } catch {
        return null;
    }
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(loadStoredUser);

    async function signIn(email, password) {
        const data = await authService.login(email, password);

        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
    }

    function signOut() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
    }

    return (
        <AuthContext.Provider value={{ user, signIn, signOut }}>
            {children}
        </AuthContext.Provider>
    );
}

// global, centralizado e persistente
