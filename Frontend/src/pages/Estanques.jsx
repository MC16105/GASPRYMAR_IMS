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
import WaterIcon from "@mui/icons-material/Water";
import RefreshIcon from "@mui/icons-material/Refresh";

import {
    listarEstanque,
    crearEstanque,
    actualizarEstanque,
    eliminarEstanque
} from "../services/estanqueService";

import { useNotification } from "../contexts/NotificationContext";
import { canCreate, canUpdate, canDelete } from "../utils/permissions";
import { LOGO_GREEN } from "../layouts/layoutConfig";


// ESTADO INICIAL

const initialState = {
    nombre: "",
    codigo: "",
    area: "",
    capacidad: "",
    ubicacion: "",
    estado: ""
};


// CONFIGURACIÓN DE CAMPOS

const campos = [
    {
        name: "nombre",
        label: "Nombre",
        type: "text",
        required: true
    },
    {
        name: "codigo",
        label: "Código",
        type: "text",
        required: true
    },
    {
        name: "area",
        label: "Área (m²)",
        type: "number",
        required: true
    },
    {
        name: "capacidad",
        label: "Capacidad (L)",
        type: "number",
        required: true
    },
    {
        name: "ubicacion",
        label: "Ubicación",
        type: "text",
        required: false,
        fullRow: true
    },
    {
        name: "estado",
        label: "Estado",
        type: "text",
        required: false,
        fullRow: true
    }
];


// CONFIGURACIÓN DE COLUMNAS

