import { useEffect, useState } from "react";
import { AuthContext } from "./AuthContext";
import * as authService from "../services/auth.service.js";

export function AuthProvider({ children }) {
    // undefined: ainda consultando a API; null: ninguém logado
    const [user, setUser] = useState(undefined);

    useEffect(() => {
        // restos do login antigo, que ficava no navegador
        localStorage.removeItem('token');
        localStorage.removeItem('user');

        authService.getCurrentUser()
            .catch(() => null)
            // se a pessoa entrou enquanto a consulta rodava, vale o login
            .then((found) => setUser((current) => (current === undefined ? found : current)));
    }, []);

    async function signIn(email, password) {
        const data = await authService.login(email, password);
        setUser(data.user);
    }

    async function signOut() {
        await authService.logout();
        setUser(null);
    }

    return (
        <AuthContext.Provider value={{ user, loading: user === undefined, signIn, signOut }}>
            {children}
        </AuthContext.Provider>
    );
}
