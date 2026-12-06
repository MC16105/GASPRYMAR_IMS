import axios from "axios";
import { limpiarSesion } from "../utils/session";
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080/api",

    timeout: 30000,

    headers: {
        "Content-Type": "application/json",
    },
});

// REQUEST
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// RESPONSE
api.interceptors.response.use(
    (response) => response,

    (error) => {
        const status = error.response?.status;

        // TOKEN INVÁLIDO O EXPIRADO
        if (status === 401) {
            limpiarSesion();
            if (window.location.pathname !== "/") {
                window.location.replace("/");
            }
        }

        // ACCESO DENEGADO
        if (status === 403) {
            console.warn(
                "Acceso denegado: no tienes permisos para realizar esta acción."
            );
        }

        return Promise.reject(error);
    }
);

export default api;