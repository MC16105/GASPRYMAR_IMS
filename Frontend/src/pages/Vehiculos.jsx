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
    DialogContentText,
    DialogActions,
    TextField,
    Tooltip,
    Chip,
    useMediaQuery
} from "@mui/material";

import { useTheme } from "@mui/material/styles";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import RefreshIcon from "@mui/icons-material/Refresh";

import {
    listarVehiculo,
    crearVehiculo,
    actualizarVehiculo,
    eliminarVehiculo
} from "../services/vehiculoService";

import { useNotification } from "../contexts/NotificationContext";
import { LOGO_GREEN } from "../layouts/layoutConfig";
import { canCreate, canUpdate, canDelete } from "../utils/permissions";

const MODULE = "vehiculos";


// ESTADO INICIAL

const initialState = {
    placa: "",
    marca: "",
    modelo: "",
    clase: "",
    tipo: "",
    anio: "",
    estado: "",
    observaciones: ""
};


// CONFIGURACIÓN DE CAMPOS

const campos = [
    {
        name: "placa",
        label: "Placa",
        required: true
    },
    {
        name: "marca",
        label: "Marca",
        required: true
    },
    {
        name: "modelo",
        label: "Modelo",
        required: true
    },
    {
        name: "clase",
        label: "Clase",
        required: true
    },
    {
        name: "tipo",
        label: "Tipo",
        required: false
    },
    {
        name: "anio",
        label: "Año",
        required: false
    },
    {
        name: "estado",
        label: "Estado",
        required: false,
        fullRow: true
    },
    {
        name: "observaciones",
        label: "Observaciones",
        required: false,
        multiline: true,
        fullRow: true
    }
];


// CONFIGURACIÓN DE COLUMNAS

const columnas = [
    "ID",
    "Placa",
    "Marca",
    "Modelo",
    "Clase",
    "Tipo",
    "Año",
    "Estado",
    "Observaciones",
    "Acciones"
];


// ESTILOS REUTILIZABLES

const buttonStyle = {
    fontWeight: 600,
    color: LOGO_GREEN,
    borderColor: LOGO_GREEN,
    backgroundColor: "#ffffff",
    borderRadius: "10px",
    px: 3,
    py: 1,
    textTransform: "none",
    boxShadow: "none",
    "&:hover": {
        backgroundColor: "rgba(30,86,49,0.08)",
        borderColor: LOGO_GREEN
    }
};

const editButtonStyle = {
    color: "#3b82f6",
    backgroundColor: "rgba(59,130,246,0.08)",
    "&:hover": {
        backgroundColor: "rgba(59,130,246,0.15)"
    }
};

const deleteButtonStyle = {
    color: "#ef4444",
    backgroundColor: "rgba(239,68,68,0.08)",
    "&:hover": {
        backgroundColor: "rgba(239,68,68,0.15)"
    }
};


// MENSAJES DE ERROR

const obtenerMensajeError = (err, mensajeDefault) => {

    const data = err.response?.data;

    if (
        typeof data?.message === "string" &&
        data.message.trim()
    ) {
        return data.message;
    }

    if (
        typeof data?.mensaje === "string" &&
        data.mensaje.trim()
    ) {
        return data.mensaje;
    }

    return mensajeDefault;
};


// ESTADO OPERATIVO DEL VEHÍCULO

const obtenerEstadoVehiculo = (estado) => {

    const texto = String(estado ?? "").trim();

    if (!texto) {
        return {
            label: "Sin especificar",
            color: "default"
        };
    }

    const normalizado = texto
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/_/g, " ")
        .replace(/\s+/g, " ");

    const estadosOperativos = [
        "operativo",
        "disponible",
        "activo",
        "bueno",
        "buen estado"
    ];

    const estadosMantenimiento = [
        "mantenimiento",
        "en mantenimiento",
        "reparacion",
        "en reparacion",
        "regular"
    ];

    const estadosFueraServicio = [
        "fuera de servicio",
        "inoperativo",
        "inactivo",
        "averiado",
        "malo",
        "mal estado",
        "no disponible"
    ];

    if (estadosOperativos.includes(normalizado)) {
        return {
            label: texto,
            color: "success"
        };
    }

    if (estadosMantenimiento.includes(normalizado)) {
        return {
            label: texto,
            color: "warning"
        };
    }

    if (estadosFueraServicio.includes(normalizado)) {
        return {
            label: texto,
            color: "error"
        };
    }

    return {
        label: texto,
        color: "default"
    };
};


