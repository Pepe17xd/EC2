import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthFrame } from "../components/AuthFrame";
import { login } from "../Services/authService";
import { getMe } from "../Services/userService";
import type { Role } from "../types/user";
import { getErrorMessage } from "../utils/errors";

export function LoginPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>("PASSENGER");
  const [email, setEmail] = useState("ana@uber.com");
  const [password, setPassword] = useState("pass123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleRoleChange(nextRole: Role) {
    setRole(nextRole);
    setEmail(nextRole === "PASSENGER" ? "ana@uber.com" : "carlos@uber.com");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await login({ email, password });
      localStorage.setItem("token", response.token);
      await getMe();
      navigate("/", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame title="Entrar" subtitle="Accede como pasajero o conductor con las cuentas semilla del backend.">
      <form className="form" onSubmit={handleSubmit}>
        <label>
          Email
          <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
        </label>
        <label>
          Contrasena
          <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required />
        </label>
        <label>
          Rol
          <select value={role} onChange={(event) => handleRoleChange(event.target.value as Role)}>
            <option value="PASSENGER">Pasajero</option>
            <option value="DRIVER">Conductor</option>
          </select>
        </label>
        {error && <p className="alert error">{error}</p>}
        <button className="button primary full" disabled={loading} type="submit">
          {loading ? "Ingresando..." : "Ingresar"}
        </button>
      </form>
      <p className="auth-switch">
        No tienes cuenta? <Link to="/register">Registrate</Link>
      </p>
    </AuthFrame>
  );
}