const columnas = [
    { label: "ID" },
    { label: "Nombre" },
    { label: "Código" },
    { label: "Área (m²)", align: "right" },
    { label: "Capacidad (L)", align: "right" },
    { label: "Ubicación" },
    { label: "Estado", align: "center" },
    { label: "Acciones", align: "center" }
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


// FORMATO DE CANTIDADES

const formatoNumero = new Intl.NumberFormat("es-SV", {
    maximumFractionDigits: 6
});

const formatearCantidad = (valor) => {

    if (
        valor == null ||
        String(valor).trim() === "" ||
        !Number.isFinite(Number(valor))
    ) {
        return "N/D";
    }

    return formatoNumero.format(Number(valor));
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


// ESTADO OPERATIVO DEL ESTANQUE

const obtenerEstadoEstanque = (estado) => {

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
        "en produccion",
        "en uso",
        "ocupado"
    ];

    const estadosMantenimiento = [
        "mantenimiento",
        "en mantenimiento",
        "limpieza",
        "en limpieza",
        "preparacion",
        "en preparacion",
        "en reparacion"
    ];

    const estadosFueraServicio = [
        "fuera de servicio",
        "inoperativo",
        "inactivo",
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


const MODULE = "estanques";

export default function Estanques() {
    const puedeCrear = canCreate(MODULE);
    const puedeEditar = canUpdate(MODULE);
    const puedeEliminar = canDelete(MODULE);
    const mostrarAcciones = puedeEditar || puedeEliminar;
    const columnasVisibles = columnas.filter(c => c.label !== "Acciones" || mostrarAcciones);

    const notify = useNotification();
    const theme = useTheme();

    const isMobile = useMediaQuery(
        theme.breakpoints.down("sm")
    );


    // ESTADOS DE LA TABLA

    const [estanques, setEstanques] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const pagination = usePagination(estanques, 10);

    // ESTADOS DEL FORMULARIO

    const [openModal, setOpenModal] = useState(false);

    const [estanqueActual, setEstanqueActual] =
        useState({ ...initialState });

    const [isEditing, setIsEditing] = useState(false);
    const [guardando, setGuardando] = useState(false);


    // ESTADOS DE ELIMINACIÓN

    const [estanqueEliminar, setEstanqueEliminar] =
        useState(null);

    const [eliminando, setEliminando] = useState(false);

    const operando = guardando || eliminando;


    // CARGA INICIAL

    useEffect(() => {
        cargarEstanques();
    }, []);


    // LISTAR ESTANQUES

    const cargarEstanques = async () => {

        try {
            setCargando(true);
            setError("");

            const respuesta = await listarEstanque();

            setEstanques(respuesta.data);

            return true;

        } catch (err) {

            console.error("Error cargando estanques:", err);

            setError(
                "No se pudieron cargar los estanques."
            );

            return false;

        } finally {
            setCargando(false);
        }
    };


    // ABRIR FORMULARIO DE CREACIÓN

    const handleAbrirCrear = () => {
        if (operando || !canCreate(MODULE)) return;
        setEstanqueActual({ ...initialState });
        setIsEditing(false);
        setOpenModal(true);
    };


    // ABRIR FORMULARIO DE EDICIÓN

    const handleAbrirEditar = (estanque) => {
        if (operando || !canUpdate(MODULE)) return;
        setEstanqueActual({ ...estanque });
        setIsEditing(true);
        setOpenModal(true);
    };


    // CERRAR FORMULARIO

    const handleCerrarModal = () => {

        if (guardando) return;

        setOpenModal(false);
        setEstanqueActual({ ...initialState });
        setIsEditing(false);
    };


    // ACTUALIZAR CAMPOS

    const handleChange = (e) => {

        const { name, value } = e.target;

        setEstanqueActual((prev) => ({
            ...prev,
            [name]: value
        }));
    };


    // CREAR O ACTUALIZAR ESTANQUE

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (operando || !(isEditing ? canUpdate(MODULE) : canCreate(MODULE))) return;

        const nombre =
            String(estanqueActual.nombre ?? "").trim();

        const codigo =
            String(estanqueActual.codigo ?? "").trim();


        // VALIDAR CAMPOS DE TEXTO

        if (!nombre || !codigo) {

            notify(
                "Completa los campos obligatorios.",
                "warning"
            );

            return;
        }


        // VALIDAR CAMPOS NUMÉRICOS

        const camposNumericos = [
            "area",
            "capacidad"
        ];

        const valoresInvalidos = camposNumericos.some(
            (campo) => {

                const valor = estanqueActual[campo];

                return (
                    valor == null ||
                    String(valor).trim() === "" ||
                    !Number.isFinite(Number(valor)) ||
                    Number(valor) < 0
                );
            }
        );

        if (valoresInvalidos) {

            notify(
                "El área y la capacidad deben ser números válidos mayores o iguales a cero.",
                "warning"
            );

            return;
        }


        // PREPARAR DATOS

        const datos = {
            ...estanqueActual,
            nombre,
            codigo,
            area: Number(estanqueActual.area),
            capacidad: Number(estanqueActual.capacidad)
        };


        try {

            setGuardando(true);

            if (isEditing) {

                await actualizarEstanque(
                    estanqueActual.id,
                    datos
                );

            } else {

                await crearEstanque(datos);
            }

            setOpenModal(false);
            setEstanqueActual({ ...initialState });
            setIsEditing(false);

            const actualizado = await cargarEstanques();

            if (actualizado) {

                notify(
                    isEditing
                        ? "Estanque actualizado correctamente."
                        : "Estanque registrado correctamente.",
                    "success"
                );

            } else {

                notify(
                    "Estanque guardado, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {

            console.error("Error guardando estanque:", err);

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo guardar el estanque."
                ),
                "error"
            );

        } finally {
            setGuardando(false);
        }
    };


    // ABRIR CONFIRMACIÓN DE ELIMINACIÓN

    const handleAbrirEliminar = (estanque) => {
        if (operando || !canDelete(MODULE)) return;
        setEstanqueEliminar(estanque);
    };


    // CERRAR CONFIRMACIÓN

    const handleCerrarEliminar = () => {

        if (eliminando) return;

        setEstanqueEliminar(null);
    };


    // ELIMINAR ESTANQUE

    const handleEliminar = async () => {

        if (!estanqueEliminar || operando || !canDelete(MODULE)) return;

        try {

            setEliminando(true);

            await eliminarEstanque(estanqueEliminar.id);

            setEstanqueEliminar(null);

            const actualizado = await cargarEstanques();

            if (actualizado) {

                notify(
                    "Estanque eliminado correctamente.",
                    "success"
                );

            } else {

                notify(
                    "Estanque eliminado, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {

            console.error("Error eliminando estanque:", err);

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo eliminar el estanque."
                ),
                "error"
            );

        } finally {
            setEliminando(false);
        }
    };


    return (

        <Box sx={{ p: { xs: 0, sm: 1 }, minWidth: 0 }}>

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
                    boxShadow: "0px 2px 4px rgba(0,0,0,0.02)",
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
                        Directorio de Estanques
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{ color: "#dcfce7", mt: 0.5 }}
                    >
                        Gestión y control de la infraestructura
                        acuícola de GASPRYMAR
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
                        Nuevo Estanque
                    </Button>
                )}

            </Box>


            {/* =========================
                ERROR DE CARGA
            ========================= */}

            {error && (

                <Alert
                    severity="error"
                    sx={{ mb: 3, borderRadius: 2 }}
                    action={
                        <Button
                            color="inherit"
                            size="small"
                            startIcon={<RefreshIcon />}
                            onClick={cargarEstanques}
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
                    boxShadow: "0px 4px 20px rgba(0,0,0,0.03)"
                }}
            >

                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1, p: 2, borderBottom: "1px solid #dcfce7" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: LOGO_GREEN }}><WaterIcon /><Typography fontWeight={700}>Estanques registrados</Typography></Box>
                    {!cargando && !error && <Typography sx={{ bgcolor: "#dcfce7", color: LOGO_GREEN, px: 1.5, py: 0.5, borderRadius: 2, fontWeight: 700 }}>{estanques.length} registros</Typography>}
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
                            aria-label="Cargando estanques"
                            sx={{ color: LOGO_GREEN }}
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
                                    borderBottom: "1px solid #e2e8f0"
                                }}
                            >
                                <Typography
                                    variant="caption"
                                    sx={{ color: "#64748b" }}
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
                                aria-label="Directorio de estanques"
                                size={isMobile ? "small" : "medium"}
                                sx={{
                                    minWidth: 950,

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
                                    sx={{ backgroundColor: "#dcfce7" }}
                                >

                                    <TableRow>

                                        {columnasVisibles.map((columna) => (

                                            <TableCell
                                                key={columna.label}
                                                align={columna.align || "left"}
                                            >
                                                {columna.label}
                                            </TableCell>

                                        ))}

                                    </TableRow>

                                </TableHead>


                                {/* REGISTROS */}

                                <TableBody>

                                    {pagination.registrosPaginados.map((estanque, index) => {

                                        const estado =
                                            obtenerEstadoEstanque(
                                                estanque.estado
                                            );

                                        return (

                                            <TableRow
                                                key={estanque.id}
                                                sx={{
                                                    backgroundColor:
                                                        index % 2 === 0
                                                            ? "#ffffff"
                                                            : "#f0fdf4",

                                                    "&:hover": {
                                                        backgroundColor: "#dcfce7"
                                                    },

                                                    transition: "background-color 0.2s"
                                                }}
                                            >

                                                <TableCell sx={{ fontWeight: 500 }}>
                                                    #{estanque.id}
                                                </TableCell>


                                                {/* NOMBRE */}

                                                <TableCell
                                                    sx={{
                                                        fontWeight: 600,
                                                        color: "#1e293b"
                                                    }}
                                                >
                                                    {estanque.nombre}
                                                </TableCell>


                                                {/* CÓDIGO */}

                                                <TableCell>

                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            display: "inline-block",
                                                            backgroundColor: "#f1f5f9",
                                                            border: "1px solid #cbd5e1",
                                                            borderRadius: 1,
                                                            px: 1.5,
                                                            py: 0.5,
                                                            fontWeight: 700,
                                                            color: "#1e293b",
                                                            whiteSpace: "nowrap",
                                                            fontFamily: "monospace"
                                                        }}
                                                    >
                                                        {estanque.codigo}
                                                    </Box>

                                                </TableCell>


                                                {/* ÁREA */}

                                                <TableCell
                                                    align="right"
                                                    sx={{
                                                        fontWeight: 600,
                                                        whiteSpace: "nowrap"
                                                    }}
                                                >
                                                    {formatearCantidad(estanque.area)}
                                                </TableCell>


                                                {/* CAPACIDAD */}

                                                <TableCell
                                                    align="right"
                                                    sx={{
                                                        fontWeight: 600,
                                                        whiteSpace: "nowrap"
                                                    }}
                                                >
                                                    {formatearCantidad(
                                                        estanque.capacidad
                                                    )}
                                                </TableCell>


                                                {/* UBICACIÓN */}

                                                <TableCell>
                                                    {estanque.ubicacion || "N/D"}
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


                                                {/* ACCIONES */}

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

                                                            <span>

                                                                <IconButton
                                                                    size="small"
                                                                    aria-label={
                                                                        `Editar ${estanque.nombre}`
                                                                    }
                                                                    disabled={operando}
                                                                    onClick={() =>
                                                                        handleAbrirEditar(
                                                                            estanque
                                                                        )
                                                                    }
                                                                    sx={editButtonStyle}
                                                                >
                                                                    <EditIcon fontSize="small" />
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
                                                                        `Eliminar ${estanque.nombre}`
                                                                    }
                                                                    disabled={operando}
                                                                    onClick={() =>
                                                                        handleAbrirEliminar(
                                                                            estanque
                                                                        )
                                                                    }
                                                                    sx={deleteButtonStyle}
                                                                >
                                                                    <DeleteIcon fontSize="small" />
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

                                    {estanques.length === 0 && (

                                        <TableRow>

                                            <TableCell
                                                colSpan={columnasVisibles.length}
                                                align="center"
                                                sx={{
                                                    py: 6,
                                                    color: "#94a3b8"
                                                }}
                                            >
                                                No hay estanques registrados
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
                aria-labelledby="estanque-dialog-title"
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
                        id="estanque-dialog-title"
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

                        <WaterIcon
                            sx={{
                                color: LOGO_GREEN,
                                flexShrink: 0
                            }}
                        />

                        {isEditing
                            ? "Editar Estanque"
                            : "Registrar Nuevo Estanque"}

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
                                    type={campo.type}
                                    required={campo.required}
                                    fullWidth
                                    disabled={guardando}
                                    value={
                                        estanqueActual[campo.name] ?? ""
                                    }
                                    onChange={handleChange}
                                    slotProps={{
                                        htmlInput:
                                            campo.type === "number"
                                                ? {
                                                    min: 0,
                                                    step: "any"
                                                }
                                                : {}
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
                                    aria-label="Guardando estanque"
                                    sx={{ color: LOGO_GREEN }}
                                />

                            ) : (

                                isEditing ? "Actualizar" : "Guardar"

                            )}

                        </Button>

                    </DialogActions>

                </Box>

            </Dialog>


            {/* =========================
                CONFIRMAR ELIMINACIÓN
            ========================= */}

            <Dialog
                open={Boolean(estanqueEliminar) && puedeEliminar}
                onClose={handleCerrarEliminar}
                fullWidth
                maxWidth="xs"
                disableEscapeKeyDown={eliminando}
                aria-labelledby="eliminar-estanque-title"
                aria-describedby="eliminar-estanque-description"
                slotProps={{
                    paper: {
                        sx: { borderRadius: 4 }
                    }
                }}
            >

                <DialogTitle
                    id="eliminar-estanque-title"
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        fontWeight: 700,
                        color: "#1e293b"
                    }}
                >

                    <DeleteIcon color="error" />

                    Eliminar Estanque

                </DialogTitle>


                <DialogContent>

                    <DialogContentText
                        id="eliminar-estanque-description"
                    >

                        ¿Deseas eliminar el estanque{" "}

                        <strong>
                            {estanqueEliminar?.nombre}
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
                            Código: {estanqueEliminar?.codigo}
                        </Typography>

                        <Typography
                            variant="body2"
                            sx={{ color: "#64748b", mt: 0.5 }}
                        >
                            Área:{" "}
                            {formatearCantidad(estanqueEliminar?.area)} m²
                        </Typography>

                        <Typography
                            variant="body2"
                            sx={{ color: "#64748b" }}
                        >
                            Capacidad:{" "}
                            {formatearCantidad(
                                estanqueEliminar?.capacidad
                            )} L
                        </Typography>

                    </Box>


                    <Alert
                        severity="warning"
                        sx={{ mt: 2, borderRadius: 2 }}
                    >
                        El estanque dejará de aparecer en el listado
                        de registros activos.
                    </Alert>

                </DialogContent>


                <DialogActions sx={{ px: 3, pb: 3 }}>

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
                                aria-label="Eliminando estanque"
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
