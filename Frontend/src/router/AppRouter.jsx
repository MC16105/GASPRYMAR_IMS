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
                <Route path="/" element={<Login />} />

                <Route element={<ProtectedRoute />}>
                    <Route path="/dashboard" element={<MainLayout />}>
                        <Route index element={<Dashboard />} />
                        <Route path="clientes" element={<Clientes />} />
                        <Route path="proveedores" element={<Proveedores />} />
                        <Route path="insumos" element={<Insumos />} />
                        <Route path="vehiculos" element={<Vehiculos />} />
                        <Route path="estanques" element={<Estanques />} />
                        <Route path="maquinarias" element={<Maquinarias />} />
                        <Route path="productos" element={<Productos />} />
                        <Route path="compras" element={<Compras />} />
                        <Route path="ventas" element={<Ventas />} />
                        <Route path="carga_combustibles" element={<CargaCombustible />} />
                        <Route path="producciones" element={<Producciones />} />
                        <Route path="control_estanque" element={<ControlEstanque />} />
                        <Route path="control_maquinaria" element={<ControlMaquinaria />} />
                        <Route path="usuarios" element={<Usuarios />} />

                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </Suspense>
    );
}