import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";

import MainLayout from "../layouts/MainLayout";
import ProtectedRoute from "./ProtectedRoute";
import Login from "../pages/Login";
import { LOGO_GREEN } from "../layouts/layoutConfig";

// Carga bajo demanda
const Dashboard = lazy(() => import("../pages/Dashboard"));
const Clientes = lazy(() => import("../pages/Clientes"));
const Proveedores = lazy(() => import("../pages/Proveedores"));
const Insumos = lazy(() => import("../pages/Insumos"));
const Vehiculos = lazy(() => import("../pages/Vehiculos"));
const Estanques = lazy(() => import("../pages/Estanques"));
const Maquinarias = lazy(() => import("../pages/Maquinarias"));
const Productos = lazy(() => import("../pages/Productos"));
const Compras = lazy(() => import("../pages/Compras"));
const Ventas = lazy(() => import("../pages/Ventas"));
const CargaCombustible = lazy(() => import("../pages/CargaCombustible"));
const Producciones = lazy(() => import("../pages/Producciones"));
const ControlEstanque = lazy(() => import("../pages/ControlEstanque"));
const ControlMaquinaria = lazy(() => import("../pages/ControlMaquinaria"));
const Usuarios = lazy(() => import("../pages/Usuarios"));

// Configuración de rutas protegidas
const rutasProtegidas = [
    {
        path: "clientes",
        module: "clientes",
        Component: Clientes
    },
    {
        path: "proveedores",
        module: "proveedores",
        Component: Proveedores
    },
    {
        path: "insumos",
        module: "insumos",
        Component: Insumos
    },
    {
        path: "vehiculos",
        module: "vehiculos",
        Component: Vehiculos
    },
    {
        path: "estanques",
        module: "estanques",
        Component: Estanques
    },
    {
        path: "maquinarias",
        module: "maquinarias",
        Component: Maquinarias
    },
    {
        path: "productos",
        module: "productos",
        Component: Productos
    },
    {
        path: "compras",
        module: "compras",
        Component: Compras
    },
    {
        path: "ventas",
        module: "ventas",
        Component: Ventas
    },
    {
        path: "carga_combustibles",
        module: "carga_combustibles",
        Component: CargaCombustible
    },
    {
        path: "producciones",
        module: "producciones",
        Component: Producciones
    },
    {
        path: "control_estanque",
        module: "control_estanque",
        Component: ControlEstanque
    },
    {
        path: "control_maquinaria",
        module: "control_maquinaria",
        Component: ControlMaquinaria
    },
    {
        path: "usuarios",
        module: "usuarios",
        Component: Usuarios
    }
];

function CargandoPagina() {

    return (
        <Box
            role="status"
            aria-label="Cargando página"
            sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                minHeight: "50vh"
            }}
        >
            <CircularProgress sx={{ color: LOGO_GREEN }} />
        </Box>
    );
}

export default function AppRouter() {

    return (
        <Suspense fallback={<CargandoPagina />}>

            <Routes>

                {/* Ruta pública */}
                <Route path="/" element={<Login />} />

                {/* Validación general de sesión */}
                <Route element={<ProtectedRoute />}>

                    <Route
                        path="/dashboard"
                        element={<MainLayout />}
                    >

                        {/* Dashboard común para todos los roles */}
                        <Route index element={<Dashboard />} />

                        {/* Módulos protegidos por permisos */}
                        {rutasProtegidas.map(
                            ({ path, module, Component }) => (

                                <Route
                                    key={path}
                                    element={
                                        <ProtectedRoute module={module} />
                                    }
                                >
                                    <Route
                                        path={path}
                                        element={<Component />}
                                    />
                                </Route>

                            )
                        )}

                        {/* Rutas internas inexistentes */}
                        <Route
                            path="*"
                            element={
                                <Navigate to="/dashboard" replace />
                            }
                        />

                    </Route>

                </Route>

                {/* Rutas externas inexistentes */}
                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />

            </Routes>

        </Suspense>
    );
}