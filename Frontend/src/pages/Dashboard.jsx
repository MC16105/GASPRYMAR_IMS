import { useEffect, useState } from "react";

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
        icon: <Inventory2Icon />
    },
    {
        titulo: "Proveedores",
        clave: "proveedores",
        icon: <BusinessIcon />
    },
    {
        titulo: "Clientes",
        clave: "clientes",
        icon: <PeopleIcon />
    },
    {
        titulo: "Estanques",
        clave: "estanques",
        icon: <WaterIcon />
    },
    {
        titulo: "Vehículos",
        clave: "vehiculos",
        icon: <DirectionsCarIcon />
    },
    {
        titulo: "Maquinaria",
        clave: "maquinarias",
        icon: <PrecisionManufacturingIcon />
    },
    {
        titulo: "Productos",
        clave: "productos",
        icon: <CategoryIcon />
    }
];

export default function Dashboard() {

    const [datos, setDatos] = useState(initialState);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        cargarDashboard();
    }, []);

    const cargarDashboard = async () => {

        try {
            setCargando(true);
            setError("");

            const [
                insumos,
                proveedores,
                clientes,
                estanques,
                vehiculos,
                maquinarias,
                productos
            ] = await Promise.all([
                api.get("/insumos"),
                api.get("/proveedores"),
                api.get("/clientes"),
                api.get("/estanques"),
                api.get("/vehiculos"),
                api.get("/maquinarias"),
                api.get("/productos")
            ]);

            setDatos({
                insumos: insumos.data.length,
                proveedores: proveedores.data.length,
                clientes: clientes.data.length,
                estanques: estanques.data.length,
                vehiculos: vehiculos.data.length,
                maquinarias: maquinarias.data.length,
                productos: productos.data.length
            });

        } catch (err) {

            console.error(
                "Error cargando Dashboard:",
                err
            );

            setError(
                "No se pudieron cargar los datos del Dashboard."
            );

        } finally {
            setCargando(false);
        }
    };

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
                    mb: { xs: 2.5, md: 4 },
                    p: { xs: 2.5, md: 3.5 },

                    borderRadius: 4,

                    background:
                        "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",

                    border: "1px solid #e2e8f0",

                    boxShadow:
                        "0 4px 18px rgba(15, 23, 42, 0.04)"
                }}
            >
                <Typography
                    component="h1"
                    variant="h4"
                    sx={{
                        fontWeight: 800,
                        color: "#1e293b",
                        letterSpacing: "-0.8px",

                        fontSize: {
                            xs: "1.5rem",
                            sm: "1.75rem",
                            md: "2.125rem"
                        }
                    }}
                >
                    Panel General
                </Typography>

                <Typography
                    variant="body1"
                    sx={{
                        color: "#64748b",
                        mt: 0.7,

                        fontSize: {
                            xs: "0.85rem",
                            sm: "1rem"
                        },

                        lineHeight: 1.6
                    }}
                >
                    Bienvenido a{" "}
                    <strong>GASPRYMAR IMS</strong>
                    {" "}— Sistema Integral de Inventarios
                </Typography>
            </Box>

            {/* Error */}

            {error && (
                <Alert
                    severity="error"
                    sx={{
                        mb: 3,
                        borderRadius: 3,
                        border: "1px solid",
                        borderColor: "error.light"
                    }}
                >
                    {error}

                    <Box sx={{ mt: 1 }}>
                        <Button
                            color="inherit"
                            size="small"
                            startIcon={<RefreshIcon />}
                            onClick={cargarDashboard}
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
                                    xs: 130,
                                    sm: 150,
                                    md: 165
                                },

                                p: {
                                    xs: 1.5,
                                    sm: 2.5,
                                    md: 3
                                },

                                borderRadius: {
                                    xs: 3,
                                    md: 4
                                },

                                backgroundColor: "#ffffff",

                                border: "1px solid #e2e8f0",

                                boxShadow:
                                    "0 4px 18px rgba(15, 23, 42, 0.04)",

                                transition:
                                    "transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease",

                                "@media (hover: hover) and (pointer: fine)": {
                                    "&:hover": {
                                        transform: "translateY(-5px)",

                                        boxShadow:
                                            "0 12px 30px rgba(30, 86, 49, 0.10)",

                                        borderColor:
                                            "rgba(30, 86, 49, 0.30)"
                                    }
                                },

                                "&::before": {
                                    content: '""',
                                    position: "absolute",
                                    left: 0,
                                    top: 0,
                                    bottom: 0,
                                    width: "4px",
                                    backgroundColor: LOGO_GREEN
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

                                    gap: {
                                        xs: 1,
                                        sm: 2
                                    }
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
                                            xs: 34,
                                            sm: 46,
                                            md: 54
                                        },

                                        height: {
                                            xs: 34,
                                            sm: 46,
                                            md: 54
                                        },

                                        flexShrink: 0,

                                        borderRadius: {
                                            xs: "10px",
                                            md: "16px"
                                        },

                                        backgroundColor:
                                            "rgba(30, 86, 49, 0.08)",

                                        color: LOGO_GREEN,

                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",

                                        "& svg": {
                                            fontSize: {
                                                xs: 20,
                                                sm: 24,
                                                md: 28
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
                                            fontWeight: 700,
                                            color: "#64748b",
                                            textTransform: "uppercase",
                                            overflowWrap: "anywhere",

                                            letterSpacing: {
                                                xs: "0.02em",
                                                md: "0.06em"
                                            },

                                            fontSize: {
                                                xs: "0.65rem",
                                                sm: "0.72rem"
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
                                            color: "#1e293b",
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

                                            mt: {
                                                xs: 1,
                                                md: 1.5
                                            },

                                            color: "#64748b",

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
                        </Paper>
                    ))}
                </Box>
            )}
        </Box>
    );
}