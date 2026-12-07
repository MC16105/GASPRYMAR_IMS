import { useEffect, useState } from "react";
import { canCreate, canUpdate, canDelete } from "../utils/permissions";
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
    MenuItem,
    Chip,
    useMediaQuery
} from "@mui/material";

import { useTheme } from "@mui/material/styles";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import RefreshIcon from "@mui/icons-material/Refresh";
import PrecisionManufacturingIcon from "@mui/icons-material/PrecisionManufacturing";

import {
    listarProducciones,
    crearProduccion,
    actualizarProduccion,
    eliminarProduccion
} from "../services/produccionService";

import api from "../api/axiosConfig";

import { useNotification } from "../contexts/NotificationContext";
import { LOGO_GREEN } from "../layouts/layoutConfig";


// ESTADO INICIAL

const initialState = {
    productoId: "",
    tipoMovimiento: "",
    fecha: "",
    cantidad: "",
    unidadMedida: "",
    observaciones: ""
};


// TIPOS DE MOVIMIENTO

const movimientos = [
    {
        value: "SIEMBRA",
        label: "Siembra",
        color: "info"
    },
    {
        value: "COSECHA",
        label: "Cosecha",
        color: "success"
    },
    {
        value: "AJUSTE",
        label: "Ajuste",
        color: "warning"
    }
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

const inputStyle = {
    "& .MuiOutlinedInput-root": {
        borderRadius: "10px"
    }
};

const paperStyle = {
    borderRadius: 4,
    border: "1px solid #e2e8f0",
    boxShadow: "0px 4px 20px rgba(0,0,0,0.03)"
};

const tableStyle = {
    minWidth: 900,

    "& .MuiTableCell-head": {
        fontWeight: 700,
        color: "#14532d",
        backgroundColor: "#dcfce7",
        whiteSpace: "nowrap",
        py: 2
    },

    "& .MuiTableCell-body": {
        color: "#334155"
    }
};


// FECHA LOCAL

const obtenerFechaLocal = () => {

    const fecha = new Date();

    const anio = fecha.getFullYear();

    const mes = String(
        fecha.getMonth() + 1
    ).padStart(2, "0");

    const dia = String(
        fecha.getDate()
    ).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
};


// FORMATO DE CANTIDADES

const formatoCantidad = new Intl.NumberFormat("es-SV", {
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

    return formatoCantidad.format(Number(valor));
};


// MENSAJES DEL BACKEND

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


// INFORMACIÓN DEL MOVIMIENTO

const obtenerMovimiento = (tipo) => {

    return movimientos.find(
        (movimiento) => movimiento.value === tipo
    ) ?? {
        label: tipo || "N/D",
        color: "default"
    };
};


const MODULE = "producciones";

export default function Produccion() {
    const puedeCrear = canCreate(MODULE);
    const puedeEditar = canUpdate(MODULE);
    const puedeAnular = canDelete(MODULE);

    const notify = useNotification();

    const theme = useTheme();

    const isMobile = useMediaQuery(
        theme.breakpoints.down("sm")
    );


    // ESTADOS DE DATOS

    const [producciones, setProducciones] = useState([]);
    const [productos, setProductos] = useState([]);

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");


    // ESTADOS DEL FORMULARIO

    const [openModal, setOpenModal] = useState(false);

    const [produccionActual, setProduccionActual] =
        useState({ ...initialState });

    const [isEditing, setIsEditing] = useState(false);
    const [guardando, setGuardando] = useState(false);


    // ESTADOS DE ELIMINACIÓN

    const [produccionEliminar, setProduccionEliminar] =
        useState(null);

    const [eliminando, setEliminando] = useState(false);

    const operando = guardando || eliminando;


    // PRODUCTO SELECCIONADO

    const productoSeleccionado = productos.find(
        (producto) =>
            String(producto.id) ===
            String(produccionActual.productoId)
    );

    const pagination = usePagination(producciones, 10);

    // CARGA INICIAL

    useEffect(() => {
        cargarDatos();
    }, []);


    // CARGAR DATOS

    const cargarDatos = async () => {

        try {

            setCargando(true);
            setError("");

            const [
                produccionesResponse,
                productosResponse
            ] = await Promise.all([
                listarProducciones(),
                api.get("/productos")
            ]);

            setProducciones(produccionesResponse.data);
            setProductos(productosResponse.data);

            return true;

        } catch (err) {

            console.error(
                "Error cargando producciones:",
                err
            );

            setError(
                "No se pudieron cargar los datos de producción."
            );

            return false;

        } finally {

            setCargando(false);
        }
    };


    // ABRIR NUEVO REGISTRO

    const handleAbrirCrear = () => {
        if (!canCreate(MODULE)) return;

        if (productos.length === 0) {

            notify(
                "Debes registrar al menos un producto.",
                "warning"
            );

            return;
        }

        setProduccionActual({
            ...initialState,
            fecha: obtenerFechaLocal()
        });

        setIsEditing(false);
        setOpenModal(true);
    };


    // ABRIR EDICIÓN

    const handleAbrirEditar = (produccion) => {
        if (!canUpdate(MODULE)) return;

        setProduccionActual({
            id: produccion.id,
            productoId: produccion.productoId ?? "",
            tipoMovimiento: produccion.tipoMovimiento ?? "",
            fecha: produccion.fecha ?? "",
            cantidad: produccion.cantidad ?? "",
            unidadMedida: produccion.unidadMedida ?? "",
            observaciones: produccion.observaciones ?? ""
        });

        setIsEditing(true);
        setOpenModal(true);
    };


    // CERRAR FORMULARIO

    const handleCerrarModal = () => {

        if (guardando) return;

        setOpenModal(false);
        setProduccionActual({ ...initialState });
        setIsEditing(false);
    };


    // ACTUALIZAR CAMPOS

    const handleChange = (e) => {

        const { name, value } = e.target;

        setProduccionActual((prev) => ({
            ...prev,
            [name]: value
        }));
    };


    // SELECCIONAR PRODUCTO

    const handleSeleccionarProducto = (e) => {

        const productoId = e.target.value;

        const producto = productos.find(
            (item) =>
                String(item.id) === String(productoId)
        );

        setProduccionActual((prev) => ({
            ...prev,

            productoId,

            unidadMedida:
                producto?.unidadMedida ?? prev.unidadMedida
        }));
    };


    // GUARDAR PRODUCCIÓN

    const handleSubmit = async (e) => {

        e.preventDefault();
        if (!(isEditing ? canUpdate(MODULE) : canCreate(MODULE))) return;

        if (operando) return;


        // VALIDAR PRODUCTO

        if (!productoSeleccionado) {

            notify(
                "Selecciona un producto válido.",
                "warning"
            );

            return;
        }


        // VALIDAR MOVIMIENTO

        if (
            !movimientos.some(
                (movimiento) =>
                    movimiento.value ===
                    produccionActual.tipoMovimiento
            )
        ) {

            notify(
                "Selecciona un tipo de movimiento válido.",
                "warning"
            );

            return;
        }


        // VALIDAR FECHA

        if (!produccionActual.fecha) {

            notify(
                "Debes ingresar una fecha.",
                "warning"
            );

            return;
        }


        // VALIDAR CANTIDAD

        const cantidad = Number(
            produccionActual.cantidad
        );

        if (
            String(produccionActual.cantidad).trim() === "" ||
            !Number.isFinite(cantidad) ||
            cantidad < 0.01
        ) {

            notify(
                "La cantidad debe ser igual o mayor a 0.01.",
                "warning"
            );

            return;
        }


        // VALIDAR UNIDAD

        if (!produccionActual.unidadMedida.trim()) {

            notify(
                "Debes ingresar la unidad de medida.",
                "warning"
            );

            return;
        }


        // CONTRATO ORIGINAL CON SPRING BOOT

        const payload = {

            productoId: Number(
                produccionActual.productoId
            ),

            tipoMovimiento:
            produccionActual.tipoMovimiento,

            fecha:
            produccionActual.fecha,

            cantidad,

            unidadMedida:
                produccionActual.unidadMedida.trim(),

            observaciones:
                produccionActual.observaciones.trim()
        };


        try {

            setGuardando(true);

            if (isEditing) {

                await actualizarProduccion(
                    produccionActual.id,
                    payload
                );

            } else {

                await crearProduccion(payload);
            }


            const mensaje = isEditing
                ? "Producción actualizada correctamente."
                : "Producción registrada correctamente.";


            setOpenModal(false);
            setProduccionActual({ ...initialState });
            setIsEditing(false);


            const actualizado = await cargarDatos();

            if (actualizado) {

                notify(mensaje, "success");

            } else {

                notify(
                    "Registro guardado, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {

            console.error(
                "Error guardando producción:",
                err
            );

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo guardar el registro de producción."
                ),
                "error"
            );

        } finally {

            setGuardando(false);
        }
    };


    // ABRIR CONFIRMACIÓN DE ELIMINACIÓN

    const handleAbrirEliminar = (produccion) => {
        if (!canDelete(MODULE)) return;

        setProduccionEliminar(produccion);
    };


    // CERRAR CONFIRMACIÓN

    const handleCerrarEliminar = () => {

        if (eliminando) return;

        setProduccionEliminar(null);
    };


    // ELIMINAR PRODUCCIÓN

    const handleEliminar = async () => {
        if (!canDelete(MODULE)) return;

        if (!produccionEliminar || operando) return;

        try {

            setEliminando(true);

            await eliminarProduccion(
                produccionEliminar.id
            );

            setProduccionEliminar(null);

            const actualizado = await cargarDatos();

            if (actualizado) {

                notify(
                    "Registro de producción anulado correctamente.",
                    "success"
                );

            } else {

                notify(
                    "Registro anulado, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {

            console.error(
                "Error eliminando producción:",
                err
            );

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo anular el registro."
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
                    border: "1px solid #f1f5f9",
                    boxShadow: "0px 2px 4px rgba(0,0,0,0.02)"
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
                        Control de Producción
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{
                            color: "#dcfce7",
                            mt: 0.5
                        }}
                    >
                        Registro de movimientos de producción
                        de GASPRYMAR
                    </Typography>

                </Box>



                {puedeCrear && (
                    <Button
                        variant="outlined"
                        startIcon={<AddIcon />}
                        onClick={handleAbrirCrear}
                        disabled={
                            cargando ||
                            operando ||
                            Boolean(error)
                        }
                        sx={{
                            ...buttonStyle,
                            width: {
                                xs: "100%",
                                sm: "auto"
                            },
                            flexShrink: 0
                        }}
                    >
                        Nueva Producción
                    </Button>
                )}

            </Box>


            {/* ERROR DE CARGA */}

            {error && (

                <Alert
                    severity="error"
                    sx={{ mb: 3, borderRadius: 2 }}
                    action={
                        <Button
                            color="inherit"
                            size="small"
                            startIcon={<RefreshIcon />}
                            onClick={cargarDatos}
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
                TABLA DE PRODUCCIONES
            ========================= */}

            <Paper
                elevation={0}
                sx={{
                    ...paperStyle,
                    width: "100%",
                    minWidth: 0,
                    overflow: "hidden"
                }}
            >

                <Box sx={{ px: 2.5, py: 2, display: "flex", alignItems: "center", gap: 1, borderBottom: "1px solid #e2e8f0" }}>
                    <PrecisionManufacturingIcon sx={{ color: LOGO_GREEN }} />
                    <Typography sx={{ fontWeight: 700, flex: 1 }}>Producciones registradas</Typography>
                    {!cargando && !error && <Chip size="small" label={`${producciones.length} registros`} sx={{ bgcolor: "#dcfce7", color: "#14532d" }} />}
                </Box>
                {cargando ? (

                    <Box
                        sx={{
                            display: "flex",
                            justifyContent: "center",
                            p: 6
                        }}
                    >

                        <CircularProgress
                            aria-label="Cargando producciones"
                            sx={{ color: LOGO_GREEN }}
                        />

                    </Box>

                ) : !error ? (

                    <>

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
                                    color="text.secondary"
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
                                aria-label="Registro de producciones"
                                size={isMobile ? "small" : "medium"}
                                sx={tableStyle}
                            >

                                <TableHead>

                                    <TableRow>

                                        <TableCell>ID</TableCell>
                                        <TableCell>Producto</TableCell>
                                        <TableCell>Movimiento</TableCell>
                                        <TableCell>Fecha</TableCell>

                                        <TableCell align="right">
                                            Cantidad
                                        </TableCell>

                                        <TableCell>Unidad</TableCell>
                                        <TableCell>Observaciones</TableCell>

                                        <TableCell align="center">
                                            Acciones
                                        </TableCell>

                                    </TableRow>

                                </TableHead>


                                <TableBody>

                                    {pagination.registrosPaginados.map((produccion, index) => {

                                            const movimiento =
                                                obtenerMovimiento(
                                                    produccion.tipoMovimiento
                                                );

                                            return (

                                                <TableRow
                                                    key={produccion.id}
                                                    sx={{
                                                        backgroundColor:
                                                            index % 2 === 0
                                                                ? "#ffffff"
                                                                : "#f0fdf4",

                                                        "&:hover": {
                                                            backgroundColor:
                                                                "#dcfce7"
                                                        }
                                                    }}
                                                >

                                                    <TableCell>
                                                        #{produccion.id}
                                                    </TableCell>


                                                    <TableCell
                                                        sx={{
                                                            fontWeight: 600
                                                        }}
                                                    >
                                                        {produccion.producto}
                                                    </TableCell>


                                                    <TableCell>

                                                        <Chip
                                                            label={movimiento.label}
                                                            color={movimiento.color}
                                                            size="small"
                                                            variant="outlined"
                                                            sx={{
                                                                fontWeight: 600
                                                            }}
                                                        />

                                                    </TableCell>


                                                    <TableCell
                                                        sx={{
                                                            whiteSpace: "nowrap"
                                                        }}
                                                    >
                                                        {produccion.fecha}
                                                    </TableCell>


                                                    <TableCell align="right">

                                                        <Typography
                                                            variant="body2"
                                                            sx={{
                                                                fontWeight: 700,
                                                                color: LOGO_GREEN
                                                            }}
                                                        >
                                                            {formatearCantidad(
                                                                produccion.cantidad
                                                            )}
                                                        </Typography>

                                                    </TableCell>


                                                    <TableCell>
                                                        {produccion.unidadMedida || "N/D"}
                                                    </TableCell>


                                                    <TableCell
                                                        sx={{
                                                            minWidth: 150,
                                                            maxWidth: 300,
                                                            overflowWrap: "anywhere"
                                                        }}
                                                    >
                                                        {produccion.observaciones || "N/D"}
                                                    </TableCell>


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
                                                                            aria-label={`Editar producción ${produccion.id}`}
                                                                            disabled={operando}
                                                                            onClick={() =>
                                                                                handleAbrirEditar(
                                                                                    produccion
                                                                                )
                                                                            }
                                                                            sx={{
                                                                                color: "#3b82f6",
                                                                                backgroundColor:
                                                                                    "rgba(59,130,246,0.08)"
                                                                            }}
                                                                        >
                                                                            <EditIcon fontSize="small" />
                                                                        </IconButton>

                                                                    </span>

                                                                </Tooltip>
                                                            )}

                                                            {puedeAnular && (
                                                                <Tooltip title="Anular">

                                                                    <span>

                                                                        <IconButton
                                                                            size="small"
                                                                            aria-label={`Anular producción ${produccion.id}`}
                                                                            disabled={operando}
                                                                            onClick={() =>
                                                                                handleAbrirEliminar(
                                                                                    produccion
                                                                                )
                                                                            }
                                                                            sx={{
                                                                                color: "#ef4444",
                                                                                backgroundColor:
                                                                                    "rgba(239,68,68,0.08)"
                                                                            }}
                                                                        >
                                                                            <DeleteIcon fontSize="small" />
                                                                        </IconButton>

                                                                    </span>

                                                                </Tooltip>
                                                            )}

                                                        </Box>

                                                    </TableCell>

                                                </TableRow>

                                            );
                                        }
                                    )}


                                    {producciones.length === 0 && (

                                        <TableRow>

                                            <TableCell
                                                colSpan={8}
                                                align="center"
                                                sx={{
                                                    py: 6,
                                                    color: "#94a3b8"
                                                }}
                                            >
                                                No hay registros de producción.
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
                FORMULARIO DE PRODUCCIÓN
            ========================= */}

            <Dialog
                open={openModal && (isEditing ? puedeEditar : puedeCrear)}
                onClose={handleCerrarModal}
                fullWidth
                fullScreen={isMobile}
                maxWidth="sm"
                scroll="paper"
                disableEscapeKeyDown={guardando}
                aria-labelledby="produccion-dialog-title"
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
                        id="produccion-dialog-title"
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1.5,
                            fontWeight: 700,
                            color: "#1e293b",
                            px: { xs: 2, sm: 3 },
                            py: 2.5
                        }}
                    >

                        <PrecisionManufacturingIcon
                            sx={{ color: LOGO_GREEN }}
                        />

                        {isEditing
                            ? "Editar Producción"
                            : "Registrar Producción"}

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

                            {/* PRODUCTO */}

                            <TextField
                                select
                                name="productoId"
                                label="Producto"
                                fullWidth
                                required
                                disabled={guardando}
                                value={produccionActual.productoId}
                                onChange={handleSeleccionarProducto}
                                sx={{
                                    ...inputStyle,
                                    gridColumn: "1 / -1"
                                }}
                            >

                                {productos.map((producto) => (

                                    <MenuItem
                                        key={producto.id}
                                        value={producto.id}
                                    >
                                        {producto.nombre}
                                    </MenuItem>

                                ))}


                                {/* REFERENCIA HISTÓRICA NO DISPONIBLE */}

                                {produccionActual.productoId !== "" &&
                                    !productoSeleccionado && (

                                        <MenuItem
                                            value={produccionActual.productoId}
                                            disabled
                                        >
                                            Producto no disponible
                                        </MenuItem>

                                    )}

                            </TextField>


                            {/* INFORMACIÓN DEL PRODUCTO */}

                            {productoSeleccionado && (

                                <Paper
                                    elevation={0}
                                    sx={{
                                        gridColumn: "1 / -1",
                                        p: 2,
                                        borderRadius: 3,
                                        backgroundColor: "#f8fafc",
                                        border: "1px solid #e2e8f0"
                                    }}
                                >

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Producto seleccionado
                                    </Typography>


                                    <Typography
                                        variant="body2"
                                        sx={{
                                            fontWeight: 700,
                                            color: "#1e293b",
                                            mb: 1
                                        }}
                                    >
                                        {productoSeleccionado.nombre}
                                    </Typography>


                                    <Box
                                        sx={{
                                            display: "flex",
                                            flexWrap: "wrap",
                                            gap: 1
                                        }}
                                    >

                                        <Chip
                                            size="small"
                                            variant="outlined"
                                            label={
                                                `Stock actual: ${
                                                    formatearCantidad(
                                                        productoSeleccionado.stockActual
                                                    )
                                                }`
                                            }
                                        />

                                        <Chip
                                            size="small"
                                            variant="outlined"
                                            label={
                                                `Unidad: ${
                                                    productoSeleccionado.unidadMedida || "N/D"
                                                }`
                                            }
                                        />

                                    </Box>

                                </Paper>

                            )}


                            {/* TIPO DE MOVIMIENTO */}

                            <TextField
                                select
                                name="tipoMovimiento"
                                label="Tipo de Movimiento"
                                fullWidth
                                required
                                disabled={guardando}
                                value={produccionActual.tipoMovimiento}
                                onChange={handleChange}
                                sx={{
                                    ...inputStyle,
                                    gridColumn: "1 / -1"
                                }}
                            >

                                {movimientos.map((movimiento) => (

                                    <MenuItem
                                        key={movimiento.value}
                                        value={movimiento.value}
                                    >
                                        {movimiento.label}
                                    </MenuItem>

                                ))}

                            </TextField>


                            {/* FECHA */}

                            <TextField
                                name="fecha"
                                label="Fecha"
                                type="date"
                                fullWidth
                                required
                                disabled={guardando}
                                value={produccionActual.fecha}
                                onChange={handleChange}
                                slotProps={{
                                    inputLabel: {
                                        shrink: true
                                    }
                                }}
                                sx={{
                                    ...inputStyle,
                                    gridColumn: "1 / -1"
                                }}
                            />


                            {/* CANTIDAD */}

                            <TextField
                                name="cantidad"
                                label="Cantidad"
                                type="number"
                                fullWidth
                                required
                                disabled={guardando}
                                value={produccionActual.cantidad}
                                onChange={handleChange}
                                slotProps={{
                                    htmlInput: {
                                        min: 0.01,
                                        step: "0.01"
                                    }
                                }}
                                sx={inputStyle}
                            />


                            {/* UNIDAD DE MEDIDA */}

                            <TextField
                                name="unidadMedida"
                                label="Unidad de Medida"
                                fullWidth
                                required
                                disabled={guardando}
                                value={produccionActual.unidadMedida}
                                onChange={handleChange}
                                sx={inputStyle}
                            />


                            {/* OBSERVACIONES */}

                            <TextField
                                name="observaciones"
                                label="Observaciones"
                                fullWidth
                                multiline
                                minRows={3}
                                disabled={guardando}
                                value={produccionActual.observaciones}
                                onChange={handleChange}
                                sx={{
                                    ...inputStyle,
                                    gridColumn: "1 / -1"
                                }}
                            />


                            {/* RESUMEN VISUAL */}

                            {produccionActual.tipoMovimiento && (

                                <Paper
                                    elevation={0}
                                    sx={{
                                        gridColumn: "1 / -1",
                                        p: 2,
                                        borderRadius: 3,
                                        backgroundColor:
                                            "rgba(30,86,49,0.05)",
                                        border:
                                            "1px solid rgba(30,86,49,0.15)"
                                    }}
                                >

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Movimiento a registrar
                                    </Typography>


                                    <Box
                                        sx={{
                                            display: "flex",
                                            flexWrap: "wrap",
                                            alignItems: "center",
                                            gap: 1.5,
                                            mt: 1
                                        }}
                                    >

                                        <Chip
                                            size="small"
                                            color={
                                                obtenerMovimiento(
                                                    produccionActual.tipoMovimiento
                                                ).color
                                            }
                                            label={
                                                obtenerMovimiento(
                                                    produccionActual.tipoMovimiento
                                                ).label
                                            }
                                        />


                                        <Typography
                                            variant="h6"
                                            sx={{
                                                fontWeight: 800,
                                                color: LOGO_GREEN,
                                                overflowWrap: "anywhere"
                                            }}
                                        >
                                            {formatearCantidad(
                                                produccionActual.cantidad
                                            )}

                                            {" "}

                                            {produccionActual.unidadMedida}

                                        </Typography>

                                    </Box>

                                </Paper>

                            )}

                        </Box>

                    </DialogContent>


                    {/* BOTONES DEL FORMULARIO */}

                    <DialogActions
                        sx={{
                            px: { xs: 2, sm: 3 },
                            py: 2.5,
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
                                minWidth: 120,
                                flex: {
                                    xs: 1,
                                    sm: "initial"
                                }
                            }}
                        >

                            {guardando ? (

                                <CircularProgress
                                    size={22}
                                    aria-label="Guardando producción"
                                    sx={{ color: LOGO_GREEN }}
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
                open={puedeAnular && Boolean(produccionEliminar)}
                onClose={handleCerrarEliminar}
                fullWidth
                maxWidth="xs"
                disableEscapeKeyDown={eliminando}
                aria-labelledby="eliminar-produccion-title"
                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: 4
                        }
                    }
                }}
            >

                <DialogTitle
                    id="eliminar-produccion-title"
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        fontWeight: 700
                    }}
                >

                    <DeleteIcon color="error" />

                    Anular Producción

                </DialogTitle>


                <DialogContent>

                    <DialogContentText>
                        ¿Deseas anular el registro de producción
                        #{produccionEliminar?.id}?
                    </DialogContentText>


                    {produccionEliminar && (

                        <Paper
                            elevation={0}
                            sx={{
                                p: 2,
                                mt: 2,
                                borderRadius: 3,
                                backgroundColor: "#f8fafc",
                                border: "1px solid #e2e8f0"
                            }}
                        >

                            <Typography
                                variant="body2"
                                sx={{
                                    fontWeight: 700,
                                    color: "#1e293b"
                                }}
                            >
                                {produccionEliminar.producto}
                            </Typography>


                            <Chip
                                size="small"
                                color={
                                    obtenerMovimiento(
                                        produccionEliminar.tipoMovimiento
                                    ).color
                                }
                                label={
                                    obtenerMovimiento(
                                        produccionEliminar.tipoMovimiento
                                    ).label
                                }
                                sx={{ my: 1 }}
                            />


                            <Typography
                                variant="body2"
                                color="text.secondary"
                            >
                                Fecha: {produccionEliminar.fecha}
                            </Typography>


                            <Typography
                                variant="h6"
                                sx={{
                                    mt: 1,
                                    fontWeight: 800,
                                    color: LOGO_GREEN
                                }}
                            >
                                {formatearCantidad(
                                    produccionEliminar.cantidad
                                )}

                                {" "}

                                {produccionEliminar.unidadMedida}
                            </Typography>

                        </Paper>

                    )}


                    <Alert
                        severity="warning"
                        sx={{
                            mt: 2,
                            borderRadius: 2
                        }}
                    >
                        Al anular este registro, el sistema revertirá su efecto
                        sobre las existencias. Si la reversión no es válida,
                        el backend rechazará la operación.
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
                                aria-label="Anulando producción"
                            />

                        ) : (

                            "Anular"

                        )}

                    </Button>

                </DialogActions>

            </Dialog>

        </Box>
    );
}
