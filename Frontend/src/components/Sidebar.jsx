import {
    Box,
    Drawer,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Typography,
    IconButton,
    useMediaQuery
} from "@mui/material";

import { useTheme } from "@mui/material/styles";

import {
    useNavigate,
    useLocation
} from "react-router-dom";

import HomeIcon from "@mui/icons-material/Home";
import PersonIcon from "@mui/icons-material/Person";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import CategoryIcon from "@mui/icons-material/Category";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import ReceiptIcon from "@mui/icons-material/Receipt";
import SecurityIcon from "@mui/icons-material/Security";
import PrecisionManufacturingIcon from "@mui/icons-material/PrecisionManufacturing";
import WaterIcon from "@mui/icons-material/Water";
import LocalGasStationIcon from "@mui/icons-material/LocalGasStation";
import SettingsIcon from "@mui/icons-material/Settings";
import CloseIcon from "@mui/icons-material/Close";

import {
    DRAWER_WIDTH,
    NAVBAR_HEIGHT,
    LOGO_GREEN
} from "../layouts/layoutConfig";
import {
    canAccess,
    getRole,
    isValidRole
} from "../utils/permissions";
const menuSections = [
    {
        title: "Principal",
        items: [
            {
                text: "Inicio",
                icon: <HomeIcon />,
                path: "/dashboard",
                module: null
            }
        ]
    },
    {
        title: "Catálogos",
        items: [
            {
                text: "Clientes",
                icon: <PersonIcon />,
                path: "/dashboard/clientes",
                module: "clientes"
            },
            {
                text: "Proveedores",
                icon: <LocalShippingIcon />,
                path: "/dashboard/proveedores",
                module: "proveedores"
            },
            {
                text: "Insumos",
                icon: <Inventory2Icon />,
                path: "/dashboard/insumos",
                module: "insumos"
            },
            {
                text: "Productos",
                icon: <CategoryIcon />,
                path: "/dashboard/productos",
                module: "productos"
            },
            {
                text: "Vehículos",
                icon: <LocalShippingIcon />,
                path: "/dashboard/vehiculos",
                module: "vehiculos"
            },
            {
                text: "Estanques",
                icon: <WaterIcon />,
                path: "/dashboard/estanques",
                module: "estanques"
            }
        ]
    },
    {
        title: "Operaciones",
        items: [
            {
                text: "Compras",
                icon: <ShoppingCartIcon />,
                path: "/dashboard/compras",
                module: "compras"
            },
            {
                text: "Ventas",
                icon: <ReceiptIcon />,
                path: "/dashboard/ventas",
                module: "ventas"
            },
            {
                text: "Producción",
                icon: <Inventory2Icon />,
                path: "/dashboard/producciones",
                module: "producciones"
            },
            {
                text: "Control de Estanques",
                icon: <WaterIcon />,
                path: "/dashboard/control_estanque",
                module: "control_estanque"
            },
            {
                text: "Carga de Combustible",
                icon: <LocalGasStationIcon />,
                path: "/dashboard/carga_combustibles",
                module: "carga_combustibles"
            },
            {
                text: "Maquinarias",
                icon: <PrecisionManufacturingIcon />,
                path: "/dashboard/maquinarias",
                module: "maquinarias"
            },
            {
                text: "Control de Maquinaria",
                icon: <SettingsIcon />,
                path: "/dashboard/control_maquinaria",
                module: "control_maquinaria"
            }
        ]
    },
    {
        title: "Seguridad",
        items: [
            {
                text: "Usuarios",
                icon: <SecurityIcon />,
                path: "/dashboard/usuarios",
                module: "usuarios"
            }
        ]
    }
];

