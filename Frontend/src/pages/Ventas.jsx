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
    MenuItem,
    Divider,
    Chip,
    useMediaQuery
} from "@mui/material";

import { useTheme } from "@mui/material/styles";

import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import VisibilityIcon from "@mui/icons-material/Visibility";
import PointOfSaleIcon from "@mui/icons-material/PointOfSale";
import RefreshIcon from "@mui/icons-material/Refresh";

import {
    listarVentas,
    crearVenta,
    eliminarVenta
} from "../services/ventaService";

import api from "../api/axiosConfig";

import { useNotification } from "../contexts/NotificationContext";
import { LOGO_GREEN } from "../layouts/layoutConfig";
import { canCreate, canDelete } from "../utils/permissions";

const MODULE = "ventas";


// ESTADO INICIAL

const initialState = {
    clienteId: "",
    fecha: "",
    documentoFiscal: "",
    observaciones: "",
    detalles: []
};

const detalleVacio = {
    productoId: "",
    cantidad: "",
    precioUnitario: ""
};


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


// FORMATO MONETARIO

const formatoMoneda = new Intl.NumberFormat("es-SV", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

const formatearMoneda = (valor) => {

    if (
        valor == null ||
        String(valor).trim() === "" ||
        !Number.isFinite(Number(valor))
    ) {
        return "N/D";
    }

    return formatoMoneda.format(Number(valor));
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


// CÁLCULO VISUAL

const calcularSubtotal = (detalle) => {

    const cantidad = Number(detalle.cantidad);
    const precio = Number(detalle.precioUnitario);

    if (
        !Number.isFinite(cantidad) ||
        !Number.isFinite(precio)
    ) {
        return 0;
    }

    return cantidad * precio;
};


// IDENTIFICADOR LOCAL DE DETALLES

let siguienteDetalleId = 0;

const crearDetalleVacio = () => ({
    ...detalleVacio,
    localId: ++siguienteDetalleId
});


// OBTENER STOCK VÁLIDO

const obtenerStock = (producto) => {

    const valor = producto?.stockActual;

    if (
        valor == null ||
        String(valor).trim() === "" ||
        !Number.isFinite(Number(valor))
    ) {
        return null;
    }

    return Number(valor);
};


export default function Ventas() {

    const notify = useNotification();
    const puedeCrear = canCreate(MODULE);
    const puedeAnular = canDelete(MODULE);
    const theme = useTheme();

    const isMobile = useMediaQuery(
        theme.breakpoints.down("sm")
    );


    // ESTADOS DE DATOS

    const [ventas, setVentas] = useState([]);
    const [clientes, setClientes] = useState([]);
    const [productos, setProductos] = useState([]);

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");


    // ESTADOS DEL FORMULARIO

    const [openModal, setOpenModal] = useState(false);

    const [ventaActual, setVentaActual] =
        useState({ ...initialState });

    const [guardando, setGuardando] = useState(false);


    // ESTADOS DE CONSULTA

    const [ventaSeleccionada, setVentaSeleccionada] =
        useState(null);


    // ESTADOS DE ELIMINACIÓN

    const [ventaEliminar, setVentaEliminar] =
        useState(null);

    const [eliminando, setEliminando] = useState(false);

    const operando = guardando || eliminando;


    // TOTAL PRELIMINAR

    const totalVenta = ventaActual.detalles.reduce(
        (total, detalle) =>
            total + calcularSubtotal(detalle),
        0
    );

    const pagination = usePagination(ventas, 10);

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
                ventasResponse,
                clientesResponse,
                productosResponse
            ] = await Promise.all([
                listarVentas(),
                api.get("/clientes"),
                api.get("/productos")
            ]);

            setVentas(ventasResponse.data);
            setClientes(clientesResponse.data);
            setProductos(productosResponse.data);

            return true;

        } catch (err) {

            console.error("Error cargando ventas:", err);

            setError(
                "No se pudieron cargar los datos de ventas."
            );

            return false;

        } finally {
            setCargando(false);
        }
    };


    // ABRIR NUEVA VENTA

    const handleAbrirCrear = () => {

        if (!canCreate(MODULE)) return;

        if (clientes.length === 0) {

            notify(
                "Debes registrar al menos un cliente.",
                "warning"
            );

            return;
        }

        if (productos.length === 0) {

            notify(
                "Debes registrar al menos un producto.",
                "warning"
            );

            return;
        }

        setVentaActual({
            ...initialState,
            fecha: obtenerFechaLocal(),
            detalles: [crearDetalleVacio()]
        });

        setOpenModal(true);
    };


    // CERRAR FORMULARIO

    const handleCerrarModal = () => {

        if (guardando) return;

        setOpenModal(false);
        setVentaActual({ ...initialState });
    };


    // ACTUALIZAR CABECERA

    const handleChange = (e) => {

        const { name, value } = e.target;

        setVentaActual((prev) => ({
            ...prev,
            [name]: value
        }));
    };


    // AGREGAR DETALLE

    const agregarDetalle = () => {

        const nuevoDetalle = crearDetalleVacio();

        setVentaActual((prev) => ({
            ...prev,
            detalles: [
                ...prev.detalles,
                nuevoDetalle
            ]
        }));
    };


    // ACTUALIZAR DETALLE

    const actualizarDetalle = (
        localId,
        campo,
        valor
    ) => {

        setVentaActual((prev) => ({
            ...prev,
            detalles: prev.detalles.map((detalle) =>

                detalle.localId === localId

                    ? {
                        ...detalle,
                        [campo]: valor
                    }

                    : detalle
            )
        }));
    };


    // SELECCIONAR PRODUCTO

    const seleccionarProducto = (localId, productoId) => {

        const producto = productos.find(
            (item) =>
                String(item.id) === String(productoId)
        );

        setVentaActual((prev) => ({
            ...prev,

            detalles: prev.detalles.map((detalle) =>

                detalle.localId === localId

                    ? {
                        ...detalle,
                        productoId,
                        precioUnitario:
                            producto?.precioVenta ?? ""
                    }

                    : detalle
            )
        }));
    };


    // ELIMINAR DETALLE

    const eliminarDetalle = (localId) => {

        setVentaActual((prev) => {

            if (prev.detalles.length <= 1) {
                return prev;
            }

            return {
                ...prev,
                detalles: prev.detalles.filter(
                    (detalle) =>
                        detalle.localId !== localId
                )
            };
        });
    };


    // CANTIDAD ACUMULADA POR PRODUCTO

    const obtenerCantidadSolicitada = (productoId) => {

        return ventaActual.detalles.reduce(
            (total, detalle) => {

                if (
                    String(detalle.productoId) !==
                    String(productoId)
                ) {
                    return total;
                }

                const cantidad = Number(detalle.cantidad);

                return total + (
                    Number.isFinite(cantidad) &&
                    cantidad > 0
                        ? cantidad
                        : 0
                );
            },
            0
        );
    };


    // GUARDAR VENTA

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (!canCreate(MODULE)) return;

        if (operando) return;


        // VALIDAR CABECERA

        if (
            !clientes.some(
                (cliente) =>
                    String(cliente.id) ===
                    String(ventaActual.clienteId)
            ) ||
            !ventaActual.fecha
        ) {

            notify(
                "Selecciona un cliente y una fecha.",
                "warning"
            );

            return;
        }


        // VALIDAR DETALLES

        if (ventaActual.detalles.length === 0) {

            notify(
                "La venta debe tener al menos un detalle.",
                "warning"
            );

            return;
        }


        // VALIDAR PRODUCTOS Y CANTIDADES

        for (
            let index = 0;
            index < ventaActual.detalles.length;
            index++
        ) {

            const detalle = ventaActual.detalles[index];

            const producto = productos.find(
                (item) =>
                    String(item.id) ===
                    String(detalle.productoId)
            );

            const cantidad = Number(detalle.cantidad);
            const precio = Number(detalle.precioUnitario);


            if (!producto) {

                notify(
                    `Selecciona un producto en el detalle ${index + 1}.`,
                    "warning"
                );

                return;
            }


            if (
                String(detalle.cantidad).trim() === "" ||
                !Number.isFinite(cantidad) ||
                cantidad <= 0
            ) {

                notify(
                    `Cantidad inválida en el detalle ${index + 1}.`,
                    "warning"
                );

                return;
            }


            if (
                String(detalle.precioUnitario).trim() === "" ||
                !Number.isFinite(precio) ||
                precio < 0
            ) {

                notify(
                    `Precio inválido en el detalle ${index + 1}.`,
                    "warning"
                );

                return;
            }


            // VALIDACIÓN PREVENTIVA DE STOCK

            const stock = obtenerStock(producto);

            const cantidadSolicitada =
                obtenerCantidadSolicitada(producto.id);

            const tolerancia = Number.EPSILON * Math.max(
                1,
                Math.abs(stock ?? 0),
                Math.abs(cantidadSolicitada)
            ) * 4;

            if (
                stock !== null &&
                cantidadSolicitada - stock > tolerancia
            ) {

                notify(
                    `Stock insuficiente para ${producto.nombre}. ` +
                    `Disponible: ${formatearCantidad(stock)}. ` +
                    `Solicitado: ${formatearCantidad(cantidadSolicitada)}.`,
                    "warning"
                );

                return;
            }
        }


        if (!Number.isFinite(totalVenta)) {

            notify(
                "El total de la venta no es válido.",
                "warning"
            );

            return;
        }


        // CONTRATO CON SPRING BOOT

        const payload = {

            clienteId: Number(ventaActual.clienteId),

            fecha: ventaActual.fecha,

            documentoFiscal:
                ventaActual.documentoFiscal.trim(),

            observaciones:
                ventaActual.observaciones.trim(),

            detalles: ventaActual.detalles.map(
                (detalle) => ({
                    productoId: Number(detalle.productoId),
                    cantidad: Number(detalle.cantidad),
                    precioUnitario: Number(
                        detalle.precioUnitario
                    )
                })
            )
        };


        try {

            setGuardando(true);

            await crearVenta(payload);

            setOpenModal(false);
            setVentaActual({ ...initialState });

            const actualizado = await cargarDatos();

            if (actualizado) {

                notify(
                    "Venta registrada correctamente.",
                    "success"
                );

            } else {

                notify(
                    "Venta registrada, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {

            console.error("Error guardando venta:", err);

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo guardar la venta."
                ),
                "error"
            );

        } finally {
            setGuardando(false);
        }
    };


    // CONSULTAR DETALLE

    const handleVerDetalle = (venta) => {

        setVentaSeleccionada(venta);
    };

    const handleCerrarDetalle = () => {

        setVentaSeleccionada(null);
    };


    // CONFIRMAR ELIMINACIÓN

    const handleAbrirEliminar = (venta) => {

        if (!canDelete(MODULE)) return;

        setVentaEliminar(venta);
    };

    const handleCerrarEliminar = () => {

        if (eliminando) return;

        setVentaEliminar(null);
    };


    // ELIMINAR VENTA

    const handleEliminar = async () => {

        if (!canDelete(MODULE)) return;

        if (!ventaEliminar || operando) return;

        try {

            setEliminando(true);

            await eliminarVenta(ventaEliminar.id);

            setVentaEliminar(null);

            const actualizado = await cargarDatos();

            if (actualizado) {

                notify(
                    "Venta anulada correctamente.",
                    "success"
                );

            } else {

                notify(
                    "Venta anulada, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {

            console.error("Error eliminando venta:", err);

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo anular la venta."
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
                        Registro de Ventas
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{
                            color: "#dcfce7",
                            mt: 0.5
                        }}
                    >
                        Gestión de ventas y salida
                        de productos de GASPRYMAR
                    </Typography>

                </Box>

                {puedeCrear && (
                    <Button
                        variant="outlined"
                        startIcon={<AddIcon />}
                        onClick={handleAbrirCrear}
                        disabled={
                            operando ||
                            cargando ||
                            Boolean(error)
                        }
                        sx={{
                            ...buttonStyle,
                            borderColor: "#ffffff",
                            "&:hover": { backgroundColor: "#dcfce7", borderColor: "#ffffff" },
                            width: {
                                xs: "100%",
                                sm: "auto"
                            },
                            flexShrink: 0
                        }}
                    >
                        Nueva Venta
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
                TABLA DE VENTAS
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

                {cargando ? (

                    <Box
                        sx={{
                            display: "flex",
                            justifyContent: "center",
                            p: 6
                        }}
                    >
                        <CircularProgress
                            aria-label="Cargando ventas"
                            sx={{ color: LOGO_GREEN }}
                        />
                    </Box>

                ) : !error ? (

                    <>

                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 2.5, py: 2, borderBottom: "1px solid #dcfce7" }}>
                            <PointOfSaleIcon sx={{ color: LOGO_GREEN }} />
                            <Typography sx={{ fontWeight: 700, color: LOGO_GREEN }}>Ventas registradas</Typography>
                            <Typography variant="caption" sx={{ ml: "auto", color: "#64748b" }}>{ventas.length} registros</Typography>
                        </Box>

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
                                aria-label="Registro de ventas"
                                size={isMobile ? "small" : "medium"}
                                sx={{
                                    ...tableStyle,
                                    minWidth: 900
                                }}
                            >

                                <TableHead>

                                    <TableRow>

                                        <TableCell>ID</TableCell>
                                        <TableCell>Cliente</TableCell>
                                        <TableCell>Fecha</TableCell>
                                        <TableCell>Documento Fiscal</TableCell>

                                        <TableCell align="right">
                                            Total
                                        </TableCell>

                                        <TableCell>Observaciones</TableCell>

                                        <TableCell align="center">
                                            Acciones
                                        </TableCell>

                                    </TableRow>

                                </TableHead>

                                <TableBody>

                                    {pagination.registrosPaginados.map((venta, index) => (

                                        <TableRow
                                            key={venta.id}
                                            sx={{
                                                backgroundColor:
                                                    index % 2 === 0
                                                        ? "#ffffff"
                                                        : "#f0fdf4",

                                                "&:hover": {
                                                    backgroundColor: "#dcfce7"
                                                }
                                            }}
                                        >

                                            <TableCell>
                                                #{venta.id}
                                            </TableCell>

                                            <TableCell
                                                sx={{ fontWeight: 600 }}
                                            >
                                                {venta.cliente}
                                            </TableCell>

                                            <TableCell
                                                sx={{ whiteSpace: "nowrap" }}
                                            >
                                                {venta.fecha}
                                            </TableCell>

                                            <TableCell>
                                                {venta.documentoFiscal || "N/D"}
                                            </TableCell>

                                            <TableCell
                                                align="right"
                                                sx={{ whiteSpace: "nowrap" }}
                                            >

                                                <Typography
                                                    variant="body2"
                                                    sx={{
                                                        color: LOGO_GREEN,
                                                        fontWeight: 800
                                                    }}
                                                >
                                                    {formatearMoneda(
                                                        venta.montoTotal
                                                    )}
                                                </Typography>

                                            </TableCell>

                                            <TableCell>
                                                {venta.observaciones || "N/D"}
                                            </TableCell>

                                            <TableCell align="center">

                                                <Box
                                                    sx={{
                                                        display: "flex",
                                                        justifyContent: "center",
                                                        gap: 1
                                                    }}
                                                >

                                                    <Tooltip title="Ver detalles">

                                                        <span>

                                                            <IconButton
                                                                size="small"
                                                                aria-label={`Ver venta ${venta.id}`}
                                                                disabled={operando}
                                                                onClick={() =>
                                                                    handleVerDetalle(venta)
                                                                }
                                                                sx={{
                                                                    color: "#3b82f6",
                                                                    backgroundColor:
                                                                        "rgba(59,130,246,0.08)"
                                                                }}
                                                            >
                                                                <VisibilityIcon fontSize="small" />
                                                            </IconButton>

                                                        </span>

                                                    </Tooltip>


                                                    {puedeAnular && (
                                                        <Tooltip title="Anular">

                                                            <span>

                                                                <IconButton
                                                                    size="small"
                                                                    aria-label={`Anular venta ${venta.id}`}
                                                                    disabled={operando}
                                                                    onClick={() =>
                                                                        handleAbrirEliminar(venta)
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

                                    ))}


                                    {ventas.length === 0 && (

                                        <TableRow>

                                            <TableCell
                                                colSpan={7}
                                                align="center"
                                                sx={{
                                                    py: 6,
                                                    color: "#94a3b8"
                                                }}
                                            >
                                                No hay ventas registradas.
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
                FORMULARIO NUEVA VENTA
            ========================= */}

            <Dialog
                open={puedeCrear && openModal}
                onClose={handleCerrarModal}
                fullWidth
                fullScreen={isMobile}
                maxWidth="lg"
                scroll="paper"
                disableEscapeKeyDown={guardando}
                aria-labelledby="venta-dialog-title"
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
                        id="venta-dialog-title"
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

                        <PointOfSaleIcon
                            sx={{ color: LOGO_GREEN }}
                        />

                        Registrar Nueva Venta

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

                        {/* INFORMACIÓN GENERAL */}

                        <Typography
                            variant="subtitle1"
                            sx={{
                                fontWeight: 700,
                                color: "#1e293b",
                                mb: 2
                            }}
                        >
                            Información general
                        </Typography>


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

                            <TextField
                                select
                                name="clienteId"
                                label="Cliente"
                                fullWidth
                                required
                                disabled={guardando}
                                value={ventaActual.clienteId}
                                onChange={handleChange}
                                sx={inputStyle}
                            >

                                {clientes.map((cliente) => (

                                    <MenuItem
                                        key={cliente.id}
                                        value={cliente.id}
                                    >
                                        {cliente.nombreRazonSocial}
                                    </MenuItem>

                                ))}

                            </TextField>


                            <TextField
                                name="fecha"
                                label="Fecha"
                                type="date"
                                fullWidth
                                required
                                disabled={guardando}
                                value={ventaActual.fecha}
                                onChange={handleChange}
                                slotProps={{
                                    inputLabel: {
                                        shrink: true
                                    }
                                }}
                                sx={inputStyle}
                            />


                            <TextField
                                name="documentoFiscal"
                                label="Documento Fiscal"
                                fullWidth
                                disabled={guardando}
                                value={ventaActual.documentoFiscal}
                                onChange={handleChange}
                                sx={{
                                    ...inputStyle,
                                    gridColumn: "1 / -1"
                                }}
                            />


                            <TextField
                                name="observaciones"
                                label="Observaciones"
                                fullWidth
                                multiline
                                minRows={2}
                                disabled={guardando}
                                value={ventaActual.observaciones}
                                onChange={handleChange}
                                sx={{
                                    ...inputStyle,
                                    gridColumn: "1 / -1"
                                }}
                            />

                        </Box>


                        <Divider sx={{ my: 3 }} />


                        {/* CABECERA DE DETALLES */}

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
                                mb: 2
                            }}
                        >

                            <Box>

                                <Typography
                                    variant="subtitle1"
                                    sx={{
                                        fontWeight: 700,
                                        color: "#1e293b"
                                    }}
                                >
                                    Detalles de venta
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {ventaActual.detalles.length}
                                    {" "}líneas de venta
                                </Typography>

                            </Box>


                            <Button
                                variant="outlined"
                                startIcon={<AddIcon />}
                                onClick={agregarDetalle}
                                disabled={guardando}
                                sx={buttonStyle}
                            >
                                Agregar Producto
                            </Button>

                        </Box>


                        {/* DETALLES DINÁMICOS */}

                        {ventaActual.detalles.map(
                            (detalle, index) => {

                                const productoSeleccionado =
                                    productos.find(
                                        (producto) =>
                                            String(producto.id) ===
                                            String(detalle.productoId)
                                    );

                                const stock =
                                    obtenerStock(productoSeleccionado);

                                const cantidadSolicitada =
                                    productoSeleccionado
                                        ? obtenerCantidadSolicitada(
                                            productoSeleccionado.id
                                        )
                                        : 0;

                                const tolerancia =
                                    Number.EPSILON * Math.max(
                                        1,
                                        Math.abs(stock ?? 0),
                                        Math.abs(cantidadSolicitada)
                                    ) * 4;

                                const stockInsuficiente =
                                    stock !== null &&
                                    cantidadSolicitada - stock >
                                    tolerancia;

                                return (

                                    <Paper
                                        key={detalle.localId}
                                        elevation={0}
                                        sx={{
                                            p: { xs: 2, md: 2.5 },
                                            mb: 2,
                                            borderRadius: 3,
                                            border: stockInsuficiente
                                                ? "1px solid #ef4444"
                                                : "1px solid #e2e8f0",
                                            backgroundColor: "#f8fafc"
                                        }}
                                    >

                                        {/* ENCABEZADO */}

                                        <Box
                                            sx={{
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "space-between",
                                                mb: 2
                                            }}
                                        >

                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    fontWeight: 700,
                                                    color: "#475569"
                                                }}
                                            >
                                                Producto #{index + 1}
                                            </Typography>


                                            <Tooltip title="Eliminar detalle">

                                                <span>

                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        aria-label={`Eliminar detalle ${index + 1}`}
                                                        disabled={
                                                            guardando ||
                                                            ventaActual.detalles.length <= 1
                                                        }
                                                        onClick={() =>
                                                            eliminarDetalle(
                                                                detalle.localId
                                                            )
                                                        }
                                                    >
                                                        <DeleteIcon />
                                                    </IconButton>

                                                </span>

                                            </Tooltip>

                                        </Box>


                                        {/* CAMPOS DEL DETALLE */}

                                        <Box
                                            sx={{
                                                display: "grid",
                                                gridTemplateColumns: {
                                                    xs: "repeat(2, minmax(0, 1fr))",
                                                    md: "2fr 1fr 1fr 1fr"
                                                },
                                                gap: 2
                                            }}
                                        >

                                            <TextField
                                                select
                                                label="Producto"
                                                required
                                                fullWidth
                                                disabled={guardando}
                                                value={detalle.productoId}
                                                onChange={(e) =>
                                                    seleccionarProducto(
                                                        detalle.localId,
                                                        e.target.value
                                                    )
                                                }
                                                sx={{
                                                    ...inputStyle,
                                                    gridColumn: {
                                                        xs: "1 / -1",
                                                        md: "auto"
                                                    }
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

                                            </TextField>


                                            <TextField
                                                label="Cantidad"
                                                type="number"
                                                required
                                                fullWidth
                                                disabled={guardando}
                                                error={stockInsuficiente}
                                                value={detalle.cantidad}
                                                onChange={(e) =>
                                                    actualizarDetalle(
                                                        detalle.localId,
                                                        "cantidad",
                                                        e.target.value
                                                    )
                                                }
                                                slotProps={{
                                                    htmlInput: {
                                                        min: 0,
                                                        step: "any"
                                                    }
                                                }}
                                                sx={inputStyle}
                                            />


                                            <TextField
                                                label="Precio Unitario ($)"
                                                type="number"
                                                required
                                                fullWidth
                                                disabled={guardando}
                                                value={detalle.precioUnitario}
                                                onChange={(e) =>
                                                    actualizarDetalle(
                                                        detalle.localId,
                                                        "precioUnitario",
                                                        e.target.value
                                                    )
                                                }
                                                slotProps={{
                                                    htmlInput: {
                                                        min: 0,
                                                        step: "any"
                                                    }
                                                }}
                                                sx={inputStyle}
                                            />


                                            <TextField
                                                label="Subtotal"
                                                fullWidth
                                                value={formatearMoneda(
                                                    calcularSubtotal(detalle)
                                                )}
                                                slotProps={{
                                                    input: {
                                                        readOnly: true
                                                    }
                                                }}
                                                sx={{
                                                    ...inputStyle,
                                                    gridColumn: {
                                                        xs: "1 / -1",
                                                        md: "auto"
                                                    },
                                                    "& .MuiInputBase-input": {
                                                        fontWeight: 700,
                                                        color: LOGO_GREEN
                                                    }
                                                }}
                                            />

                                        </Box>


                                        {/* INFORMACIÓN DEL PRODUCTO */}

                                        {productoSeleccionado && (

                                            <Box
                                                sx={{
                                                    display: "flex",
                                                    flexWrap: "wrap",
                                                    alignItems: "center",
                                                    gap: 1.5,
                                                    mt: 2
                                                }}
                                            >

                                                <Chip
                                                    size="small"
                                                    variant="outlined"
                                                    color={
                                                        stock === null
                                                            ? "default"
                                                            : stock <= 0
                                                                ? "error"
                                                                : "success"
                                                    }
                                                    label={
                                                        stock === null
                                                            ? "Stock sin datos"
                                                            : `Stock: ${formatearCantidad(stock)}`
                                                    }
                                                    sx={{ fontWeight: 600 }}
                                                />


                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Unidad:{" "}
                                                    {productoSeleccionado.unidadMedida || "N/D"}
                                                </Typography>


                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Precio de catálogo:{" "}
                                                    {formatearMoneda(
                                                        productoSeleccionado.precioVenta
                                                    )}
                                                </Typography>

                                            </Box>

                                        )}


                                        {/* ADVERTENCIA DE STOCK */}

                                        {stockInsuficiente && (

                                            <Alert
                                                severity="error"
                                                sx={{
                                                    mt: 2,
                                                    borderRadius: 2
                                                }}
                                            >
                                                Stock insuficiente.
                                                Disponible:{" "}
                                                {formatearCantidad(stock)}.
                                                Solicitado:{" "}
                                                {formatearCantidad(
                                                    cantidadSolicitada
                                                )}.
                                            </Alert>

                                        )}

                                    </Paper>

                                );
                            }
                        )}

                    </DialogContent>


                    {/* =========================
                        TOTAL PRELIMINAR
                    ========================= */}

                    <Box
                        sx={{
                            px: { xs: 2, sm: 3 },
                            py: 2,
                            backgroundColor: "#ffffff",
                            flexShrink: 0
                        }}
                    >

                        <Box
                            sx={{
                                display: "flex",
                                justifyContent: "flex-end"
                            }}
                        >

                            <Paper
                                elevation={0}
                                sx={{
                                    width: {
                                        xs: "100%",
                                        sm: "auto"
                                    },
                                    minWidth: {
                                        sm: 230
                                    },
                                    px: 3,
                                    py: 1.5,
                                    borderRadius: 3,
                                    backgroundColor:
                                        "rgba(30,86,49,0.08)",
                                    border:
                                        "1px solid rgba(30,86,49,0.20)"
                                }}
                            >

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    Total preliminar
                                </Typography>

                                <Typography
                                    variant="h4"
                                    sx={{
                                        fontWeight: 800,
                                        color: LOGO_GREEN,
                                        fontSize: {
                                            xs: "1.75rem",
                                            sm: "2rem"
                                        },
                                        overflowWrap: "anywhere"
                                    }}
                                >
                                    {formatearMoneda(totalVenta)}
                                </Typography>

                            </Paper>

                        </Box>

                    </Box>


                    {/* BOTONES DEL FORMULARIO */}

                    <DialogActions
                        sx={{
                            px: { xs: 2, sm: 3 },
                            pb: 2.5,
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
                                minWidth: 130
                            }}
                        >

                            {guardando ? (

                                <CircularProgress
                                    size={22}
                                    aria-label="Guardando venta"
                                    sx={{ color: LOGO_GREEN }}
                                />

                            ) : (

                                "Guardar Venta"

                            )}

                        </Button>

                    </DialogActions>

                </Box>

            </Dialog>


            {/* =========================
                CONSULTAR VENTA
            ========================= */}

            <Dialog
                open={Boolean(ventaSeleccionada)}
                onClose={handleCerrarDetalle}
                fullWidth
                fullScreen={isMobile}
                maxWidth="md"
                scroll="paper"
                aria-labelledby="detalle-venta-title"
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

                <DialogTitle
                    id="detalle-venta-title"
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        fontWeight: 700,
                        color: "#1e293b"
                    }}
                >

                    <PointOfSaleIcon
                        sx={{ color: LOGO_GREEN }}
                    />

                    Detalle de Venta #{ventaSeleccionada?.id}

                </DialogTitle>


                <DialogContent
                    dividers
                    sx={{
                        px: { xs: 2, sm: 3 },
                        py: 2
                    }}
                >

                    {ventaSeleccionada && (

                        <>

                            {/* INFORMACIÓN GENERAL */}

                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2,
                                    mb: 3,
                                    borderRadius: 3,
                                    backgroundColor: "#f8fafc",
                                    border: "1px solid #e2e8f0"
                                }}
                            >

                                <Box
                                    sx={{
                                        display: "grid",
                                        gridTemplateColumns: {
                                            xs: "minmax(0, 1fr)",
                                            sm: "repeat(2, minmax(0, 1fr))"
                                        },
                                        gap: 2
                                    }}
                                >

                                    {[
                                        {
                                            label: "Cliente",
                                            value: ventaSeleccionada.cliente
                                        },
                                        {
                                            label: "Fecha",
                                            value: ventaSeleccionada.fecha
                                        },
                                        {
                                            label: "Documento Fiscal",
                                            value: ventaSeleccionada.documentoFiscal
                                        },
                                        {
                                            label: "Observaciones",
                                            value: ventaSeleccionada.observaciones
                                        }
                                    ].map((campo) => (

                                        <Box key={campo.label}>

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                {campo.label}
                                            </Typography>

                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    fontWeight: 600,
                                                    overflowWrap: "anywhere"
                                                }}
                                            >
                                                {campo.value || "N/D"}
                                            </Typography>

                                        </Box>

                                    ))}

                                </Box>

                            </Paper>


                            {/* TABLA DE DETALLES */}

                            <TableContainer
                                component={Paper}
                                elevation={0}
                                sx={{
                                    border: "1px solid #e2e8f0",
                                    borderRadius: 3,
                                    overflowX: "auto"
                                }}
                            >

                                <Table
                                    size="small"
                                    aria-label="Productos de la venta"
                                    sx={{
                                        ...tableStyle,
                                        minWidth: 500
                                    }}
                                >

                                    <TableHead>

                                        <TableRow>

                                            <TableCell>
                                                Producto
                                            </TableCell>

                                            <TableCell align="right">
                                                Cantidad
                                            </TableCell>

                                            <TableCell align="right">
                                                Precio
                                            </TableCell>

                                            <TableCell align="right">
                                                Subtotal
                                            </TableCell>

                                        </TableRow>

                                    </TableHead>


                                    <TableBody>

                                        {ventaSeleccionada.detalles?.map(
                                            (detalle, index) => (

                                                <TableRow
                                                    key={detalle.id ?? index}
                                                >

                                                    <TableCell>
                                                        {detalle.nombreProducto}
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        {formatearCantidad(
                                                            detalle.cantidad
                                                        )}
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        {formatearMoneda(
                                                            detalle.precioUnitario
                                                        )}
                                                    </TableCell>

                                                    <TableCell
                                                        align="right"
                                                        sx={{ fontWeight: 600 }}
                                                    >
                                                        {formatearMoneda(
                                                            detalle.subtotal
                                                        )}
                                                    </TableCell>

                                                </TableRow>

                                            )
                                        )}


                                        {!ventaSeleccionada.detalles?.length && (

                                            <TableRow>

                                                <TableCell
                                                    colSpan={4}
                                                    align="center"
                                                    sx={{ py: 3 }}
                                                >
                                                    No hay detalles disponibles.
                                                </TableCell>

                                            </TableRow>

                                        )}

                                    </TableBody>

                                </Table>

                            </TableContainer>


                            {/* TOTAL DEFINITIVO */}

                            <Box
                                sx={{
                                    mt: 3,
                                    p: 2,
                                    textAlign: "right",
                                    borderRadius: 3,
                                    backgroundColor:
                                        "rgba(30,86,49,0.08)"
                                }}
                            >

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    Total registrado
                                </Typography>

                                <Typography
                                    variant="h4"
                                    sx={{
                                        color: LOGO_GREEN,
                                        fontWeight: 800,
                                        overflowWrap: "anywhere"
                                    }}
                                >
                                    {formatearMoneda(
                                        ventaSeleccionada.montoTotal
                                    )}
                                </Typography>

                            </Box>

                        </>

                    )}

                </DialogContent>


                <DialogActions sx={{ p: 2.5 }}>

                    <Button
                        variant="outlined"
                        onClick={handleCerrarDetalle}
                        sx={buttonStyle}
                    >
                        Cerrar
                    </Button>

                </DialogActions>

            </Dialog>


            {/* =========================
                CONFIRMAR ELIMINACIÓN
            ========================= */}

            <Dialog
                open={puedeAnular && Boolean(ventaEliminar)}
                onClose={handleCerrarEliminar}
                fullWidth
                maxWidth="xs"
                disableEscapeKeyDown={eliminando}
                aria-labelledby="eliminar-venta-title"
                slotProps={{
                    paper: {
                        sx: { borderRadius: 4 }
                    }
                }}
            >

                <DialogTitle
                    id="eliminar-venta-title"
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        fontWeight: 700
                    }}
                >

                    <DeleteIcon color="error" />

                    Anular Venta

                </DialogTitle>


                <DialogContent>

                    <DialogContentText>
                        ¿Deseas anular la venta
                        #{ventaEliminar?.id}?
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
                            sx={{ fontWeight: 600 }}
                        >
                            Cliente: {ventaEliminar?.cliente}
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 0.5 }}
                        >
                            Fecha: {ventaEliminar?.fecha}
                        </Typography>

                        <Typography
                            variant="h6"
                            sx={{
                                color: LOGO_GREEN,
                                fontWeight: 800,
                                mt: 1
                            }}
                        >
                            {formatearMoneda(
                                ventaEliminar?.montoTotal
                            )}
                        </Typography>

                    </Box>


                    <Alert
                        severity="warning"
                        sx={{ mt: 2, borderRadius: 2 }}
                    >
                        Al anular esta venta, el sistema restituirá al inventario
                        las cantidades de productos registradas.
                        Confirma únicamente si corresponde revertir la venta.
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
                                aria-label="Anulando venta"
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
