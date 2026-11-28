import { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword, onIdTokenChanged, reload, sendEmailVerification,
  sendPasswordResetEmail, signInWithEmailAndPassword, signOut,
} from "firebase/auth";
import { auth } from "../firebase/tienda";

export default function Sesion({ children }) {
  const [sesion, setSesion] = useState(null);
  const [modo, setModo] = useState("entrar");
  const [mensaje, setMensaje] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    if (!auth) return;
    return onIdTokenChanged(auth, async (user) => {
      const token = await user?.getIdTokenResult().catch(() => null);
      if (auth.currentUser === user) {
        setSesion({ user, verificado: token?.claims.email_verified === true, admin: token?.claims.admin === true });
      }
    });
  }, []);

  async function ejecutar(accion) {
    setMensaje("");
    setOcupado(true);
    try {
      await accion();
    } catch {
      setMensaje("No se pudo completar la acción. Revisa tus datos o inténtalo de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  function enviar(event) {
    event.preventDefault();
    const datos = new FormData(event.currentTarget);
    const email = datos.get("email").trim();
    ejecutar(async () => {
      if (modo === "recuperar") {
        await sendPasswordResetEmail(auth, email);
        setMensaje("Si existe una cuenta, recibirás un correo para cambiar tu contraseña.");
      } else if (modo === "crear") {
        const { user } = await createUserWithEmailAndPassword(auth, email, datos.get("password"));
        await sendEmailVerification(user);
      } else {
        await signInWithEmailAndPassword(auth, email, datos.get("password"));
      }
    });
  }

  if (!auth) return <p>Las cuentas estarán disponibles cuando se configure la tienda.</p>;
  if (!sesion) return <p role="status">Cargando sesión…</p>;
  if (sesion.verificado) {
    return (
      <>
        <div className="sesion-barra">
          <span>{sesion.user.email}</span>
          <button type="button" className="btn btn-outline-dark" disabled={ocupado}
            onClick={() => ejecutar(() => signOut(auth))}>Cerrar sesión</button>
        </div>
        <div key={sesion.user.uid}>{children(sesion)}</div>
        {mensaje && <p role="status">{mensaje}</p>}
      </>
    );
  }

  return (
    <section className="checkout-resumen">
      {sesion.user ? (
        <>
          <h2>Verifica tu correo</h2>
          <p>Abre el enlace de verificación enviado a {sesion.user.email}. Luego confirma aquí.</p>
          <div className="sesion-acciones">
            <button type="button" className="btn btn-dark" disabled={ocupado}
              onClick={() => ejecutar(async () => {
                await reload(sesion.user);
                await sesion.user.getIdToken(true);
                if (!sesion.user.emailVerified) setMensaje("Tu correo todavía está pendiente de verificación.");
              })}>Ya verifiqué mi correo</button>
            <button type="button" className="btn btn-outline-dark" disabled={ocupado}
              onClick={() => ejecutar(async () => {
                await sendEmailVerification(sesion.user);
                setMensaje("Enviamos otro enlace de verificación.");
              })}>Reenviar enlace</button>
            <button type="button" className="btn btn-link" disabled={ocupado}
              onClick={() => ejecutar(() => signOut(auth))}>Cerrar sesión</button>
          </div>
        </>
      ) : (
        <>
          <h2>{modo === "crear" ? "Crear cuenta" : modo === "recuperar" ? "Recuperar contraseña" : "Iniciar sesión"}</h2>
          <form key={modo} onSubmit={enviar} className="tienda-form">
            <label>Correo electrónico<input className="form-control" name="email" type="email" required autoComplete="email" /></label>
            {modo !== "recuperar" && (
              <label>Contraseña<input className="form-control" name="password" type="password" required
                minLength={modo === "crear" ? 8 : undefined}
                autoComplete={modo === "crear" ? "new-password" : "current-password"} /></label>
            )}
            <button className="btn btn-dark" disabled={ocupado}>
              {modo === "recuperar" ? "Enviar enlace" : modo === "crear" ? "Registrarme" : "Entrar"}
            </button>
          </form>
          <div className="sesion-acciones">
            {Object.entries({ entrar: "Iniciar sesión", crear: "Crear cuenta", recuperar: "Olvidé mi contraseña" })
              .filter(([clave]) => clave !== modo).map(([clave, titulo]) => (
                <button key={clave} type="button" className="btn btn-link" disabled={ocupado}
                  onClick={() => { setModo(clave); setMensaje(""); }}>{titulo}</button>
              ))}
          </div>
        </>
      )}
      {mensaje && <p role="status">{mensaje}</p>}
    </section>
  );
}