export default function Sidebar({
                                    mobileOpen,
                                    onClose
                                }) {

    const navigate = useNavigate();
    const location = useLocation();

    const theme = useTheme();

    const rol = getRole();

    const visibleMenuSections = menuSections.map((section) => ({
            ...section,

            items: section.items.filter((item) => {
                if (!isValidRole(rol)) return false;

                if (item.module === null) return true;

                return canAccess(item.module);
            })
        }))
        .filter((section) => section.items.length > 0);

    const isDesktop = useMediaQuery(
        theme.breakpoints.up("md")
    );

    const handleNavigation = (path) => {
        navigate(path);

        if (!isDesktop) {
            onClose();
        }
    };

    return (
        <Drawer
            variant={isDesktop ? "permanent" : "temporary"}
            open={isDesktop || mobileOpen}
            onClose={onClose}
            sx={{
                width: { xs: 0, md: DRAWER_WIDTH },
                flexShrink: 0,

                "& .MuiDrawer-paper": {
                    width: DRAWER_WIDTH,
                    maxWidth: "85vw",
                    boxSizing: "border-box",
                    backgroundColor: "#0f172a",
                    color: "#ffffff",
                    borderRight: "1px solid #1e293b",
                    top: {
                        xs: 0,
                        md: `${NAVBAR_HEIGHT}px`
                    },
                    height: {
                        xs: "100%",
                        md: `calc(100% - ${NAVBAR_HEIGHT}px)`
                    },
                    overflowY: "auto",
                    overflowX: "hidden",

                    scrollbarWidth: "thin",
                    scrollbarColor: "#334155 transparent",

                    "&::-webkit-scrollbar": {
                        width: "5px"
                    },

                    "&::-webkit-scrollbar-track": {
                        backgroundColor: "transparent"
                    },

                    "&::-webkit-scrollbar-thumb": {
                        backgroundColor: "#1e293b",
                        borderRadius: "10px"
                    },

                    "&::-webkit-scrollbar-thumb:hover": {
                        backgroundColor: "#334155"
                    }
                }
            }}
        >
            {/* Encabezado exclusivo del menú móvil */}

            {!isDesktop && (
                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        minHeight: NAVBAR_HEIGHT,
                        px: 2,
                        borderBottom: "1px solid #1e293b"
                    }}
                >
                    <Typography
                        variant="subtitle1"
                        sx={{ fontWeight: 800 }}
                    >
                        GASPRYMAR IMS
                    </Typography>

                    <IconButton
                        onClick={onClose}
                        aria-label="Cerrar menú"
                        sx={{ color: "#cbd5e1" }}
                    >
                        <CloseIcon />
                    </IconButton>
                </Box>
            )}

            {/* Navegación principal */}

            <Box
                component="nav"
                aria-label="Navegación principal"
                sx={{
                    py: 2,
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.5
                }}
            >
                {visibleMenuSections.map((section) => (
                    <Box
                        key={section.title}
                        sx={{ px: 2 }}
                    >
                        <Typography
                            variant="caption"
                            sx={{
                                color: "#94a3b8",
                                fontWeight: 700,
                                letterSpacing: "0.08em",
                                px: 1.5,
                                textTransform: "uppercase",
                                fontSize: "0.68rem"
                            }}
                        >
                            {section.title}
                        </Typography>

                        <List
                            sx={{
                                pt: 0.75,
                                pb: 0,
                                display: "flex",
                                flexDirection: "column",
                                gap: 0.5
                            }}
                        >
                            {section.items.map((item) => {

                                const isActive =
                                    location.pathname === item.path;

                                return (
                                    <ListItem
                                        key={item.path}
                                        disablePadding
                                    >
                                        <ListItemButton
                                            selected={isActive}
                                            aria-current={
                                                isActive ? "page" : undefined
                                            }
                                            onClick={() =>
                                                handleNavigation(item.path)
                                            }
                                            sx={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 1.5,
                                                py: 0.9,
                                                px: 2,
                                                minHeight: 44,
                                                borderRadius: "12px",
                                                transition: "all 0.2s ease-in-out",

                                                "&.Mui-selected": {
                                                    backgroundColor: LOGO_GREEN,
                                                    boxShadow: "0px 4px 12px rgba(30,86,49,0.35)"
                                                },

                                                "&.Mui-selected:hover": {
                                                    backgroundColor: LOGO_GREEN
                                                },

                                                "&:hover": {
                                                    backgroundColor: "rgba(255,255,255,0.04)",
                                                    transform: {
                                                        xs: "none",
                                                        md: "translateX(3px)"
                                                    }
                                                }
                                            }}
                                        >
                                            <ListItemIcon
                                                sx={{
                                                    minWidth: "auto",
                                                    color: isActive
                                                        ? "#ffffff"
                                                        : "#94a3b8"
                                                }}
                                            >
                                                {item.icon}
                                            </ListItemIcon>

                                            <ListItemText
                                                primary={item.text}
                                                slotProps={{
                                                    primary: {
                                                        sx: {
                                                            fontSize: "0.83rem",
                                                            fontWeight: isActive ? 600 : 400,
                                                            color: isActive
                                                                ? "#ffffff"
                                                                : "#cbd5e1",
                                                            letterSpacing: "0.1px"
                                                        }
                                                    }
                                                }}
                                            />
                                        </ListItemButton>
                                    </ListItem>
                                );
                            })}
                        </List>
                    </Box>
                ))}
            </Box>
        </Drawer>
    );
}