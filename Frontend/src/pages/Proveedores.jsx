import { useEffect, useState } from "react";
import usePagination from "../hooks/usePagination";
import TablePagination from "../components/TablePagination";
import {
    Box,
    Typography,
    Paper,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    IconButton,
    CircularProgress,
    Alert,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    DialogContentText,
    TextField,
    Tooltip,
    useMediaQuery
} from "@mui/material";

import { useTheme } from "@mui/material/styles";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import RefreshIcon from "@mui/icons-material/Refresh";

import {
    listarProveedor,
    crearProveedor,
    actualizarProveedor,
    eliminarProveedor
} from "../services/proveedorService";

import { useNotification } from "../contexts/NotificationContext";
import { LOGO_GREEN } from "../layouts/layoutConfig";
import { canCreate, canUpdate, canDelete } from "../utils/permissions";

const MODULE = "proveedores";
const ACCENT = LOGO_GREEN;
const TINT = "#dcfce7";


const obtenerMensajeError = (err, mensajeDefault) => {
    const data = err.response?.data;
    if (typeof data?.message === "string" && data.message.trim()) return data.message;
    if (typeof data?.mensaje === "string" && data.mensaje.trim()) return data.mensaje;
    return mensajeDefault;
};

// Estado inicial del formulario

const initialState = {
    nombreRazonSocial: "",
    duiNit: "",
    nrc: "",
    direccion: "",
    telefono: "",
    correo: ""
};


// Configuración de los campos

const campos = [
    {
        name: "nombreRazonSocial",
        label: "Nombre / Razón Social",
        required: true
    },
    {
        name: "duiNit",
        label: "DUI / NIT",
        required: true
    },
    {
        name: "nrc",
        label: "NRC",
        required: true
    },
    {
        name: "direccion",
        label: "Dirección",
        required: true
    },
    {
        name: "telefono",
        label: "Teléfono",
        type: "tel"
    },
    {
        name: "correo",
        label: "Correo Electrónico",
        type: "email"
    }
];


// Configuración de las columnas

const columnas = [
    "ID",
    "Nombre / Razón Social",
    "DUI / NIT",
    "NRC",
    "Dirección",
    "Teléfono",
    "Correo",
    "Acciones"
];


