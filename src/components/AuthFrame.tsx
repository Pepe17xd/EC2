import type { ReactNode } from "react";

interface AuthFrameProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthFrame({ title, subtitle, children }: AuthFrameProps) {
  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div>
          <span className="eyebrow">CS2031 E2E</span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        {children}
      </section>
      <section className="auth-visual" aria-hidden="true">
        <div className="route-line" />
        <div className="map-node pickup">Origen</div>
        <div className="map-node dropoff">Destino</div>
      </section>
    </main>
  );
}
