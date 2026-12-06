import { Navigate, Outlet } from "react-router-dom";
import { limpiarSesion } from "../utils/session";
const esTokenVigente = (token) => {
    if (!token) return false;

    try {
        const partes = token.split(".");

        if (partes.length !== 3 || partes.some(p => !p)) {
            return false;
        }

        const base64 = partes[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const payload = JSON.parse(atob(base64));

        if (!Number.isFinite(payload.exp)) {
            return false;
        }

        return payload.exp > Date.now() / 1000;

    } catch {
        return false;
    }
};

export default function ProtectedRoute() {
    const token = localStorage.getItem("token");

    if (!esTokenVigente(token)) {
        limpiarSesion();
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}