export default function Proveedores() {

    // Configuración general

    const notify = useNotification();
    const puedeCrear = canCreate(MODULE);
    const puedeEditar = canUpdate(MODULE);
    const puedeEliminar = canDelete(MODULE);
    const mostrarAcciones = puedeEditar || puedeEliminar;
    const columnasVisibles = columnas.filter(c => c !== "Acciones" || mostrarAcciones);

    const theme = useTheme();

    const isMobile = useMediaQuery(
        theme.breakpoints.down("sm")
    );

    // Estados de la tabla

    const [proveedores, setProveedores] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const pagination = usePagination(proveedores, 10);

    // Estados del formulario

    const [openModal, setOpenModal] = useState(false);

    const [proveedorActual, setProveedorActual] =
        useState({ ...initialState });

    const [isEditing, setIsEditing] = useState(false);

    const [guardando, setGuardando] = useState(false);


    // Estados de eliminación

    const [proveedorEliminar, setProveedorEliminar] =
        useState(null);

    const [eliminando, setEliminando] = useState(false);


    // Carga inicial

    useEffect(() => {
        cargarProveedores();
    }, []);


    // Listar proveedores

    const cargarProveedores = async () => {

        try {

            setCargando(true);
            setError("");

            const respuesta = await listarProveedor();

            setProveedores(respuesta.data);
            return true;

        } catch (err) {

            console.error(
                "Error cargando proveedores:",
                err
            );

            setError(
                obtenerMensajeError(err, "No se pudieron cargar los proveedores.")
            );
            return false;

        } finally {

            setCargando(false);
        }
    };


    // Abrir formulario de creación

    const handleAbrirCrear = () => {
        if (!canCreate(MODULE)) return;

        setProveedorActual({ ...initialState });

        setIsEditing(false);

        setOpenModal(true);
    };


    // Abrir formulario de edición

    const handleAbrirEditar = (proveedor) => {
        if (!canUpdate(MODULE)) return;

        setProveedorActual({ ...proveedor });

        setIsEditing(true);

        setOpenModal(true);
    };


    // Cerrar formulario

    const handleCerrarModal = () => {

        setOpenModal(false);

        setProveedorActual({ ...initialState });

        setIsEditing(false);
    };


    // Actualizar campos del formulario

    const handleChange = (e) => {

        const { name, value } = e.target;

        setProveedorActual((previous) => ({
            ...previous,
            [name]: value
        }));
    };


    // Crear o actualizar proveedor

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (guardando || !(isEditing ? canUpdate(MODULE) : canCreate(MODULE))) return;

        setGuardando(true);

        try {

            if (isEditing) {

                await actualizarProveedor(
                    proveedorActual.id,
                    proveedorActual
                );

                notify(
                    "Proveedor actualizado correctamente.",
                    "success"
                );

            } else {

                await crearProveedor(proveedorActual);

                notify(
                    "Proveedor registrado correctamente.",
                    "success"
                );
            }

            handleCerrarModal();

            if (!(await cargarProveedores())) {
                notify("Operación realizada, pero no se pudo actualizar el listado.", "warning");
            }

        } catch (err) {

            console.error(
                "Error guardando proveedor:",
                err
            );

            notify(
                obtenerMensajeError(err, "No se pudo guardar el proveedor."),
                "error"
            );

        } finally {

            setGuardando(false);
        }
    };


    // Abrir confirmación de eliminación

    const handleAbrirEliminar = (proveedor) => {
        if (!canDelete(MODULE)) return;

        setProveedorEliminar(proveedor);
    };


    // Cerrar confirmación de eliminación

    const handleCerrarEliminar = () => {

        if (eliminando) return;

        setProveedorEliminar(null);
    };


    // Eliminar proveedor

    const handleEliminar = async () => {

        if (!proveedorEliminar || eliminando || !canDelete(MODULE)) return;

        setEliminando(true);

        try {

            await eliminarProveedor(
                proveedorEliminar.id
            );

            notify(
                "Proveedor eliminado correctamente.",
                "success"
            );

            setProveedorEliminar(null);

            if (!(await cargarProveedores())) {
                notify("Operación realizada, pero no se pudo actualizar el listado.", "warning");
            }

        } catch (err) {

            console.error(
                "Error eliminando proveedor:",
                err
            );

            notify(
                obtenerMensajeError(err, "No se pudo eliminar el proveedor."),
                "error"
            );

        } finally {

            setEliminando(false);
        }
    };


    return (

        <Box
            sx={{
                p: { xs: 0, sm: 1 },
                minWidth: 0
            }}
        >

            {/* =========================
                CABECERA
            ========================= */}

            <Box
                sx={{
                    display: "flex",

                    flexDirection: {
                        xs: "column",
                        sm: "row"
                    },

                    justifyContent: "space-between",

                    alignItems: {
                        xs: "stretch",
                        sm: "center"
                    },

                    gap: 2,

                    mb: { xs: 2.5, md: 4 },

                    background: "linear-gradient(135deg, #0f172a 0%, #14532d 65%, #1e5631 100%)",

                    p: { xs: 2, md: 3 },

                    borderRadius: 4,

                    boxShadow:
                        "0px 2px 4px rgba(0,0,0,0.02)",

                    border: "1px solid #1e5631"
                }}
            >

                <Box sx={{ minWidth: 0 }}>

                    <Typography
                        component="h1"
                        variant="h5"
                        sx={{
                            fontWeight: 800,

                            color: "#ffffff",

                            letterSpacing: "-0.5px",

                            fontSize: {
                                xs: "1.25rem",
                                sm: "1.5rem"
                            }
                        }}
                    >
                        Directorio de Proveedores
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{
                            color: "#dcfce7",
                            mt: 0.5,

                            fontSize: {
                                xs: "0.8rem",
                                sm: "0.875rem"
                            }
                        }}
                    >
                        Gestión y control de proveedores de GASPRYMAR
                    </Typography>

                </Box>


                {puedeCrear && (
                    <Button
                        variant="outlined"

                        startIcon={<AddIcon />}

                        onClick={handleAbrirCrear}

                        sx={{
                            width: {
                                xs: "100%",
                                sm: "auto"
                            },

                            flexShrink: 0,

                            fontWeight: 600,

                            color: ACCENT,

                            borderColor: ACCENT,

                            backgroundColor: "#ffffff",

                            borderRadius: "10px",

                            px: 3,
                            py: 1,

                            textTransform: "none",

                            boxShadow: "none",

                            "&:hover": {

                                backgroundColor:
                                TINT,

                                borderColor: ACCENT
                            }
                        }}
                    >
                        Nuevo Proveedor
                    </Button>
                )}

            </Box>


            {/* =========================
                ERROR DE CARGA
            ========================= */}

            {error && (

                <Alert
                    severity="error"

                    sx={{
                        mb: 3,
                        borderRadius: 2
                    }}
                >

                    {error}

                    <Box sx={{ mt: 1 }}>

                        <Button
                            size="small"

                            color="inherit"

                            startIcon={<RefreshIcon />}

                            onClick={cargarProveedores}

                            disabled={cargando}
                        >
                            Reintentar
                        </Button>

                    </Box>

                </Alert>

            )}


            {/* =========================
                TABLA DE CLIENTES
            ========================= */}

            <Paper
                elevation={0}

                sx={{
                    width: "100%",
                    minWidth: 0,

                    borderRadius: 4,

                    overflow: "hidden",

                    border: "1px solid #e2e8f0",

                    boxShadow:
                        "0px 4px 20px rgba(0,0,0,0.03)"
                }}
            >

                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap", p: 2, borderBottom: `1px solid ${TINT}` }}>
                    <Typography sx={{ fontWeight: 800, color: ACCENT }}>Proveedores registrados</Typography>
                    {!cargando && !error && <Typography sx={{ bgcolor: TINT, color: ACCENT, px: 1.5, py: 0.5, borderRadius: 2, fontWeight: 700 }}>{proveedores.length} registros</Typography>}
                </Box>
                {cargando ? (

                    <Box
                        sx={{
                            display: "flex",

                            justifyContent: "center",

                            alignItems: "center",

                            p: 6
                        }}
                    >

                        <CircularProgress
                            aria-label="Cargando proveedores"

                            sx={{
                                color: LOGO_GREEN
                            }}
                        />

                    </Box>

                ) : !error ? (

                    <>

                        {/* Información para móviles */}

                        {isMobile && (

                            <Box
                                sx={{
                                    px: 2,
                                    py: 1,

                                    backgroundColor: TINT,

                                    borderBottom:
                                        "1px solid #e2e8f0"
                                }}
                            >

                                <Typography
                                    variant="caption"

                                    sx={{
                                        color: "#64748b"
                                    }}
                                >
                                    Deslice horizontalmente
                                    para ver todos los datos.
                                </Typography>

                            </Box>

                        )}


                        <TableContainer
                            sx={{
                                width: "100%",
                                maxWidth: "100%",

                                overflowX: "auto"
                            }}
                        >

                            <Table
                                aria-label="Directorio de proveedores"

                                size={
                                    isMobile
                                        ? "small"
                                        : "medium"
                                }

                                sx={{
                                    minWidth: 850
                                }}
                            >

                                {/* Encabezados */}

                                <TableHead
                                    sx={{
                                        backgroundColor: TINT
                                    }}
                                >

                                    <TableRow>

                                        {columnasVisibles.map((columna) => (

                                            <TableCell
                                                key={columna}

                                                align={
                                                    columna === "Acciones"
                                                        ? "center"
                                                        : "left"
                                                }

                                                sx={{
                                                    fontWeight: 700,

                                                    color: "#14532d",

                                                    py: 2,

                                                    whiteSpace: "nowrap"
                                                }}
                                            >
                                                {columna}
                                            </TableCell>

                                        ))}

                                    </TableRow>

                                </TableHead>


                                {/* Registros */}

                                <TableBody>

                                    {pagination.registrosPaginados.map((proveedor, index) => (

                                        <TableRow
                                            key={proveedor.id}

                                            sx={{
                                                backgroundColor:
                                                    index % 2 === 0
                                                        ? "#ffffff"
                                                        : "#f0fdf4",

                                                "&:hover": {
                                                    backgroundColor:
                                                        "#dcfce7"
                                                },

                                                transition:
                                                    "background-color 0.2s"
                                            }}
                                        >

                                            <TableCell
                                                sx={{
                                                    color: "#64748b",
                                                    fontWeight: 500
                                                }}
                                            >
                                                #{proveedor.id}
                                            </TableCell>


                                            <TableCell
                                                sx={{
                                                    color: "#1e293b",

                                                    fontWeight: 600,

                                                    minWidth: 150
                                                }}
                                            >
                                                {proveedor.nombreRazonSocial}
                                            </TableCell>


                                            <TableCell
                                                sx={{
                                                    color: "#334155",

                                                    whiteSpace: "nowrap"
                                                }}
                                            >
                                                {proveedor.duiNit || "N/D"}
                                            </TableCell>


                                            <TableCell
                                                sx={{
                                                    color: "#334155",

                                                    whiteSpace: "nowrap"
                                                }}
                                            >
                                                {proveedor.nrc || "N/D"}
                                            </TableCell>


                                            <TableCell
                                                sx={{
                                                    color: "#334155",

                                                    minWidth: 150
                                                }}
                                            >
                                                {proveedor.direccion || "N/D"}
                                            </TableCell>


                                            <TableCell
                                                sx={{
                                                    color: "#334155",

                                                    whiteSpace: "nowrap"
                                                }}
                                            >
                                                {proveedor.telefono || "N/D"}
                                            </TableCell>


                                            <TableCell
                                                sx={{
                                                    color: "#334155"
                                                }}
                                            >
                                                {proveedor.correo || "N/D"}
                                            </TableCell>


                                            {/* Acciones */}

                                            {mostrarAcciones && (
                                                <TableCell align="center">

                                                    <Box
                                                        sx={{
                                                            display: "flex",

                                                            justifyContent: "center",

                                                            gap: 1
                                                        }}
                                                    >

                                                        {puedeEditar && (
                                                            <Tooltip title="Editar">

                                                                <IconButton
                                                                    size="small"

                                                                    aria-label={
                                                                        `Editar ${proveedor.nombreRazonSocial}`
                                                                    }

                                                                    onClick={() =>
                                                                        handleAbrirEditar(
                                                                            proveedor
                                                                        )
                                                                    }

                                                                    sx={{
                                                                        color: "#3b82f6",

                                                                        backgroundColor:
                                                                            "rgba(59,130,246,0.08)",

                                                                        "&:hover": {
                                                                            backgroundColor:
                                                                                "rgba(59,130,246,0.15)"
                                                                        }
                                                                    }}
                                                                >

                                                                    <EditIcon
                                                                        fontSize="small"
                                                                    />

                                                                </IconButton>

                                                            </Tooltip>
                                                        )}


                                                        {puedeEliminar && (
                                                            <Tooltip title="Eliminar">

                                                                <IconButton
                                                                    size="small"

                                                                    aria-label={
                                                                        `Eliminar ${proveedor.nombreRazonSocial}`
                                                                    }

                                                                    onClick={() =>
                                                                        handleAbrirEliminar(
                                                                            proveedor
                                                                        )
                                                                    }

                                                                    sx={{
                                                                        color: "#ef4444",

                                                                        backgroundColor:
                                                                            "rgba(239,68,68,0.08)",

                                                                        "&:hover": {
                                                                            backgroundColor:
                                                                                "rgba(239,68,68,0.15)"
                                                                        }
                                                                    }}
                                                                >

                                                                    <DeleteIcon
                                                                        fontSize="small"
                                                                    />

                                                                </IconButton>

                                                            </Tooltip>
                                                        )}

                                                    </Box>

                                                </TableCell>
                                            )}

                                        </TableRow>

                                    ))}


                                    {/* Tabla vacía */}

                                    {proveedores.length === 0 && (

                                        <TableRow>

                                            <TableCell
                                                colSpan={columnasVisibles.length}

                                                align="center"

                                                sx={{
                                                    py: 6,

                                                    color: "#94a3b8"
                                                }}
                                            >
                                                No hay proveedores registrados
                                                en este momento.
                                            </TableCell>

                                        </TableRow>

                                    )}

                                </TableBody>

                            </Table>

                        </TableContainer>

                        <Box sx={{ "& .MuiPaginationItem-root.Mui-selected": { bgcolor: ACCENT, color: "#fff", "&:hover": { bgcolor: "#14532d" } } }}>
                            <TablePagination pagination={pagination} />
                        </Box>


                    </>

                ) : null}

            </Paper>


            {/* =========================
                FORMULARIO DE CLIENTES
            ========================= */}

            <Dialog
                open={openModal && (isEditing ? puedeEditar : puedeCrear)}

                onClose={() => {

                    if (!guardando) {
                        handleCerrarModal();
                    }

                }}

                fullWidth

                fullScreen={isMobile}

                maxWidth="sm"

                scroll="paper"

                disableEscapeKeyDown={guardando}

                aria-labelledby="proveedor-dialog-title"

                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: {
                                xs: 0,
                                sm: 4
                            },

                            p: {
                                xs: 0,
                                sm: 1
                            }
                        }
                    }
                }}
            >

                <Box
                    component="form"

                    onSubmit={handleSubmit}

                    sx={{
                        display: "flex",

                        flexDirection: "column",

                        flex: 1,

                        minHeight: 0
                    }}
                >

                    {/* Título */}

                    <DialogTitle
                        id="proveedor-dialog-title"

                        sx={{
                            display: "flex",

                            alignItems: "center",

                            gap: 1.5,

                            px: { xs: 2, sm: 3 },

                            pt: 2.5,
                            pb: 2,

                            borderBottom:
                                "1px solid #e2e8f0"
                        }}
                    >

                        <PersonAddAlt1Icon
                            sx={{
                                color: ACCENT,

                                flexShrink: 0
                            }}
                        />

                        <Typography
                            component="span"

                            variant="h6"

                            sx={{
                                fontWeight: 700,

                                color: "#1e293b",

                                fontSize: {
                                    xs: "1.1rem",
                                    sm: "1.25rem"
                                }
                            }}
                        >

                            {isEditing
                                ? "Editar Información del Proveedor"
                                : "Registrar Nuevo Proveedor"
                            }

                        </Typography>

                    </DialogTitle>


                    {/* Campos */}

                    <DialogContent
                        sx={{
                            px: { xs: 2, sm: 3 },

                            py: 2,

                            flex: 1,

                            overflowY: "auto"
                        }}
                    >

                        <Box
                            sx={{
                                display: "flex",

                                flexDirection: "column",

                                gap: 2.5,

                                pt: 1
                            }}
                        >

                            {campos.map((campo) => (

                                <TextField
                                    key={campo.name}

                                    name={campo.name}

                                    label={campo.label}

                                    type={campo.type || "text"}

                                    required={campo.required || false}

                                    fullWidth

                                    disabled={guardando}

                                    value={
                                        proveedorActual[campo.name] ?? ""
                                    }

                                    onChange={handleChange}

                                    sx={{
                                        "& .MuiOutlinedInput-root": {
                                            borderRadius: "10px"
                                        }
                                    }}
                                />

                            ))}

                        </Box>

                    </DialogContent>


                    {/* Botones */}

                    <DialogActions
                        sx={{
                            px: { xs: 2, sm: 3 },

                            py: 2,

                            gap: 1,

                            borderTop:
                                "1px solid #e2e8f0"
                        }}
                    >

                        <Button
                            onClick={handleCerrarModal}

                            disabled={guardando}

                            sx={{
                                flex: {
                                    xs: 1,
                                    sm: "initial"
                                },

                                color: "#64748b",

                                textTransform: "none",

                                fontWeight: 600
                            }}
                        >
                            Cancelar
                        </Button>


                        <Button
                            type="submit"

                            variant="outlined"

                            disabled={guardando}

                            sx={{
                                flex: {
                                    xs: 1,
                                    sm: "initial"
                                },

                                minWidth: 110,

                                fontWeight: 600,

                                color: LOGO_GREEN,

                                borderColor: LOGO_GREEN,

                                backgroundColor: "#ffffff",

                                borderRadius: "10px",

                                px: 3,

                                textTransform: "none",

                                "&:hover": {

                                    backgroundColor:
                                        "rgba(30,86,49,0.08)",

                                    borderColor: LOGO_GREEN
                                }
                            }}
                        >

                            {guardando ? (

                                <CircularProgress
                                    size={22}

                                    aria-label="Guardando proveedor"

                                    sx={{
                                        color: LOGO_GREEN
                                    }}
                                />

                            ) : (

                                isEditing
                                    ? "Actualizar"
                                    : "Guardar"

                            )}

                        </Button>

                    </DialogActions>

                </Box>

            </Dialog>


            {/* =========================
                CONFIRMAR ELIMINACIÓN
            ========================= */}

            <Dialog
                open={Boolean(proveedorEliminar) && puedeEliminar}

                onClose={handleCerrarEliminar}

                fullWidth

                maxWidth="xs"

                disableEscapeKeyDown={eliminando}

                aria-labelledby="eliminar-proveedor-title"

                aria-describedby="eliminar-proveedor-description"

                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: 4
                        }
                    }
                }}
            >

                <DialogTitle
                    id="eliminar-proveedor-title"

                    sx={{
                        display: "flex",

                        alignItems: "center",

                        gap: 1.5,

                        fontWeight: 700,

                        color: "#1e293b"
                    }}
                >

                    <DeleteIcon
                        sx={{
                            color: "#ef4444"
                        }}
                    />

                    Eliminar Proveedor

                </DialogTitle>


                <DialogContent>

                    <DialogContentText
                        id="eliminar-proveedor-description"

                        sx={{
                            color: "#64748b"
                        }}
                    >

                        ¿Deseas eliminar al proveedor{" "}

                        <strong>
                            {proveedorEliminar?.nombreRazonSocial}
                        </strong>

                        ?

                    </DialogContentText>

                    <Alert
                        severity="warning"

                        sx={{
                            mt: 2,

                            borderRadius: 2
                        }}
                    >
                        El proveedor dejará de aparecer
                        en el directorio activo.
                    </Alert>

                </DialogContent>


                <DialogActions
                    sx={{
                        px: 3,
                        pb: 3
                    }}
                >

                    <Button
                        onClick={handleCerrarEliminar}

                        disabled={eliminando}

                        sx={{
                            color: "#64748b",

                            textTransform: "none"
                        }}
                    >
                        Cancelar
                    </Button>


                    <Button
                        variant="contained"

                        color="error"

                        onClick={handleEliminar}

                        disabled={eliminando}

                        sx={{
                            minWidth: 100,

                            borderRadius: "10px",

                            textTransform: "none",

                            fontWeight: 600,

                            boxShadow: "none"
                        }}
                    >

                        {eliminando ? (

                            <CircularProgress
                                size={22}

                                color="inherit"

                                aria-label="Eliminando proveedor"
                            />

                        ) : (

                            "Eliminar"

                        )}

                    </Button>

                </DialogActions>

            </Dialog>

        </Box>
    );
}
