import { useCallback, useEffect, useState } from "react";

import {
    Box,
    Typography,
    Paper,
    CircularProgress,
    Alert,
    Button
} from "@mui/material";

import api from "../api/axiosConfig";

import Inventory2Icon from "@mui/icons-material/Inventory2";
import BusinessIcon from "@mui/icons-material/Business";
import PeopleIcon from "@mui/icons-material/People";
import WaterIcon from "@mui/icons-material/Water";
import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";
import PrecisionManufacturingIcon from "@mui/icons-material/PrecisionManufacturing";
import CategoryIcon from "@mui/icons-material/Category";
import RefreshIcon from "@mui/icons-material/Refresh";
import DashboardIcon from "@mui/icons-material/Dashboard";

import { LOGO_GREEN } from "../layouts/layoutConfig";

const initialState = {
    insumos: 0,
    proveedores: 0,
    clientes: 0,
    estanques: 0,
    vehiculos: 0,
    maquinarias: 0,
    productos: 0
};

const modulos = [
    {
        titulo: "Insumos",
        clave: "insumos",
        icon: <Inventory2Icon />,
        color: "#15803d",
        fondo: "#dcfce7"
    },
    {
        titulo: "Proveedores",
        clave: "proveedores",
        icon: <BusinessIcon />,
        color: "#1d4ed8",
        fondo: "#dbeafe"
    },
    {
        titulo: "Clientes",
        clave: "clientes",
        icon: <PeopleIcon />,
        color: "#7e22ce",
        fondo: "#f3e8ff"
    },
    {
        titulo: "Estanques",
        clave: "estanques",
        icon: <WaterIcon />,
        color: "#0e7490",
        fondo: "#cffafe"
    },
    {
        titulo: "Vehículos",
        clave: "vehiculos",
        icon: <DirectionsCarIcon />,
        color: "#b45309",
        fondo: "#fef3c7"
    },
    {
        titulo: "Maquinaria",
        clave: "maquinarias",
        icon: <PrecisionManufacturingIcon />,
        color: "#c2410c",
        fondo: "#ffedd5"
    },
    {
        titulo: "Productos",
        clave: "productos",
        icon: <CategoryIcon />,
        color: "#0f766e",
        fondo: "#ccfbf1"
    }
];

