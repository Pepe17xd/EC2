import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthFrame } from "../components/AuthFrame";
import { register } from "../Services/authService";
import { getMe } from "../Services/userService";
import type { Role } from "../types/user";
import { getErrorMessage } from "../utils/errors";

export function RegisterPage() {
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("PASSENGER");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await register({ firstName, lastName, email, password, role });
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
    <AuthFrame title="Crear cuenta" subtitle="Registra un usuario nuevo y entra directamente al dashboard segun su rol.">
      <form className="form" onSubmit={handleSubmit}>
        <div className="field-grid two">
          <label>
            Nombre
            <input value={firstName} onChange={(event) => setFirstName(event.target.value)} required />
          </label>
          <label>
            Apellido
            <input value={lastName} onChange={(event) => setLastName(event.target.value)} required />
          </label>
        </div>
        <label>
          Email
          <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
        </label>
        <label>
          Contrasena
          <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" minLength={6} required />
        </label>
        <label>
          Rol
          <select value={role} onChange={(event) => setRole(event.target.value as Role)}>
            <option value="PASSENGER">Pasajero</option>
            <option value="DRIVER">Conductor</option>
          </select>
        </label>
        {error && <p className="alert error">{error}</p>}
        <button className="button primary full" disabled={loading} type="submit">
          {loading ? "Creando..." : "Crear cuenta"}
        </button>
      </form>
      <p className="auth-switch">
        Ya tienes cuenta? <Link to="/login">Inicia sesion</Link>
      </p>
    </AuthFrame>
  );
}
