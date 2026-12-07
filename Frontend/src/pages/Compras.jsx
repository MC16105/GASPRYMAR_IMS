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
    useMediaQuery
} from "@mui/material";

import { useTheme } from "@mui/material/styles";

import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import VisibilityIcon from "@mui/icons-material/Visibility";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import RefreshIcon from "@mui/icons-material/Refresh";

import {
    listarCompras,
    crearCompra,
    eliminarCompra
} from "../services/compraService";

import api from "../api/axiosConfig";

import { useNotification } from "../contexts/NotificationContext";
import { LOGO_GREEN } from "../layouts/layoutConfig";
import { canCreate, canRead, canDelete } from "../utils/permissions";

const MODULE = "compras";


// ESTADO INICIAL

const initialState = {
    proveedorId: "",
    fecha: "",
    documentoFiscal: "",
    observaciones: "",
    detalles: []
};

const detalleVacio = {
    insumoId: "",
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


// IDENTIFICADOR LOCAL PARA CADA DETALLE

let siguienteDetalleId = 0;

const crearDetalleVacio = () => ({
    ...detalleVacio,
    localId: ++siguienteDetalleId
});


export default function Compras() {

    const notify = useNotification();
    const puedeCrear = canCreate(MODULE);
    const puedeEliminar = canDelete(MODULE);
    const puedeConsultar = canRead(MODULE);
    const theme = useTheme();

    const isMobile = useMediaQuery(
        theme.breakpoints.down("sm")
    );


    // ESTADOS DE DATOS

    const [compras, setCompras] = useState([]);
    const [proveedores, setProveedores] = useState([]);
    const [insumos, setInsumos] = useState([]);

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");


    // ESTADOS DEL FORMULARIO

    const [openModal, setOpenModal] = useState(false);

    const [compraActual, setCompraActual] =
        useState({ ...initialState });

    const [guardando, setGuardando] = useState(false);


    // ESTADOS DE CONSULTA

    const [openDetalle, setOpenDetalle] = useState(false);

    const [compraSeleccionada, setCompraSeleccionada] =
        useState(null);


    // ESTADOS DE ELIMINACIÓN

    const [compraEliminar, setCompraEliminar] =
        useState(null);

    const [eliminando, setEliminando] = useState(false);

    const operando = guardando || eliminando;


    // TOTAL PRELIMINAR

    const totalCompra = compraActual.detalles.reduce(
        (total, detalle) =>
            total + calcularSubtotal(detalle),
        0
    );

    const pagination = usePagination(compras, 10);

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
                comprasResponse,
                proveedoresResponse,
                insumosResponse
            ] = await Promise.all([
                listarCompras(),
                api.get("/proveedores"),
                api.get("/insumos")
            ]);

            setCompras(comprasResponse.data);
            setProveedores(proveedoresResponse.data);
            setInsumos(insumosResponse.data);

            return true;

        } catch (err) {

            console.error("Error cargando compras:", err);

            setError(
                "No se pudieron cargar los datos de compras."
            );

            return false;

        } finally {
            setCargando(false);
        }
    };


    // ABRIR NUEVA COMPRA

    const handleAbrirCrear = () => {
        if (!canCreate(MODULE)) return;

        if (proveedores.length === 0) {

            notify(
                "Debes registrar al menos un proveedor.",
                "warning"
            );

            return;
        }

        if (insumos.length === 0) {

            notify(
                "Debes registrar al menos un insumo.",
                "warning"
            );

            return;
        }

        setCompraActual({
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
        setCompraActual({ ...initialState });
    };


    // ACTUALIZAR CABECERA

    const handleChange = (e) => {

        const { name, value } = e.target;

        setCompraActual((prev) => ({
            ...prev,
            [name]: value
        }));
    };


    // AGREGAR DETALLE

    const agregarDetalle = () => {

        const nuevoDetalle = crearDetalleVacio();

        setCompraActual((prev) => ({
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

        setCompraActual((prev) => ({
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


    // ELIMINAR DETALLE

    const eliminarDetalle = (localId) => {

        setCompraActual((prev) => {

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


    // GUARDAR COMPRA

    const handleSubmit = async (e) => {

        e.preventDefault();
        if (!canCreate(MODULE)) return;

        if (operando) return;


        // VALIDAR CABECERA

        if (
            !proveedores.some(
                (proveedor) =>
                    String(proveedor.id) ===
                    String(compraActual.proveedorId)
            ) ||
            !compraActual.fecha
        ) {

            notify(
                "Selecciona un proveedor y una fecha.",
                "warning"
            );

            return;
        }


        // VALIDAR DETALLES

        if (compraActual.detalles.length === 0) {

            notify(
                "La compra debe tener al menos un detalle.",
                "warning"
            );

            return;
        }


        for (
            let index = 0;
            index < compraActual.detalles.length;
            index++
        ) {

            const detalle = compraActual.detalles[index];

            const cantidad = Number(detalle.cantidad);
            const precio = Number(detalle.precioUnitario);

            const insumoValido = insumos.some(
                (insumo) =>
                    String(insumo.id) ===
                    String(detalle.insumoId)
            );

            if (!insumoValido) {

                notify(
                    `Selecciona un insumo en el detalle ${index + 1}.`,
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
        }

        if (!Number.isFinite(totalCompra)) {

            notify(
                "El total de la compra no es válido.",
                "warning"
            );

            return;
        }


        // CONTRATO CON SPRING BOOT

        const payload = {

            proveedorId: Number(
                compraActual.proveedorId
            ),

            fecha: compraActual.fecha,

            documentoFiscal:
                compraActual.documentoFiscal.trim(),

            observaciones:
                compraActual.observaciones.trim(),

            detalles: compraActual.detalles.map(
                (detalle) => ({
                    insumoId: Number(detalle.insumoId),
                    cantidad: Number(detalle.cantidad),
                    precioUnitario: Number(
                        detalle.precioUnitario
                    )
                })
            )
        };


        try {

            setGuardando(true);

            await crearCompra(payload);

            setOpenModal(false);
            setCompraActual({ ...initialState });

            const actualizado = await cargarDatos();

            if (actualizado) {

                notify(
                    "Compra registrada correctamente.",
                    "success"
                );

            } else {

                notify(
                    "Compra registrada, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {

            console.error("Error guardando compra:", err);

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo guardar la compra."
                ),
                "error"
            );

        } finally {
            setGuardando(false);
        }
    };


    // CONSULTAR DETALLE

    const handleVerDetalle = (compra) => {
        if (!canRead(MODULE)) return;

        setCompraSeleccionada(compra);
        setOpenDetalle(true);
    };

    const handleCerrarDetalle = () => {

        setOpenDetalle(false);
        setCompraSeleccionada(null);
    };


    // CONFIRMAR ELIMINACIÓN

    const handleAbrirEliminar = (compra) => {
        if (!canDelete(MODULE)) return;

        setCompraEliminar(compra);
    };

    const handleCerrarEliminar = () => {

        if (eliminando) return;

        setCompraEliminar(null);
    };


    // ELIMINAR COMPRA

    const handleEliminar = async () => {
        if (!canDelete(MODULE)) return;

        if (!compraEliminar || operando) return;

        try {

            setEliminando(true);

            await eliminarCompra(compraEliminar.id);

            setCompraEliminar(null);

            const actualizado = await cargarDatos();

            if (actualizado) {

                notify(
                    "Compra anulada correctamente.",
                    "success"
                );

            } else {

                notify(
                    "Compra anulada, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {

            console.error("Error eliminando compra:", err);

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo eliminar la compra."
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
                        Registro de Compras
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{
                            color: "#dcfce7",
                            mt: 0.5
                        }}
                    >
                        Gestión de compras e ingreso
                        de insumos a GASPRYMAR
                    </Typography>

                </Box>

                {puedeCrear && (
                    <Button
                        variant="outlined"
                        startIcon={<AddIcon />}
                        onClick={handleAbrirCrear}
                        disabled={operando || cargando || Boolean(error)}
                        sx={{
                            ...buttonStyle,
                            width: {
                                xs: "100%",
                                sm: "auto"
                            },
                            flexShrink: 0
                        }}
                    >
                        Nueva Compra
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
                TABLA DE COMPRAS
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
                            aria-label="Cargando compras"
                            sx={{ color: LOGO_GREEN }}
                        />
                    </Box>

                ) : !error ? (

                    <>

                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 2.5, py: 2, borderBottom: "1px solid #dcfce7" }}>
                            <ShoppingCartIcon sx={{ color: LOGO_GREEN }} />
                            <Typography sx={{ fontWeight: 700, color: LOGO_GREEN }}>Compras registradas</Typography>
                            <Typography variant="caption" sx={{ ml: "auto", color: "#64748b" }}>{compras.length} registros</Typography>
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
                                aria-label="Registro de compras"
                                size={isMobile ? "small" : "medium"}
                                sx={{
                                    ...tableStyle,
                                    minWidth: 900
                                }}
                            >

                                <TableHead>

                                    <TableRow>

                                        <TableCell>ID</TableCell>
                                        <TableCell>Proveedor</TableCell>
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

                                    {pagination.registrosPaginados.map((compra, index) => (

                                        <TableRow
                                            key={compra.id}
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
                                                #{compra.id}
                                            </TableCell>

                                            <TableCell
                                                sx={{ fontWeight: 600 }}
                                            >
                                                {compra.proveedor}
                                            </TableCell>

                                            <TableCell
                                                sx={{ whiteSpace: "nowrap" }}
                                            >
                                                {compra.fecha}
                                            </TableCell>

                                            <TableCell>
                                                {compra.documentoFiscal || "N/D"}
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
                                                        compra.montoTotal
                                                    )}
                                                </Typography>
                                            </TableCell>

                                            <TableCell>
                                                {compra.observaciones || "N/D"}
                                            </TableCell>

                                            <TableCell align="center">

                                                <Box
                                                    sx={{
                                                        display: "flex",
                                                        justifyContent: "center",
                                                        gap: 1
                                                    }}
                                                >

                                                    <Tooltip title="Ver detalle">

                                                        <span>

                                                            <IconButton
                                                                size="small"
                                                                aria-label={`Ver compra ${compra.id}`}
                                                                disabled={operando}
                                                                onClick={() =>
                                                                    handleVerDetalle(compra)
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

                                                    {puedeEliminar && (
                                                        <Tooltip title="Anular compra">

                                                            <span>

                                                                <IconButton
                                                                    size="small"
                                                                    aria-label={`Eliminar compra ${compra.id}`}
                                                                    disabled={operando}
                                                                    onClick={() =>
                                                                        handleAbrirEliminar(compra)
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

                                    {compras.length === 0 && (

                                        <TableRow>

                                            <TableCell
                                                colSpan={7}
                                                align="center"
                                                sx={{
                                                    py: 6,
                                                    color: "#94a3b8"
                                                }}
                                            >
                                                No hay compras registradas.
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
                FORMULARIO NUEVA COMPRA
            ========================= */}

            <Dialog
                open={openModal && puedeCrear}
                onClose={handleCerrarModal}
                fullWidth
                fullScreen={isMobile}
                maxWidth="lg"
                scroll="paper"
                disableEscapeKeyDown={guardando}
                aria-labelledby="compra-dialog-title"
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
                        id="compra-dialog-title"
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

                        <ShoppingCartIcon
                            sx={{ color: LOGO_GREEN }}
                        />

                        Registrar Nueva Compra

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
                                name="proveedorId"
                                label="Proveedor"
                                fullWidth
                                required
                                disabled={guardando}
                                value={compraActual.proveedorId}
                                onChange={handleChange}
                                sx={inputStyle}
                            >

                                {proveedores.map((proveedor) => (

                                    <MenuItem
                                        key={proveedor.id}
                                        value={proveedor.id}
                                    >
                                        {proveedor.nombreRazonSocial}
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
                                value={compraActual.fecha}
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
                                value={compraActual.documentoFiscal}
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
                                value={compraActual.observaciones}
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
                                    Detalles de compra
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {compraActual.detalles.length}
                                    {" "}líneas de compra
                                </Typography>

                            </Box>

                            <Button
                                variant="outlined"
                                startIcon={<AddIcon />}
                                onClick={agregarDetalle}
                                disabled={guardando}
                                sx={buttonStyle}
                            >
                                Agregar Insumo
                            </Button>

                        </Box>


                        {/* DETALLES DINÁMICOS */}

                        {compraActual.detalles.map(
                            (detalle, index) => {

                                const insumoSeleccionado =
                                    insumos.find(
                                        (insumo) =>
                                            String(insumo.id) ===
                                            String(detalle.insumoId)
                                    );

                                return (

                                    <Paper
                                        key={detalle.localId}
                                        elevation={0}
                                        sx={{
                                            p: { xs: 2, md: 2.5 },
                                            mb: 2,
                                            borderRadius: 3,
                                            border: "1px solid #e2e8f0",
                                            backgroundColor: "#f8fafc"
                                        }}
                                    >

                                        {/* ENCABEZADO DEL DETALLE */}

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
                                                Insumo #{index + 1}
                                            </Typography>

                                            <Tooltip title="Eliminar detalle">

                                                <span>

                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        aria-label={`Eliminar detalle ${index + 1}`}
                                                        disabled={
                                                            guardando ||
                                                            compraActual.detalles.length <= 1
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
                                                label="Insumo"
                                                required
                                                fullWidth
                                                disabled={guardando}
                                                value={detalle.insumoId}
                                                onChange={(e) =>
                                                    actualizarDetalle(
                                                        detalle.localId,
                                                        "insumoId",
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

                                                {insumos.map((insumo) => (

                                                    <MenuItem
                                                        key={insumo.id}
                                                        value={insumo.id}
                                                    >
                                                        {insumo.nombre}
                                                    </MenuItem>

                                                ))}

                                            </TextField>


                                            <TextField
                                                label="Cantidad"
                                                type="number"
                                                required
                                                fullWidth
                                                disabled={guardando}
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


                                        {/* INFORMACIÓN DEL INSUMO */}

                                        {insumoSeleccionado && (

                                            <Box
                                                sx={{
                                                    display: "flex",
                                                    flexWrap: "wrap",
                                                    gap: 2,
                                                    mt: 1.5
                                                }}
                                            >

                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Unidad:{" "}
                                                    {insumoSeleccionado.unidadMedida || "N/D"}
                                                </Typography>

                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Stock actual:{" "}
                                                    {insumoSeleccionado.stockActual ?? "N/D"}
                                                </Typography>

                                            </Box>

                                        )}

                                    </Paper>

                                );
                            }
                        )}

                    </DialogContent>


                    {/* =========================
                        TOTAL Y BOTONES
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
                                    {formatearMoneda(totalCompra)}
                                </Typography>

                            </Paper>

                        </Box>

                    </Box>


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
                                    aria-label="Guardando compra"
                                    sx={{ color: LOGO_GREEN }}
                                />

                            ) : (

                                "Guardar Compra"

                            )}

                        </Button>

                    </DialogActions>

                </Box>

            </Dialog>


            {/* =========================
                CONSULTAR COMPRA
            ========================= */}

            <Dialog
                open={openDetalle && puedeConsultar}
                onClose={handleCerrarDetalle}
                fullWidth
                fullScreen={isMobile}
                maxWidth="md"
                scroll="paper"
                aria-labelledby="detalle-compra-title"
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
                    id="detalle-compra-title"
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        fontWeight: 700,
                        color: "#1e293b"
                    }}
                >

                    <ShoppingCartIcon
                        sx={{ color: LOGO_GREEN }}
                    />

                    Detalle de Compra #{compraSeleccionada?.id}

                </DialogTitle>


                <DialogContent
                    dividers
                    sx={{
                        px: { xs: 2, sm: 3 },
                        py: 2
                    }}
                >

                    {compraSeleccionada && (

                        <>

                            {/* INFORMACIÓN DE LA COMPRA */}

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
                                            label: "Proveedor",
                                            value: compraSeleccionada.proveedor
                                        },
                                        {
                                            label: "Fecha",
                                            value: compraSeleccionada.fecha
                                        },
                                        {
                                            label: "Documento Fiscal",
                                            value: compraSeleccionada.documentoFiscal
                                        },
                                        {
                                            label: "Observaciones",
                                            value: compraSeleccionada.observaciones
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
                                    aria-label="Insumos de la compra"
                                    sx={{
                                        ...tableStyle,
                                        minWidth: 500
                                    }}
                                >

                                    <TableHead>

                                        <TableRow>

                                            <TableCell>Insumo</TableCell>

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

                                        {compraSeleccionada.detalles?.map(
                                            (detalle, index) => (

                                                <TableRow
                                                    key={detalle.id ?? index}
                                                >

                                                    <TableCell>
                                                        {detalle.nombreInsumo}
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        {detalle.cantidad}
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

                                        {!compraSeleccionada.detalles?.length && (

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


                            {/* TOTAL DEFINITIVO DEL BACKEND */}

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
                                        compraSeleccionada.montoTotal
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
                open={Boolean(compraEliminar) && puedeEliminar}
                onClose={handleCerrarEliminar}
                fullWidth
                maxWidth="xs"
                disableEscapeKeyDown={eliminando}
                aria-labelledby="eliminar-compra-title"
                slotProps={{
                    paper: {
                        sx: { borderRadius: 4 }
                    }
                }}
            >

                <DialogTitle
                    id="eliminar-compra-title"
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        fontWeight: 700
                    }}
                >

                    <DeleteIcon color="error" />

                    Anular Compra

                </DialogTitle>


                <DialogContent>

                    <DialogContentText>
                        ¿Deseas anular la compra
                        #{compraEliminar?.id}?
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
                            Proveedor: {compraEliminar?.proveedor}
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 0.5 }}
                        >
                            Fecha: {compraEliminar?.fecha}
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
                                compraEliminar?.montoTotal
                            )}
                        </Typography>

                    </Box>


                    <Alert
                        severity="warning"
                        sx={{ mt: 2, borderRadius: 2 }}
                    >
                        Al anular esta compra se descontarán del inventario
                        las cantidades ingresadas. Si las existencias son
                        insuficientes, el sistema rechazará la operación.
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
                                aria-label="Eliminando compra"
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
