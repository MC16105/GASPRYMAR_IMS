import {
    AppBar,
    Toolbar,
    Typography,
    Button,
    Box,
    IconButton,
    Tooltip
} from "@mui/material";

import MenuIcon from "@mui/icons-material/Menu";
import LogoutIcon from "@mui/icons-material/Logout";
import WbSunnyRoundedIcon from "@mui/icons-material/WbSunnyRounded";
import WbTwilightRoundedIcon from "@mui/icons-material/WbTwilightRounded";
import NightsStayRoundedIcon from "@mui/icons-material/NightsStayRounded";

import { useNavigate } from "react-router-dom";

import {
    LOGO_GREEN,
    NAVBAR_HEIGHT
} from "../layouts/layoutConfig";

const obtenerSaludoYIcono = () => {

    const hora = new Date().getHours();

    if (hora >= 6 && hora < 12) {
        return {
            texto: "BUENOS DÍAS",
            icono: (
                <WbSunnyRoundedIcon
                    sx={{ fontSize: 20, color: "#f39c12" }}
                />
            )
        };
    }

    if (hora >= 12 && hora < 19) {
        return {
            texto: "BUENAS TARDES",
            icono: (
                <WbTwilightRoundedIcon
                    sx={{ fontSize: 20, color: "#e67e22" }}
                />
            )
        };
    }

    return {
        texto: "BUENAS NOCHES",
        icono: (
            <NightsStayRoundedIcon
                sx={{ fontSize: 20, color: "#34495e" }}
            />
        )
    };
};

export default function Navbar({
                                   onMenuClick,
                                   mobileOpen
                               }) {

    const navigate = useNavigate();

    const nombreCompleto =
        localStorage.getItem("nombre_completo") || "Usuario";

    const primerNombre = nombreCompleto.split(" ")[0];

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("nombre_completo");

        navigate("/", { replace: true });
    };

    const {
        texto: saludo,
        icono: iconoSaludo
    } = obtenerSaludoYIcono();

    return (
        <AppBar
            position="fixed"
            elevation={0}
            sx={{
                zIndex: (theme) => ({
                    xs: theme.zIndex.appBar,
                    md: theme.zIndex.drawer + 1
                }),
                height: NAVBAR_HEIGHT,
                boxSizing: "border-box",
                backgroundColor: "#ffffff",
                color: LOGO_GREEN,
                boxShadow: "0px 4px 20px rgba(0,0,0,0.05)",
                borderBottom: `3px solid ${LOGO_GREEN}`
            }}
        >
            <Toolbar
                sx={{
                    justifyContent: "space-between",
                    gap: 1,
                    px: { xs: 1.5, sm: 2, md: 4 },
                    minHeight: "0 !important",
                    height: "100%"
                }}
            >
                {/* Menú y título */}

                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: { xs: 0.5, md: 1.5 },
                        minWidth: 0
                    }}
                >
                    <IconButton
                        onClick={onMenuClick}
                        aria-label="Abrir menú de navegación"
                        aria-expanded={mobileOpen}
                        sx={{
                            display: { xs: "inline-flex", md: "none" },
                            color: LOGO_GREEN
                        }}
                    >
                        <MenuIcon />
                    </IconButton>

                    <Box
                        sx={{
                            display: { xs: "none", md: "block" },
                            width: 10,
                            height: 28,
                            backgroundColor: LOGO_GREEN,
                            borderRadius: "4px"
                        }}
                    />

                    <Typography
                        variant="h6"
                        noWrap
                        component="div"
                        sx={{
                            fontWeight: 800,
                            letterSpacing: "-0.5px",
                            fontSize: {
                                xs: "0.95rem",
                                md: "1.25rem"
                            }
                        }}
                    >
                        GASPRYMAR{" "}

                        <Box
                            component="span"
                            sx={{
                                fontWeight: 400,
                                opacity: 0.8
                            }}
                        >
                            IMS
                        </Box>
                    </Typography>
                </Box>

                {/* Saludo dinámico */}

                <Box
                    sx={{
                        display: { xs: "none", sm: "flex" },
                        alignItems: "center",
                        gap: 1.5,
                        minWidth: 0,
                        backgroundColor: "rgba(30,86,49,0.04)",
                        py: 0.75,
                        px: 2,
                        borderRadius: "50px",
                        border: "1px solid rgba(30,86,49,0.08)"
                    }}
                >
                    {iconoSaludo}

                    <Typography
                        variant="caption"
                        noWrap
                        sx={{
                            fontWeight: 700,
                            color: LOGO_GREEN,
                            letterSpacing: "0.5px"
                        }}
                    >
                        {saludo}, {primerNombre.toUpperCase()}
                    </Typography>
                </Box>

                {/* Cierre de sesión en escritorio y tablet */}

                <Button
                    variant="outlined"
                    onClick={handleLogout}
                    startIcon={<LogoutIcon />}
                    sx={{
                        display: { xs: "none", sm: "inline-flex" },
                        flexShrink: 0,
                        fontWeight: 600,
                        color: LOGO_GREEN,
                        borderColor: "rgba(30,86,49,0.3)",
                        backgroundColor: "#ffffff",
                        borderRadius: "50px",
                        py: 0.8,
                        px: { sm: 2, md: 3 },
                        fontSize: "0.85rem",
                        transition: "all 0.2s ease-in-out",

                        "&:hover": {
                            backgroundColor: "rgba(30,86,49,0.08)",
                            borderColor: LOGO_GREEN,
                            boxShadow: "0px 2px 8px rgba(30,86,49,0.15)",
                            transform: "translateY(-1px)"
                        }
                    }}
                >
                    SALIR
                </Button>

                {/* Cierre de sesión en teléfono */}

                <Tooltip title="Cerrar sesión">
                    <IconButton
                        onClick={handleLogout}
                        aria-label="Cerrar sesión"
                        sx={{
                            display: { xs: "inline-flex", sm: "none" },
                            color: LOGO_GREEN
                        }}
                    >
                        <LogoutIcon />
                    </IconButton>
                </Tooltip>

            </Toolbar>
        </AppBar>
    );
}