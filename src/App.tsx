import axios from "axios";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import "./App.css";
import { getMe } from "./Services/userService";
import { getAvailableDrivers } from "./Services/driverService";
import { login, register } from "./Services/authService";
import {
  acceptTrip,
  completeTrip,
  createTrip,
  getMyTrips,
  getPendingTrips,
  getTripById,
  getTrips,
  rateTrip,
} from "./Services/tripService";
import type { Role, User } from "./types/user";
import type { Trip, TripStatus } from "./types/trip";

const statusLabel: Record<TripStatus, string> = {
  PENDING: "Pendiente",
  IN_PROGRESS: "En curso",
  COMPLETED: "Completado",
};

const statusOptions: Array<TripStatus | "ALL"> = [
  "ALL",
  "PENDING",
  "IN_PROGRESS",
  "COMPLETED",
];

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (typeof data?.error === "string") {
      return data.error;
    }

    if (data && typeof data === "object") {
      return Object.values(data).join(". ");
    }
  }

  return "No se pudo completar la operacion.";
}

function formatDate(value: string | null): string {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("es-PE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function fullName(user: User | null): string {
  return user ? `${user.firstName} ${user.lastName}` : "Sin asignar";
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/*" element={<ProtectedApp />} />
      </Routes>
    </BrowserRouter>
  );
}

function ProtectedApp() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    getMe()
      .then((me) => {
        setUser(me);
        setError("");
      })
      .catch((err: unknown) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [location.pathname]);

  function handleLogout() {
    localStorage.removeItem("token");
    setUser(null);
    navigate("/login");
  }

  if (!localStorage.getItem("token")) {
    return <Navigate to="/login" replace />;
  }

  if (loading) {
    return <LoadingScreen text="Cargando sesion" />;
  }

  if (!user) {
    return (
      <AuthFrame title="Sesion no disponible" subtitle={error || "Inicia sesion nuevamente."}>
        <Link className="button primary full" to="/login">
          Volver al login
        </Link>
      </AuthFrame>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand" aria-label="Inicio">
          <span className="brand-mark">U</span>
          <span>Uber Clone</span>
        </Link>
        <div className="topbar-actions">
          <span className="user-chip">{fullName(user)} - {user.role}</span>
          <button className="button ghost" type="button" onClick={handleLogout}>
            Salir
          </button>
        </div>
      </header>

      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard user={user} />} />
          <Route path="/request" element={<RequestTripPage user={user} />} />
          <Route path="/trips/:id" element={<TripDetailPage user={user} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("ana@uber.com");
  const [password, setPassword] = useState("pass123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

function RegisterPage() {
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

function AuthFrame(props: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div>
          <span className="eyebrow">CS2031 E2E</span>
          <h1>{props.title}</h1>
          <p>{props.subtitle}</p>
        </div>
        {props.children}
      </section>
      <section className="auth-visual" aria-hidden="true">
        <div className="route-line" />
        <div className="map-node pickup">Origen</div>
        <div className="map-node dropoff">Destino</div>
      </section>
    </main>
  );
}

function Dashboard({ user }: { user: User }) {
  return user.role === "PASSENGER" ? <PassengerDashboard user={user} /> : <DriverDashboard user={user} />;
}

function PassengerDashboard({ user }: { user: User }) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getTrips()
      .then((data) => {
        setTrips(data);
        setError("");
      })
      .catch((err: unknown) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="page-stack">
      <PageHeader
        eyebrow="Pasajero"
        title={`Hola, ${user.firstName}`}
        description="Pide viajes, revisa el estado y califica cuando el conductor termine el recorrido."
        action={<Link className="button primary" to="/request">Pedir viaje</Link>}
      />
      {error && <p className="alert error">{error}</p>}
      {loading ? <LoadingScreen text="Cargando viajes" /> : <TripHistory trips={trips} role={user.role} />}
    </section>
  );
}

function DriverDashboard({ user }: { user: User }) {
  const navigate = useNavigate();
  const [pendingTrips, setPendingTrips] = useState<Trip[]>([]);
  const [myTrips, setMyTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function loadTrips() {
    setLoading(true);
    try {
      const [pending, mine] = await Promise.all([getPendingTrips(), getMyTrips()]);
      setPendingTrips(pending);
      setMyTrips(mine);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTrips();
  }, []);

  const activeTrip = myTrips.find((trip) => trip.status === "IN_PROGRESS");
  const completedTrips = myTrips.filter((trip) => trip.status === "COMPLETED");

  async function handleAccept(id: number) {
    setActionId(id);
    setError("");
    try {
      const accepted = await acceptTrip(id);
      navigate(`/trips/${accepted.id}`);
    } catch (err) {
      setError(getErrorMessage(err));
      await loadTrips();
    } finally {
      setActionId(null);
    }
  }

  async function handleComplete(id: number) {
    setActionId(id);
    setError("");
    try {
      const completed = await completeTrip(id);
      navigate(`/trips/${completed.id}`);
    } catch (err) {
      setError(getErrorMessage(err));
      await loadTrips();
    } finally {
      setActionId(null);
    }
  }

  return (
    <section className="page-stack">
      <PageHeader
        eyebrow="Conductor"
        title={`Hola, ${user.firstName}`}
        description={`Rating actual: ${user.rating.toFixed(1)} - ${user.available ? "Disponible" : "Ocupado"}`}
      />
      {error && <p className="alert error">{error}</p>}
      {loading ? (
        <LoadingScreen text="Cargando viajes" />
      ) : (
        <>
          {activeTrip && (
            <section className="highlight-panel">
              <div>
                <span className="eyebrow">Viaje activo</span>
                <h2>{activeTrip.pickupAddress} {"->"} {activeTrip.dropoffAddress}</h2>
                <p>Pasajero: {fullName(activeTrip.passenger)}</p>
              </div>
              <div className="button-row">
                <Link className="button secondary" to={`/trips/${activeTrip.id}`}>Ver detalle</Link>
                <button className="button primary" disabled={actionId === activeTrip.id} onClick={() => void handleComplete(activeTrip.id)} type="button">
                  {actionId === activeTrip.id ? "Completando..." : "Completar viaje"}
                </button>
              </div>
            </section>
          )}

          <section className="section-block">
            <div className="section-title">
              <h2>Viajes disponibles</h2>
              <button className="button ghost" type="button" onClick={() => void loadTrips()}>Actualizar</button>
            </div>
            <div className="trip-grid">
              {pendingTrips.length === 0 && <EmptyState text="No hay viajes pendientes por aceptar." />}
              {pendingTrips.map((trip) => (
                <article className="trip-card" key={trip.id}>
                  <TripCardBody trip={trip} role="DRIVER" />
                  <button className="button primary full" disabled={Boolean(activeTrip) || actionId === trip.id} onClick={() => void handleAccept(trip.id)} type="button">
                    {actionId === trip.id ? "Aceptando..." : "Aceptar"}
                  </button>
                </article>
              ))}
            </div>
          </section>

          <TripHistory trips={completedTrips} role={user.role} title="Historial completado" />
        </>
      )}
    </section>
  );
}

function RequestTripPage({ user }: { user: User }) {
  const navigate = useNavigate();
  const [drivers, setDrivers] = useState<User[]>([]);
  const [pickupAddress, setPickupAddress] = useState("");
  const [dropoffAddress, setDropoffAddress] = useState("");
  const [loadingDrivers, setLoadingDrivers] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getAvailableDrivers()
      .then((data) => {
        setDrivers(data);
        setError("");
      })
      .catch((err: unknown) => setError(getErrorMessage(err)))
      .finally(() => setLoadingDrivers(false));
  }, []);

  if (user.role !== "PASSENGER") {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const trip = await createTrip({ pickupAddress, dropoffAddress });
      navigate(`/trips/${trip.id}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="page-stack">
      <PageHeader eyebrow="Nuevo viaje" title="Solicitar viaje" description="Revisa los conductores disponibles y confirma origen y destino." />
      {error && <p className="alert error">{error}</p>}
      <div className="split-layout">
        <section className="section-block">
          <h2>Conductores disponibles</h2>
          {loadingDrivers ? (
            <LoadingScreen text="Buscando conductores" />
          ) : (
            <div className="driver-list">
              {drivers.length === 0 && <EmptyState text="No hay conductores disponibles ahora." />}
              {drivers.map((driver) => (
                <div className="driver-row" key={driver.id}>
                  <div>
                    <strong>{fullName(driver)}</strong>
                    <span>{driver.email}</span>
                  </div>
                  <span className="rating-pill">Rating {driver.rating.toFixed(1)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="section-block">
          <h2>Datos del viaje</h2>
          <form className="form" onSubmit={handleSubmit}>
            <label>
              Origen
              <input value={pickupAddress} onChange={(event) => setPickupAddress(event.target.value)} placeholder="Av. Javier Prado 100" required />
            </label>
            <label>
              Destino
              <input value={dropoffAddress} onChange={(event) => setDropoffAddress(event.target.value)} placeholder="Miraflores, Lima" required />
            </label>
            <button className="button primary full" disabled={submitting} type="submit">
              {submitting ? "Solicitando..." : "Confirmar viaje"}
            </button>
          </form>
        </section>
      </div>
    </section>
  );
}

function TripDetailPage({ user }: { user: User }) {
  const params = useParams();
  const navigate = useNavigate();
  const tripId = Number(params.id);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadTrip = useCallback(async (showLoading = false) => {
    if (Number.isNaN(tripId)) {
      setError("Viaje invalido.");
      setLoading(false);
      return;
    }

    if (showLoading) {
      setLoading(true);
    }

    try {
      const data = await getTripById(tripId);
      setTrip(data);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    void loadTrip(true);
  }, [loadTrip]);

  const tripStatus = trip?.status;

  useEffect(() => {
    if (!tripStatus || tripStatus === "COMPLETED") {
      return undefined;
    }

    const intervalId = window.setInterval(() => void loadTrip(), 4000);
    return () => window.clearInterval(intervalId);
  }, [loadTrip, tripStatus]);

  async function handleRate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionLoading(true);
    setError("");
    setSuccess("");

    try {
      const updated = await rateTrip(tripId, { rating, comment: comment.trim() || undefined });
      setTrip(updated);
      setSuccess("Calificacion registrada.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleComplete() {
    setActionLoading(true);
    setError("");
    setSuccess("");

    try {
      const updated = await completeTrip(tripId);
      setTrip(updated);
      setSuccess("Viaje completado.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return <LoadingScreen text="Cargando detalle" />;
  }

  if (!trip) {
    return (
      <section className="page-stack">
        <PageHeader eyebrow="Detalle" title="Viaje no disponible" description={error || "No se encontro el viaje."} />
        <button className="button secondary" type="button" onClick={() => navigate(-1)}>Volver</button>
      </section>
    );
  }

  const canRate = user.role === "PASSENGER" && trip.status === "COMPLETED" && trip.passengerRating === null;
  const canComplete = user.role === "DRIVER" && trip.status === "IN_PROGRESS" && trip.driver?.id === user.id;

  return (
    <section className="page-stack">
      <PageHeader
        eyebrow={`Viaje #${trip.id}`}
        title={`${trip.pickupAddress} -> ${trip.dropoffAddress}`}
        description={user.role === "PASSENGER" ? "Detalle para pasajero" : "Detalle para conductor"}
        action={<StatusBadge status={trip.status} />}
      />
      {error && <p className="alert error">{error}</p>}
      {success && <p className="alert success">{success}</p>}

      <div className="detail-grid">
        <section className="section-block">
          <h2>Ruta</h2>
          <dl className="detail-list">
            <div><dt>Origen</dt><dd>{trip.pickupAddress}</dd></div>
            <div><dt>Destino</dt><dd>{trip.dropoffAddress}</dd></div>
            <div><dt>Solicitado</dt><dd>{formatDate(trip.requestedAt)}</dd></div>
            <div><dt>Aceptado</dt><dd>{formatDate(trip.acceptedAt)}</dd></div>
            <div><dt>Completado</dt><dd>{formatDate(trip.completedAt)}</dd></div>
          </dl>
        </section>

        <section className="section-block">
          <h2>{user.role === "PASSENGER" ? "Conductor" : "Pasajero"}</h2>
          {user.role === "PASSENGER" ? (
            trip.driver ? <PersonSummary user={trip.driver} showRating /> : <EmptyState text="Buscando conductor..." />
          ) : (
            <PersonSummary user={trip.passenger} />
          )}
        </section>
      </div>

      {canComplete && (
        <section className="highlight-panel">
          <div>
            <span className="eyebrow">Accion del conductor</span>
            <h2>Completar viaje</h2>
            <p>Marca el viaje como completado cuando el recorrido termine.</p>
          </div>
          <button className="button primary" disabled={actionLoading} onClick={() => void handleComplete()} type="button">
            {actionLoading ? "Completando..." : "Completar viaje"}
          </button>
        </section>
      )}

      {trip.status === "COMPLETED" && (
        <section className="section-block">
          <h2>Resumen</h2>
          <p>Viaje completado el {formatDate(trip.completedAt)}.</p>
          {trip.passengerRating ? (
            <p>Calificacion del pasajero: <strong>{trip.passengerRating}/5</strong>{trip.ratingComment ? ` - ${trip.ratingComment}` : ""}</p>
          ) : (
            <p>Aun no tiene calificacion del pasajero.</p>
          )}
        </section>
      )}

      {canRate && (
        <section className="section-block">
          <h2>Calificar viaje</h2>
          <form className="form compact" onSubmit={handleRate}>
            <label>
              Estrellas
              <select value={rating} onChange={(event) => setRating(Number(event.target.value))}>
                <option value={5}>5 estrellas</option>
                <option value={4}>4 estrellas</option>
                <option value={3}>3 estrellas</option>
                <option value={2}>2 estrellas</option>
                <option value={1}>1 estrella</option>
              </select>
            </label>
            <label>
              Comentario opcional
              <textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={3} />
            </label>
            <button className="button primary" disabled={actionLoading} type="submit">
              {actionLoading ? "Guardando..." : "Enviar calificacion"}
            </button>
          </form>
        </section>
      )}
    </section>
  );
}

function TripHistory({ trips, role, title = "Historial" }: { trips: Trip[]; role: Role; title?: string }) {
  const [filter, setFilter] = useState<TripStatus | "ALL">("ALL");
  const filteredTrips = useMemo(
    () => (filter === "ALL" ? trips : trips.filter((trip) => trip.status === filter)),
    [filter, trips]
  );

  return (
    <section className="section-block">
      <div className="section-title">
        <h2>{title}</h2>
        <select className="filter-select" value={filter} onChange={(event) => setFilter(event.target.value as TripStatus | "ALL")}>
          {statusOptions.map((status) => (
            <option value={status} key={status}>{status === "ALL" ? "Todos" : statusLabel[status]}</option>
          ))}
        </select>
      </div>
      {filteredTrips.length === 0 ? (
        <EmptyState text="No hay viajes para este filtro." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Ruta</th>
                <th>Estado</th>
                <th>{role === "PASSENGER" ? "Conductor" : "Pasajero"}</th>
                <th>Fecha</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filteredTrips.map((trip) => (
                <tr key={trip.id}>
                  <td>#{trip.id}</td>
                  <td>{trip.pickupAddress} {"->"} {trip.dropoffAddress}</td>
                  <td><StatusBadge status={trip.status} /></td>
                  <td>{role === "PASSENGER" ? fullName(trip.driver) : fullName(trip.passenger)}</td>
                  <td>{formatDate(trip.requestedAt)}</td>
                  <td><Link className="table-link" to={`/trips/${trip.id}`}>Ver</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function TripCardBody({ trip, role }: { trip: Trip; role: Role }) {
  return (
    <div className="trip-card-body">
      <div className="trip-card-head">
        <strong>Viaje #{trip.id}</strong>
        <StatusBadge status={trip.status} />
      </div>
      <p>{trip.pickupAddress} {"->"} {trip.dropoffAddress}</p>
      <span>{role === "DRIVER" ? `Pasajero: ${fullName(trip.passenger)}` : `Conductor: ${fullName(trip.driver)}`}</span>
    </div>
  );
}

function StatusBadge({ status }: { status: TripStatus }) {
  return <span className={`status-badge ${status.toLowerCase()}`}>{statusLabel[status]}</span>;
}

function PersonSummary({ user, showRating = false }: { user: User; showRating?: boolean }) {
  return (
    <div className="person-summary">
      <div className="avatar">{user.firstName.charAt(0)}{user.lastName.charAt(0)}</div>
      <div>
        <strong>{fullName(user)}</strong>
        <span>{user.email}</span>
        {showRating && <span>Rating: {user.rating.toFixed(1)}</span>}
      </div>
    </div>
  );
}

function PageHeader(props: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="page-header">
      <div>
        <span className="eyebrow">{props.eyebrow}</span>
        <h1>{props.title}</h1>
        <p>{props.description}</p>
      </div>
      {props.action && <div className="page-action">{props.action}</div>}
    </div>
  );
}

function LoadingScreen({ text }: { text: string }) {
  return <div className="loading-state">{text}...</div>;
}

function EmptyState({ text }: { text: string }) {
  return <div className="empty-state">{text}</div>;
}

export default App;