export default function Vehiculos() {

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


    // ESTADOS DE LA TABLA

    const [vehiculos, setVehiculos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");


    // ESTADOS DEL FORMULARIO

    const [openModal, setOpenModal] = useState(false);

    const [vehiculoActual, setVehiculoActual] =
        useState({ ...initialState });

    const [isEditing, setIsEditing] = useState(false);

    const [guardando, setGuardando] = useState(false);


    // ESTADOS DE ELIMINACIÓN

    const [vehiculoEliminar, setVehiculoEliminar] =
        useState(null);

    const [eliminando, setEliminando] = useState(false);

    const operando = guardando || eliminando;

    const pagination = usePagination(vehiculos, 10);

    // CARGA INICIAL

    useEffect(() => {
        cargarVehiculos();
    }, []);


    // LISTAR VEHÍCULOS

    const cargarVehiculos = async () => {

        try {

            setCargando(true);
            setError("");

            const respuesta = await listarVehiculo();

            setVehiculos(respuesta.data);

            return true;

        } catch (err) {

            console.error(
                "Error cargando vehículos:",
                err
            );

            setError(
                "No se pudieron cargar los vehículos."
            );

            return false;

        } finally {

            setCargando(false);
        }
    };


    // ABRIR FORMULARIO DE CREACIÓN

    const handleAbrirCrear = () => {
        if (operando || !canCreate(MODULE)) return;

        setVehiculoActual({ ...initialState });

        setIsEditing(false);

        setOpenModal(true);
    };


    // ABRIR FORMULARIO DE EDICIÓN

    const handleAbrirEditar = (vehiculo) => {
        if (operando || !canUpdate(MODULE)) return;

        setVehiculoActual({ ...vehiculo });

        setIsEditing(true);

        setOpenModal(true);
    };


    // CERRAR FORMULARIO

    const handleCerrarModal = () => {

        if (guardando) return;

        setOpenModal(false);

        setVehiculoActual({ ...initialState });

        setIsEditing(false);
    };


    // ACTUALIZAR CAMPOS

    const handleChange = (e) => {

        const { name, value } = e.target;

        setVehiculoActual((prev) => ({
            ...prev,
            [name]: value
        }));
    };


    // CREAR O ACTUALIZAR VEHÍCULO

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (operando || !(isEditing ? canUpdate(MODULE) : canCreate(MODULE))) return;


        // Validar únicamente campos obligatorios

        const camposObligatorios = [
            "placa",
            "marca",
            "modelo",
            "clase"
        ];

        const camposInvalidos = camposObligatorios.some(
            (campo) =>
                String(
                    vehiculoActual[campo] ?? ""
                ).trim() === ""
        );

        if (camposInvalidos) {

            notify(
                "Completa los campos obligatorios.",
                "warning"
            );

            return;
        }


        // Preparar datos sin cambiar el contrato original

        const datos = {
            ...vehiculoActual,

            placa: String(
                vehiculoActual.placa ?? ""
            ).trim(),

            marca: String(
                vehiculoActual.marca ?? ""
            ).trim(),

            modelo: String(
                vehiculoActual.modelo ?? ""
            ).trim(),

            clase: String(
                vehiculoActual.clase ?? ""
            ).trim()
        };


        try {

            setGuardando(true);

            if (isEditing) {

                await actualizarVehiculo(
                    vehiculoActual.id,
                    datos
                );

            } else {

                await crearVehiculo(datos);
            }

            setOpenModal(false);

            setVehiculoActual({ ...initialState });

            setIsEditing(false);

            const actualizado = await cargarVehiculos();

            if (actualizado) {

                notify(
                    isEditing
                        ? "Vehículo actualizado correctamente."
                        : "Vehículo registrado correctamente.",
                    "success"
                );

            } else {

                notify(
                    "Vehículo guardado, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {

            console.error(
                "Error guardando vehículo:",
                err
            );

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo guardar el vehículo."
                ),
                "error"
            );

        } finally {

            setGuardando(false);
        }
    };


    // ABRIR CONFIRMACIÓN DE ELIMINACIÓN

    const handleAbrirEliminar = (vehiculo) => {
        if (operando || !canDelete(MODULE)) return;

        setVehiculoEliminar(vehiculo);
    };


    // CERRAR CONFIRMACIÓN

    const handleCerrarEliminar = () => {

        if (eliminando) return;

        setVehiculoEliminar(null);
    };


    // ELIMINAR VEHÍCULO

    const handleEliminar = async () => {

        if (!vehiculoEliminar || operando || !canDelete(MODULE)) return;

        try {

            setEliminando(true);

            await eliminarVehiculo(
                vehiculoEliminar.id
            );

            setVehiculoEliminar(null);

            const actualizado = await cargarVehiculos();

            if (actualizado) {

                notify(
                    "Vehículo eliminado correctamente.",
                    "success"
                );

            } else {

                notify(
                    "Vehículo eliminado, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {

            console.error(
                "Error eliminando vehículo:",
                err
            );

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo eliminar el vehículo."
                ),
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
                CABECERA RESPONSIVE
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

                    border: "1px solid #f1f5f9"
                }}
            >

                <Box sx={{ minWidth: 0 }}>
                    <Typography variant="overline" sx={{ color: "#bbf7d0", fontWeight: 700 }}>GASPRYMAR IMS · CATÁLOGOS</Typography>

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
                        Directorio de Vehículos
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{
                            color: "#dcfce7",
                            mt: 0.5
                        }}
                    >
                        Gestión y control de la flota
                        vehicular de GASPRYMAR
                    </Typography>

                </Box>


                {puedeCrear && (
                    <Button
                        variant="outlined"

                        startIcon={<AddIcon />}

                        onClick={handleAbrirCrear}

                        disabled={operando}

                        sx={{
                            ...buttonStyle,

                            width: {
                                xs: "100%",
                                sm: "auto"
                            },

                            flexShrink: 0
                        }}
                    >
                        Nuevo Vehículo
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

                    action={
                        <Button
                            color="inherit"

                            size="small"

                            startIcon={<RefreshIcon />}

                            onClick={cargarVehiculos}

                            disabled={cargando || operando}
                        >
                            Reintentar
                        </Button>
                    }
                >
                    {error}
                </Alert>

            )}


            {/* =========================
                TABLA RESPONSIVE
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

                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1, p: 2, borderBottom: "1px solid #dcfce7" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: LOGO_GREEN }}><LocalShippingIcon /><Typography fontWeight={700}>Vehículos registrados</Typography></Box>
                    {!cargando && !error && <Typography sx={{ bgcolor: "#dcfce7", color: LOGO_GREEN, px: 1.5, py: 0.5, borderRadius: 2, fontWeight: 700 }}>{vehiculos.length} registros</Typography>}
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
                            aria-label="Cargando vehículos"

                            sx={{
                                color: LOGO_GREEN
                            }}
                        />

                    </Box>

                ) : !error ? (

                    <>

                        {/* INDICACIÓN PARA MÓVILES */}

                        {isMobile && (

                            <Box
                                sx={{
                                    px: 2,
                                    py: 1,

                                    backgroundColor: "#f8fafc",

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
                                aria-label="Directorio de vehículos"

                                size={
                                    isMobile
                                        ? "small"
                                        : "medium"
                                }

                                sx={{
                                    minWidth: 1100,

                                    "& .MuiTableCell-head": {
                                        fontWeight: 700,

                                        color: "#14532d",

                                        whiteSpace: "nowrap",

                                        py: 2
                                    },

                                    "& .MuiTableCell-body": {
                                        color: "#334155"
                                    }
                                }}
                            >

                                {/* ENCABEZADOS */}

                                <TableHead
                                    sx={{
                                        backgroundColor: "#dcfce7"
                                    }}
                                >

                                    <TableRow>

                                        {columnasVisibles.map((columna) => (

                                            <TableCell
                                                key={columna}

                                                align={
                                                    columna === "Acciones" ||
                                                    columna === "Estado"
                                                        ? "center"
                                                        : "left"
                                                }
                                            >
                                                {columna}
                                            </TableCell>

                                        ))}

                                    </TableRow>

                                </TableHead>


                                {/* REGISTROS */}

                                <TableBody>

                                    {pagination.registrosPaginados.map((vehiculo, index) => {

                                        const estado =
                                            obtenerEstadoVehiculo(
                                                vehiculo.estado
                                            );

                                        return (

                                            <TableRow
                                                key={vehiculo.id}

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
                                                        fontWeight: 500
                                                    }}
                                                >
                                                    #{vehiculo.id}
                                                </TableCell>


                                                {/* PLACA */}

                                                <TableCell>

                                                    <Box
                                                        component="span"

                                                        sx={{
                                                            display: "inline-block",

                                                            backgroundColor:
                                                                "#f1f5f9",

                                                            border:
                                                                "1px solid #cbd5e1",

                                                            borderRadius: 1,

                                                            px: 1.5,

                                                            py: 0.5,

                                                            fontWeight: 700,

                                                            color: "#1e293b",

                                                            whiteSpace: "nowrap",

                                                            fontFamily: "monospace"
                                                        }}
                                                    >
                                                        {vehiculo.placa}
                                                    </Box>

                                                </TableCell>


                                                <TableCell
                                                    sx={{
                                                        fontWeight: 600
                                                    }}
                                                >
                                                    {vehiculo.marca}
                                                </TableCell>


                                                <TableCell>
                                                    {vehiculo.modelo}
                                                </TableCell>


                                                <TableCell>
                                                    {vehiculo.clase}
                                                </TableCell>


                                                <TableCell>
                                                    {vehiculo.tipo || "N/D"}
                                                </TableCell>


                                                <TableCell>
                                                    {vehiculo.anio ?? "N/D"}
                                                </TableCell>


                                                {/* ESTADO OPERATIVO */}

                                                <TableCell align="center">

                                                    <Chip
                                                        label={estado.label}

                                                        color={estado.color}

                                                        size="small"

                                                        variant="outlined"

                                                        sx={{
                                                            fontWeight: 600,

                                                            borderRadius: "8px"
                                                        }}
                                                    />

                                                </TableCell>


                                                {/* OBSERVACIONES */}

                                                <TableCell
                                                    sx={{
                                                        maxWidth: 220
                                                    }}
                                                >

                                                    <Tooltip
                                                        title={
                                                            vehiculo.observaciones ||
                                                            ""
                                                        }

                                                        placement="top"

                                                        arrow
                                                    >

                                                        <Typography
                                                            variant="body2"

                                                            sx={{
                                                                overflow: "hidden",

                                                                textOverflow:
                                                                    "ellipsis",

                                                                whiteSpace:
                                                                    "nowrap",

                                                                maxWidth: 200
                                                            }}
                                                        >
                                                            {vehiculo.observaciones ||
                                                                "N/D"}
                                                        </Typography>

                                                    </Tooltip>

                                                </TableCell>


                                                {/* ACCIONES */}

                                                {mostrarAcciones && (
                                                    <TableCell align="center">

                                                        <Box
                                                            sx={{
                                                                display: "flex",

                                                                justifyContent:
                                                                    "center",

                                                                gap: 1
                                                            }}
                                                        >

                                                            {puedeEditar && (
                                                                <Tooltip title="Editar">

                                                            <span>

                                                                <IconButton
                                                                    size="small"

                                                                    aria-label={
                                                                        `Editar vehículo ${vehiculo.placa}`
                                                                    }

                                                                    disabled={operando}

                                                                    onClick={() =>
                                                                        handleAbrirEditar(
                                                                            vehiculo
                                                                        )
                                                                    }

                                                                    sx={editButtonStyle}
                                                                >

                                                                    <EditIcon
                                                                        fontSize="small"
                                                                    />

                                                                </IconButton>

                                                            </span>

                                                                </Tooltip>
                                                            )}


                                                            {puedeEliminar && (
                                                                <Tooltip title="Eliminar">

                                                            <span>

                                                                <IconButton
                                                                    size="small"

                                                                    aria-label={
                                                                        `Eliminar vehículo ${vehiculo.placa}`
                                                                    }

                                                                    disabled={operando}

                                                                    onClick={() =>
                                                                        handleAbrirEliminar(
                                                                            vehiculo
                                                                        )
                                                                    }

                                                                    sx={deleteButtonStyle}
                                                                >

                                                                    <DeleteIcon
                                                                        fontSize="small"
                                                                    />

                                                                </IconButton>

                                                            </span>

                                                                </Tooltip>
                                                            )}

                                                        </Box>

                                                    </TableCell>
                                                )}

                                            </TableRow>

                                        );
                                    })}


                                    {/* TABLA VACÍA */}

                                    {vehiculos.length === 0 && (

                                        <TableRow>

                                            <TableCell
                                                colSpan={columnasVisibles.length}

                                                align="center"

                                                sx={{
                                                    py: 6,

                                                    color: "#94a3b8"
                                                }}
                                            >
                                                No hay vehículos registrados
                                                en este momento.
                                            </TableCell>

                                        </TableRow>

                                    )}

                                </TableBody>

                            </Table>

                        </TableContainer>

                        <TablePagination pagination={pagination} />

                    </>

                ) : null}

            </Paper>


            {/* =========================
                FORMULARIO RESPONSIVE
            ========================= */}

            <Dialog
                open={openModal && (isEditing ? puedeEditar : puedeCrear)}

                onClose={handleCerrarModal}

                fullWidth

                fullScreen={isMobile}

                maxWidth="sm"

                scroll="paper"

                disableEscapeKeyDown={guardando}

                aria-labelledby="vehiculo-dialog-title"

                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: {
                                xs: 0,
                                sm: 4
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

                    <DialogTitle
                        id="vehiculo-dialog-title"

                        sx={{
                            display: "flex",

                            alignItems: "center",

                            gap: 1.5,

                            px: { xs: 2, sm: 3 },

                            py: 2.5,

                            fontWeight: 700,

                            color: "#1e293b"
                        }}
                    >

                        <LocalShippingIcon
                            sx={{
                                color: LOGO_GREEN,

                                flexShrink: 0
                            }}
                        />

                        {isEditing
                            ? "Editar Vehículo"
                            : "Registrar Nuevo Vehículo"}

                    </DialogTitle>


                    <DialogContent
                        dividers

                        sx={{
                            px: { xs: 2, sm: 3 },

                            py: 2,

                            flex: 1,

                            overflowY: "auto"
                        }}
                    >

                        {/* GRID RESPONSIVE */}

                        <Box
                            sx={{
                                display: "grid",

                                gridTemplateColumns: {
                                    xs: "minmax(0, 1fr)",

                                    sm: "repeat(2, minmax(0, 1fr))"
                                },

                                gap: 2.5,

                                pt: 1
                            }}
                        >

                            {campos.map((campo) => (

                                <TextField
                                    key={campo.name}

                                    name={campo.name}

                                    label={campo.label}

                                    required={campo.required}

                                    fullWidth

                                    multiline={
                                        campo.multiline || false
                                    }

                                    minRows={
                                        campo.multiline
                                            ? 3
                                            : undefined
                                    }

                                    maxRows={
                                        campo.multiline
                                            ? 6
                                            : undefined
                                    }

                                    disabled={guardando}

                                    value={
                                        vehiculoActual[campo.name] ?? ""
                                    }

                                    onChange={handleChange}

                                    slotProps={{
                                        htmlInput: {
                                            inputMode:
                                                campo.name === "anio"
                                                    ? "numeric"
                                                    : undefined
                                        }
                                    }}

                                    sx={{
                                        gridColumn:
                                            campo.fullRow
                                                ? "1 / -1"
                                                : "auto",

                                        "& .MuiOutlinedInput-root": {
                                            borderRadius: "10px"
                                        }
                                    }}
                                />

                            ))}

                        </Box>

                    </DialogContent>


                    {/* BOTONES DEL FORMULARIO */}

                    <DialogActions
                        sx={{
                            px: { xs: 2, sm: 3 },

                            py: 2,

                            gap: 1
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
                                ...buttonStyle,

                                flex: {
                                    xs: 1,
                                    sm: "initial"
                                },

                                minWidth: 110
                            }}
                        >

                            {guardando ? (

                                <CircularProgress
                                    size={22}

                                    aria-label="Guardando vehículo"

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
                open={Boolean(vehiculoEliminar) && puedeEliminar}

                onClose={handleCerrarEliminar}

                fullWidth

                maxWidth="xs"

                disableEscapeKeyDown={eliminando}

                aria-labelledby="eliminar-vehiculo-title"

                aria-describedby="eliminar-vehiculo-description"

                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: 4
                        }
                    }
                }}
            >

                <DialogTitle
                    id="eliminar-vehiculo-title"

                    sx={{
                        display: "flex",

                        alignItems: "center",

                        gap: 1.5,

                        fontWeight: 700,

                        color: "#1e293b"
                    }}
                >

                    <DeleteIcon color="error" />

                    Eliminar Vehículo

                </DialogTitle>


                <DialogContent>

                    <DialogContentText
                        id="eliminar-vehiculo-description"
                    >

                        ¿Deseas eliminar el vehículo con placa{" "}

                        <strong>
                            {vehiculoEliminar?.placa}
                        </strong>

                        ?

                    </DialogContentText>


                    <Box
                        sx={{
                            mt: 2,

                            p: 2,

                            borderRadius: 2,

                            backgroundColor: "#f8fafc",

                            border: "1px solid #e2e8f0"
                        }}
                    >

                        <Typography
                            variant="body2"

                            sx={{
                                fontWeight: 600,

                                color: "#1e293b"
                            }}
                        >
                            {vehiculoEliminar?.marca}{" "}
                            {vehiculoEliminar?.modelo}
                        </Typography>

                        <Typography
                            variant="caption"

                            sx={{
                                color: "#64748b"
                            }}
                        >
                            Año: {vehiculoEliminar?.anio ?? "N/D"}
                        </Typography>

                    </Box>


                    <Alert
                        severity="warning"

                        sx={{
                            mt: 2,

                            borderRadius: 2
                        }}
                    >
                        El vehículo dejará de aparecer
                        en el listado de registros activos.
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

                            textTransform: "none",

                            fontWeight: 600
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

                                aria-label="Eliminando vehículo"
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
