import { Navigate, Outlet } from "react-router-dom";

import { limpiarSesion } from "../utils/session";

import {
    getRole,
    isValidRole,
    canAccess
} from "../utils/permissions";

const esTokenVigente = (token) => {

    if (!token) return false;

    try {

        const partes = token.split(".");

        if (
            partes.length !== 3 ||
            partes.some(p => !p)
        ) {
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

export default function ProtectedRoute({ module = null }) {

    const token = localStorage.getItem("token");
    const rol = getRole();

    // Validar sesión
    if (!esTokenVigente(token) || !isValidRole(rol)) {

        limpiarSesion();

        return <Navigate to="/" replace />;
    }

    // Validar permiso de acceso al módulo
    if (module !== null && !canAccess(module)) {

        return <Navigate to="/dashboard" replace />;
    }

    // Acceso autorizado
    return <Outlet />;
}