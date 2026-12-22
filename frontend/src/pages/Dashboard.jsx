import { useState } from "react";
import { useAuth } from "../hooks/useAuth";

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const [error, setError] = useState("");

  async function handleSignOut() {
    setError("");
    try {
      await signOut(); // sem usuário, a rota protegida leva ao login
    } catch {
      setError("Não foi possível sair. Tente novamente.");
    }
  }

  return (
    <div>
      <h1>Dashboard</h1>
      <p>Olá, {user.name}</p>
      <button type="button" onClick={handleSignOut} className="underline">
        Sair
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