export default function Dashboard() {

    const [datos, setDatos] = useState(initialState);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const cargarDashboard = useCallback(async (signal) => {

        try {
            setCargando(true);
            setError("");

            const response = await api.get(
                "/dashboard/resumen",
                { signal }
            );

            const resumen = response.data;

            const respuestaValida = modulos.every(
                ({ clave }) =>
                    Number.isSafeInteger(resumen?.[clave]) &&
                    resumen[clave] >= 0
            );

            if (!respuestaValida) {
                throw new Error(
                    "Respuesta del Dashboard inválida."
                );
            }

            if (!signal?.aborted) {
                setDatos(resumen);
            }

        } catch (err) {

            if (signal?.aborted || err.code === "ERR_CANCELED") {
                return;
            }

            console.error(
                "Error cargando Dashboard:",
                err
            );

            setError(
                "No se pudieron cargar los datos del Dashboard."
            );

        } finally {
            if (!signal?.aborted) {
                setCargando(false);
            }
        }

    }, []);

    useEffect(() => {

        const controller = new AbortController();

        cargarDashboard(controller.signal);

        return () => controller.abort();

    }, [cargarDashboard]);

    return (
        <Box
            sx={{
                p: { xs: 0, sm: 1 },
                minWidth: 0
            }}
        >

            {/* Encabezado */}

            <Box
                sx={{
                    position: "relative",
                    overflow: "hidden",

                    mb: { xs: 2.5, md: 4 },
                    p: { xs: 2.5, md: 4 },

                    borderRadius: 4,

                    background:
                        "linear-gradient(135deg, #0f172a 0%, #1e5631 65%, #15803d 100%)",

                    color: "#ffffff",

                    boxShadow:
                        "0 8px 24px rgba(30, 86, 49, 0.20)"
                }}
            >
                <Box
                    sx={{
                        position: "absolute",
                        width: 240,
                        height: 240,
                        borderRadius: "50%",
                        backgroundColor: "rgba(255,255,255,0.06)",
                        top: -100,
                        right: -60,
                        pointerEvents: "none"
                    }}
                />

                <Box
                    sx={{
                        position: "relative",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 2
                    }}
                >
                    <Box>
                        <Typography
                            variant="overline"
                            sx={{
                                color: "#bbf7d0",
                                fontWeight: 700,
                                letterSpacing: "0.12em"
                            }}
                        >
                            GASPRYMAR IMS
                        </Typography>

                        <Typography
                            component="h1"
                            variant="h4"
                            sx={{
                                fontWeight: 800,

                                fontSize: {
                                    xs: "1.5rem",
                                    sm: "1.85rem",
                                    md: "2.25rem"
                                }
                            }}
                        >
                            Panel General
                        </Typography>

                        <Typography
                            sx={{
                                mt: 1,
                                color: "#dcfce7",

                                fontSize: {
                                    xs: "0.85rem",
                                    sm: "1rem"
                                }
                            }}
                        >
                            Sistema Integral de Inventarios
                        </Typography>
                    </Box>

                    <DashboardIcon
                        aria-hidden="true"
                        sx={{
                            fontSize: { xs: 48, md: 80 },
                            color: "rgba(255,255,255,0.25)"
                        }}
                    />
                </Box>
            </Box>

            {/* Encabezado de indicadores */}

            <Box
                sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 1,
                    mb: 2
                }}
            >
                <Box>
                    <Typography
                        variant="h6"
                        sx={{
                            fontWeight: 800,
                            color: "#1e293b"
                        }}
                    >
                        Resumen de inventarios
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{ color: "#64748b" }}
                    >
                        Indicadores generales del sistema
                    </Typography>
                </Box>

                <Button
                    variant="outlined"
                    startIcon={<RefreshIcon />}
                    onClick={() => cargarDashboard()}
                    disabled={cargando}
                    sx={{
                        color: LOGO_GREEN,
                        borderColor: LOGO_GREEN,
                        borderRadius: 2,
                        textTransform: "none",
                        fontWeight: 700
                    }}
                >
                    Actualizar
                </Button>
            </Box>

            {/* Error */}

            {error && (
                <Alert
                    severity="error"
                    sx={{
                        mb: 3,
                        borderRadius: 3
                    }}
                >
                    {error}

                    <Box sx={{ mt: 1 }}>
                        <Button
                            color="inherit"
                            size="small"
                            startIcon={<RefreshIcon />}
                            onClick={() => cargarDashboard()}
                            disabled={cargando}
                        >
                            Reintentar
                        </Button>
                    </Box>
                </Alert>
            )}

            {/* Indicador de carga */}

            {cargando && (
                <Box
                    sx={{
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",

                        minHeight: {
                            xs: 200,
                            md: 300
                        }
                    }}
                >
                    <CircularProgress
                        size={42}
                        aria-label="Cargando datos del Dashboard"
                        sx={{ color: LOGO_GREEN }}
                    />
                </Box>
            )}

            {/* Tarjetas de indicadores */}

            {!cargando && !error && (
                <Box
                    sx={{
                        display: "grid",

                        gridTemplateColumns: {
                            xs: "repeat(2, minmax(0, 1fr))",
                            sm: "repeat(2, minmax(0, 1fr))",
                            lg: "repeat(3, minmax(0, 1fr))",
                            xl: "repeat(4, minmax(0, 1fr))"
                        },

                        "@media (max-width: 359px)": {
                            gridTemplateColumns: "1fr"
                        },

                        gap: {
                            xs: 1.5,
                            sm: 2,
                            md: 3
                        }
                    }}
                >
                    {modulos.map((modulo) => (
                        <Paper
                            key={modulo.clave}
                            elevation={0}
                            sx={{
                                position: "relative",
                                overflow: "hidden",
                                minWidth: 0,

                                minHeight: {
                                    xs: 145,
                                    sm: 160,
                                    md: 175
                                },

                                p: {
                                    xs: 1.5,
                                    sm: 2.5,
                                    md: 3
                                },

                                borderRadius: 4,

                                background: `
                                    linear-gradient(
                                        135deg,
                                        #ffffff 0%,
                                        ${modulo.fondo} 100%
                                    )
                                `,

                                border: `1px solid ${modulo.color}25`,

                                boxShadow:
                                    "0 4px 18px rgba(15,23,42,0.05)",

                                transition:
                                    "transform 0.25s ease, box-shadow 0.25s ease",

                                "@media (hover: hover) and (pointer: fine)": {
                                    "&:hover": {
                                        transform: "translateY(-5px)",
                                        boxShadow:
                                            `0 12px 28px ${modulo.color}25`
                                    }
                                },

                                "&::before": {
                                    content: '""',
                                    position: "absolute",
                                    left: 0,
                                    top: 0,
                                    bottom: 0,
                                    width: "4px",
                                    backgroundColor: modulo.color
                                }
                            }}
                        >

                            <Box
                                sx={{
                                    display: "flex",

                                    flexDirection: {
                                        xs: "column",
                                        sm: "row"
                                    },

                                    justifyContent: "space-between",
                                    alignItems: "flex-start",
                                    gap: 1.5
                                }}
                            >

                                {/* Icono */}

                                <Box
                                    sx={{
                                        order: {
                                            xs: 0,
                                            sm: 1
                                        },

                                        width: {
                                            xs: 38,
                                            sm: 48,
                                            md: 56
                                        },

                                        height: {
                                            xs: 38,
                                            sm: 48,
                                            md: 56
                                        },

                                        flexShrink: 0,
                                        borderRadius: 3,

                                        backgroundColor: modulo.color,
                                        color: "#ffffff",

                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",

                                        boxShadow:
                                            `0 5px 12px ${modulo.color}30`,

                                        "& svg": {
                                            fontSize: {
                                                xs: 21,
                                                sm: 25,
                                                md: 29
                                            }
                                        }
                                    }}
                                >
                                    {modulo.icon}
                                </Box>

                                {/* Información */}

                                <Box
                                    sx={{
                                        minWidth: 0,

                                        order: {
                                            xs: 1,
                                            sm: 0
                                        }
                                    }}
                                >
                                    <Typography
                                        variant="body2"
                                        sx={{
                                            fontWeight: 800,
                                            color: modulo.color,
                                            textTransform: "uppercase",
                                            overflowWrap: "anywhere",
                                            letterSpacing: "0.04em",

                                            fontSize: {
                                                xs: "0.65rem",
                                                sm: "0.75rem"
                                            }
                                        }}
                                    >
                                        {modulo.titulo}
                                    </Typography>

                                    <Typography
                                        component="p"
                                        variant="h2"
                                        sx={{
                                            mt: 1,
                                            fontWeight: 800,
                                            color: modulo.color,
                                            letterSpacing: "-1.5px",
                                            lineHeight: 1,
                                            overflowWrap: "anywhere",

                                            fontSize: {
                                                xs: "2rem",
                                                sm: "2.5rem",
                                                md: "3.5rem"
                                            }
                                        }}
                                    >
                                        {datos[modulo.clave]}
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        sx={{
                                            display: "block",
                                            mt: 1.5,
                                            color: "#475569",

                                            fontSize: {
                                                xs: "0.65rem",
                                                sm: "0.75rem"
                                            }
                                        }}
                                    >
                                        Registros actuales
                                    </Typography>
                                </Box>
                            </Box>

                            {/* Acento decorativo */}

                            <Box
                                aria-hidden="true"
                                sx={{
                                    mt: 2,
                                    height: 4,
                                    borderRadius: 10,
                                    backgroundColor: modulo.color,
                                    opacity: 0.65
                                }}
                            />
                        </Paper>
                    ))}
                </Box>
            )}
        </Box>
    );
}