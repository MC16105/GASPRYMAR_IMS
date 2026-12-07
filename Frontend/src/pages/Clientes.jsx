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
    listarClientes,
    crearCliente,
    actualizarCliente,
    eliminarCliente
} from "../services/clienteService";

import { useNotification } from "../contexts/NotificationContext";
import { LOGO_GREEN } from "../layouts/layoutConfig";
import { canCreate, canUpdate, canDelete } from "../utils/permissions";

const MODULE = "clientes";
const ACCENT = "#1e5631";
const TINT = "#dcfce7";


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


export default function Clientes() {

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

    const [clientes, setClientes] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const pagination = usePagination(clientes, 10);

    // Estados del formulario

    const [openModal, setOpenModal] = useState(false);

    const [clienteActual, setClienteActual] =
        useState({ ...initialState });

    const [isEditing, setIsEditing] = useState(false);

    const [guardando, setGuardando] = useState(false);


    // Estados de eliminación

    const [clienteEliminar, setClienteEliminar] =
        useState(null);

    const [eliminando, setEliminando] = useState(false);


    // Carga inicial

    useEffect(() => {
        cargarClientes();
    }, []);


    // Listar clientes

    const cargarClientes = async () => {

        try {

            setCargando(true);
            setError("");

            const respuesta = await listarClientes();

            setClientes(respuesta.data);

        } catch (err) {

            console.error(
                "Error cargando clientes:",
                err
            );

            setError(
                "No se pudieron cargar los clientes."
            );

        } finally {

            setCargando(false);
        }
    };


    // Abrir formulario de creación

    const handleAbrirCrear = () => {
        if (!canCreate(MODULE)) return;

        setClienteActual({ ...initialState });

        setIsEditing(false);

        setOpenModal(true);
    };


    // Abrir formulario de edición

    const handleAbrirEditar = (cliente) => {
        if (!canUpdate(MODULE)) return;

        setClienteActual({ ...cliente });

        setIsEditing(true);

        setOpenModal(true);
    };


    // Cerrar formulario

    const handleCerrarModal = () => {

        setOpenModal(false);

        setClienteActual({ ...initialState });

        setIsEditing(false);
    };


    // Actualizar campos del formulario

    const handleChange = (e) => {

        const { name, value } = e.target;

        setClienteActual((previous) => ({
            ...previous,
            [name]: value
        }));
    };


    // Crear o actualizar cliente

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (guardando || !(isEditing ? canUpdate(MODULE) : canCreate(MODULE))) return;

        setGuardando(true);

        try {

            if (isEditing) {

                await actualizarCliente(
                    clienteActual.id,
                    clienteActual
                );

                notify(
                    "Cliente actualizado correctamente.",
                    "success"
                );

            } else {

                await crearCliente(clienteActual);

                notify(
                    "Cliente registrado correctamente.",
                    "success"
                );
            }

            handleCerrarModal();

            await cargarClientes();

        } catch (err) {

            console.error(
                "Error guardando cliente:",
                err
            );

            notify(
                "No se pudo guardar el cliente.",
                "error"
            );

        } finally {

            setGuardando(false);
        }
    };


    // Abrir confirmación de eliminación

    const handleAbrirEliminar = (cliente) => {
        if (!canDelete(MODULE)) return;

        setClienteEliminar(cliente);
    };


    // Cerrar confirmación de eliminación

    const handleCerrarEliminar = () => {

        if (eliminando) return;

        setClienteEliminar(null);
    };


    // Eliminar cliente

    const handleEliminar = async () => {

        if (!clienteEliminar || eliminando || !canDelete(MODULE)) return;

        setEliminando(true);

        try {

            await eliminarCliente(
                clienteEliminar.id
            );

            notify(
                "Cliente eliminado correctamente.",
                "success"
            );

            setClienteEliminar(null);

            await cargarClientes();

        } catch (err) {

            console.error(
                "Error eliminando cliente:",
                err
            );

            notify(
                "No se pudo eliminar el cliente.",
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
                        Directorio de Clientes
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
                        Gestión y control de cartera
                        de clientes de GASPRYMAR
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
                        Nuevo Cliente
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

                            onClick={cargarClientes}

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
                    <Typography sx={{ fontWeight: 800, color: ACCENT }}>Clientes registrados</Typography>
                    {!cargando && !error && <Typography sx={{ bgcolor: TINT, color: ACCENT, px: 1.5, py: 0.5, borderRadius: 2, fontWeight: 700 }}>{clientes.length} registros</Typography>}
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
                            aria-label="Cargando clientes"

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
                                aria-label="Directorio de clientes"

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

                                    {pagination.registrosPaginados.map((cliente, index) => (

                                        <TableRow
                                            key={cliente.id}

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
                                                #{cliente.id}
                                            </TableCell>


                                            <TableCell
                                                sx={{
                                                    color: "#1e293b",

                                                    fontWeight: 600,

                                                    minWidth: 150
                                                }}
                                            >
                                                {cliente.nombreRazonSocial}
                                            </TableCell>


                                            <TableCell
                                                sx={{
                                                    color: "#334155",

                                                    whiteSpace: "nowrap"
                                                }}
                                            >
                                                {cliente.duiNit || "N/D"}
                                            </TableCell>


                                            <TableCell
                                                sx={{
                                                    color: "#334155",

                                                    whiteSpace: "nowrap"
                                                }}
                                            >
                                                {cliente.nrc || "N/D"}
                                            </TableCell>


                                            <TableCell
                                                sx={{
                                                    color: "#334155",

                                                    minWidth: 150
                                                }}
                                            >
                                                {cliente.direccion || "N/D"}
                                            </TableCell>


                                            <TableCell
                                                sx={{
                                                    color: "#334155",

                                                    whiteSpace: "nowrap"
                                                }}
                                            >
                                                {cliente.telefono || "N/D"}
                                            </TableCell>


                                            <TableCell
                                                sx={{
                                                    color: "#334155"
                                                }}
                                            >
                                                {cliente.correo || "N/D"}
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
                                                                        `Editar ${cliente.nombreRazonSocial}`
                                                                    }

                                                                    onClick={() =>
                                                                        handleAbrirEditar(
                                                                            cliente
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
                                                                        `Eliminar ${cliente.nombreRazonSocial}`
                                                                    }

                                                                    onClick={() =>
                                                                        handleAbrirEliminar(
                                                                            cliente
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

                                    {clientes.length === 0 && (

                                        <TableRow>

                                            <TableCell
                                                colSpan={columnasVisibles.length}

                                                align="center"

                                                sx={{
                                                    py: 6,

                                                    color: "#94a3b8"
                                                }}
                                            >
                                                No hay clientes registrados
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

                aria-labelledby="cliente-dialog-title"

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
                        id="cliente-dialog-title"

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
                                ? "Editar Información del Cliente"
                                : "Registrar Nuevo Cliente"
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
                                        clienteActual[campo.name] ?? ""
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

                                    aria-label="Guardando cliente"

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
                open={Boolean(clienteEliminar) && puedeEliminar}

                onClose={handleCerrarEliminar}

                fullWidth

                maxWidth="xs"

                disableEscapeKeyDown={eliminando}

                aria-labelledby="eliminar-cliente-title"

                aria-describedby="eliminar-cliente-description"

                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: 4
                        }
                    }
                }}
            >

                <DialogTitle
                    id="eliminar-cliente-title"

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

                    Eliminar Cliente

                </DialogTitle>


                <DialogContent>

                    <DialogContentText
                        id="eliminar-cliente-description"

                        sx={{
                            color: "#64748b"
                        }}
                    >

                        ¿Deseas eliminar al cliente{" "}

                        <strong>
                            {clienteEliminar?.nombreRazonSocial}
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
                        El cliente dejará de aparecer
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

                                aria-label="Eliminando cliente"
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
