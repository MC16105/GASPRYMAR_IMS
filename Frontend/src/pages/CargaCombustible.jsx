import { useEffect, useState } from "react";
import usePagination from "../hooks/usePagination";
import TablePagination from "../components/TablePagination";
import {
    Box, Typography, Paper, Button, Table,
    TableBody, TableCell, TableContainer, TableHead,
    TableRow, IconButton, CircularProgress, Alert,
    Dialog, DialogTitle, DialogContent, DialogContentText,
    DialogActions, TextField, Tooltip, MenuItem,
    Chip, useMediaQuery
} from "@mui/material";

import { useTheme } from "@mui/material/styles";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import LocalGasStationIcon from "@mui/icons-material/LocalGasStation";
import RefreshIcon from "@mui/icons-material/Refresh";
import PaymentsIcon from "@mui/icons-material/Payments";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";

import {
    listarCargasCombustible,
    crearCargaCombustible,
    actualizarCargaCombustible,
    eliminarCargaCombustible
} from "../services/cargaCombustibleService";

import api from "../api/axiosConfig";
import { useNotification } from "../contexts/NotificationContext";
import { LOGO_GREEN } from "../layouts/layoutConfig";

// ESTADO INICIAL

const initialState = {
    vehiculoId: "",
    proveedorId: "",
    fecha: "",
    galones: "",
    precioGalon: "",
    kilometraje: "",
    tipoCombustible: "",
    numeroFactura: "",
    observaciones: ""
};

// CATÁLOGOS

const combustibles = [
    { value: "DIESEL", label: "Diésel", color: "warning" },
    { value: "REGULAR", label: "Regular", color: "success" },
    { value: "SUPER", label: "Súper", color: "info" }
];

const documentos = [
    { value: "CCF", label: "Comprobante de Crédito Fiscal" },
    { value: "FCF", label: "Factura de Consumidor Final" },
    { value: "DTE", label: "Documento Tributario Electrónico" }
];

const columnas = [
    "ID", "Vehículo", "Proveedor", "Fecha",
    "Galones", "Precio/Galón", "Total", "Kilometraje",
    "Combustible", "Documento", "Observaciones", "Acciones"
];

// ESTILOS

const buttonStyle = {
    fontWeight: 600,
    color: LOGO_GREEN,
    borderColor: LOGO_GREEN,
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
    minWidth: 1300,
    "& .MuiTableCell-head": {
        fontWeight: 700,
        color: "#475569",
        backgroundColor: "#f8fafc",
        whiteSpace: "nowrap",
        py: 2
    },
    "& .MuiTableCell-body": {
        color: "#334155"
    }
};

// FUNCIONES AUXILIARES

const obtenerFechaLocal = () => {
    const fecha = new Date();

    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
};

const esNumeroValido = (valor) =>
    valor != null &&
    String(valor).trim() !== "" &&
    Number.isFinite(Number(valor));

const formatoMoneda = new Intl.NumberFormat("es-SV", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

const formatoCantidad = new Intl.NumberFormat("es-SV", {
    maximumFractionDigits: 6
});

const formatearMoneda = (valor) =>
    esNumeroValido(valor)
        ? formatoMoneda.format(Number(valor))
        : "N/D";

const formatearCantidad = (valor) =>
    esNumeroValido(valor)
        ? formatoCantidad.format(Number(valor))
        : "N/D";

const obtenerCombustible = (tipo) =>
    combustibles.find((item) => item.value === tipo) ?? {
        label: tipo || "N/D",
        color: "default"
    };

const obtenerMensajeError = (err, mensajeDefault) => {
    const data = err.response?.data;

    if (typeof data?.message === "string" && data.message.trim()) {
        return data.message;
    }

    if (typeof data?.mensaje === "string" && data.mensaje.trim()) {
        return data.mensaje;
    }

    return mensajeDefault;
};

// TARJETA DE RESUMEN

function TarjetaResumen({ titulo, valor, icono, color }) {
    return (
        <Paper
            elevation={0}
            sx={{
                ...paperStyle,
                p: { xs: 2, md: 2.5 },
                borderLeft: `4px solid ${color}`,
                display: "flex",
                alignItems: "center",
                gap: 2,
                minWidth: 0
            }}
        >
            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 48,
                    height: 48,
                    flexShrink: 0,
                    borderRadius: 3,
                    backgroundColor: `${color}15`,
                    color
                }}
            >
                {icono}
            </Box>

            <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary">
                    {titulo}
                </Typography>

                <Typography
                    variant="h5"
                    sx={{
                        fontWeight: 800,
                        color: "#1e293b",
                        fontSize: { xs: "1.2rem", md: "1.5rem" },
                        overflowWrap: "anywhere"
                    }}
                >
                    {valor}
                </Typography>
            </Box>
        </Paper>
    );
}

// COMPONENTE PRINCIPAL

export default function CargaCombustible() {
    const notify = useNotification();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

    const [cargas, setCargas] = useState([]);
    const [vehiculos, setVehiculos] = useState([]);
    const [proveedores, setProveedores] = useState([]);

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const [openModal, setOpenModal] = useState(false);
    const [cargaActual, setCargaActual] = useState({ ...initialState });
    const [isEditing, setIsEditing] = useState(false);
    const [guardando, setGuardando] = useState(false);

    const [cargaEliminar, setCargaEliminar] = useState(null);
    const [eliminando, setEliminando] = useState(false);

    const operando = guardando || eliminando;

    // CARGAR DATOS

    useEffect(() => {
        cargarDatos();
    }, []);

    const cargarDatos = async () => {
        try {
            setCargando(true);
            setError("");

            const [
                cargasResponse,
                vehiculosResponse,
                proveedoresResponse
            ] = await Promise.all([
                listarCargasCombustible(),
                api.get("/vehiculos"),
                api.get("/proveedores")
            ]);

            setCargas(cargasResponse.data);
            setVehiculos(vehiculosResponse.data);
            setProveedores(proveedoresResponse.data);

            return true;

        } catch (err) {
            console.error("Error cargando combustible:", err);
            setError("No se pudieron cargar los datos de combustible.");
            return false;

        } finally {
            setCargando(false);
        }
    };

    // RESUMEN GENERAL

    const totalGalones = cargas.reduce(
        (total, carga) =>
            total + (esNumeroValido(carga.galones)
                ? Number(carga.galones)
                : 0),
        0
    );

    const totalGastado = cargas.reduce(
        (total, carga) =>
            total + (esNumeroValido(carga.total)
                ? Number(carga.total)
                : 0),
        0
    );

    const resumenCompleto = cargas.every(
        (carga) =>
            esNumeroValido(carga.galones) &&
            esNumeroValido(carga.total)
    );

    // TOTAL DEL FORMULARIO

    const galones = Number(cargaActual.galones) || 0;
    const precioGalon = Number(cargaActual.precioGalon) || 0;

    const totalCalculado = galones * precioGalon;

    const vehiculoSeleccionado = vehiculos.find(
        (vehiculo) =>
            String(vehiculo.id) === String(cargaActual.vehiculoId)
    );

    const proveedorSeleccionado = proveedores.find(
        (proveedor) =>
            String(proveedor.id) === String(cargaActual.proveedorId)
    );

    // ABRIR FORMULARIO

    const handleAbrirCrear = () => {
        if (vehiculos.length === 0) {
            notify("Debes registrar al menos un vehículo.", "warning");
            return;
        }

        if (proveedores.length === 0) {
            notify("Debes registrar al menos un proveedor.", "warning");
            return;
        }

        setCargaActual({
            ...initialState,
            fecha: obtenerFechaLocal()
        });

        setIsEditing(false);
        setOpenModal(true);
    };

    const handleAbrirEditar = (carga) => {
        setCargaActual({
            id: carga.id,
            vehiculoId: carga.vehiculoId ?? "",
            proveedorId: carga.proveedorId ?? "",
            fecha: carga.fecha ?? "",
            galones: carga.galones ?? "",
            precioGalon: carga.precioGalon ?? "",
            kilometraje: carga.kilometraje ?? "",
            tipoCombustible: carga.tipoCombustible ?? "",
            numeroFactura: carga.numeroFactura ?? "",
            observaciones: carga.observaciones ?? ""
        });

        setIsEditing(true);
        setOpenModal(true);
    };

    const handleCerrarModal = () => {
        if (guardando) return;

        setOpenModal(false);
        setCargaActual({ ...initialState });
        setIsEditing(false);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setCargaActual((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // GUARDAR / ACTUALIZAR

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (operando) return;

        if (!vehiculoSeleccionado || !proveedorSeleccionado) {
            notify(
                "Selecciona un vehículo y un proveedor válidos.",
                "warning"
            );
            return;
        }

        if (!cargaActual.fecha) {
            notify("Debes ingresar una fecha.", "warning");
            return;
        }

        if (
            !esNumeroValido(cargaActual.galones) ||
            galones < 0.01
        ) {
            notify(
                "La cantidad de galones debe ser igual o mayor a 0.01.",
                "warning"
            );
            return;
        }

        if (
            !esNumeroValido(cargaActual.precioGalon) ||
            precioGalon < 0.01
        ) {
            notify(
                "El precio por galón debe ser igual o mayor a $0.01.",
                "warning"
            );
            return;
        }

        const kilometraje = Number(cargaActual.kilometraje);

        if (
            !esNumeroValido(cargaActual.kilometraje) ||
            !Number.isInteger(kilometraje) ||
            kilometraje < 0
        ) {
            notify(
                "El kilometraje debe ser un número entero no negativo.",
                "warning"
            );
            return;
        }

        if (!combustibles.some(
            (item) => item.value === cargaActual.tipoCombustible
        )) {
            notify("Selecciona un combustible válido.", "warning");
            return;
        }

        if (!documentos.some(
            (item) => item.value === cargaActual.numeroFactura
        )) {
            notify("Selecciona un tipo de documento válido.", "warning");
            return;
        }

        if (!cargaActual.observaciones.trim()) {
            notify("Debes ingresar las observaciones.", "warning");
            return;
        }

        // CONTRATO ORIGINAL CON SPRING

        const payload = {
            vehiculoId: Number(cargaActual.vehiculoId),
            proveedorId: Number(cargaActual.proveedorId),
            fecha: cargaActual.fecha,
            galones,
            precioGalon,
            kilometraje,
            tipoCombustible: cargaActual.tipoCombustible,
            numeroFactura: cargaActual.numeroFactura,
            observaciones: cargaActual.observaciones.trim()
        };

        try {
            setGuardando(true);

            if (isEditing) {
                await actualizarCargaCombustible(
                    cargaActual.id,
                    payload
                );
            } else {
                await crearCargaCombustible(payload);
            }

            const mensaje = isEditing
                ? "Carga de combustible actualizada correctamente."
                : "Carga de combustible registrada correctamente.";

            setOpenModal(false);
            setCargaActual({ ...initialState });
            setIsEditing(false);

            const actualizado = await cargarDatos();

            notify(
                actualizado
                    ? mensaje
                    : "Carga guardada, pero no se pudo actualizar el listado.",
                actualizado ? "success" : "warning"
            );

        } catch (err) {
            console.error("Error guardando carga:", err);

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo guardar la carga de combustible."
                ),
                "error"
            );

        } finally {
            setGuardando(false);
        }
    };

    // ELIMINAR

    const handleCerrarEliminar = () => {
        if (eliminando) return;
        setCargaEliminar(null);
    };

    const handleEliminar = async () => {
        if (!cargaEliminar || operando) return;

        try {
            setEliminando(true);

            await eliminarCargaCombustible(cargaEliminar.id);

            setCargaEliminar(null);

            const actualizado = await cargarDatos();

            notify(
                actualizado
                    ? "Carga de combustible eliminada correctamente."
                    : "Carga eliminada, pero no se pudo actualizar el listado.",
                actualizado ? "success" : "warning"
            );

        } catch (err) {
            console.error("Error eliminando carga:", err);

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo eliminar la carga de combustible."
                ),
                "error"
            );

        } finally {
            setEliminando(false);
        }
    };

    return (
        <Box sx={{ p: { xs: 0, sm: 1 }, minWidth: 0 }}>

            {/* CABECERA RESPONSIVE */}

            <Box
                sx={{
                    display: "flex",
                    flexDirection: { xs: "column", sm: "row" },
                    justifyContent: "space-between",
                    alignItems: { xs: "stretch", sm: "center" },
                    gap: 2,
                    mb: 3,
                    backgroundColor: "#ffffff",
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
                            color: "#1e293b",
                            letterSpacing: "-0.5px",
                            fontSize: { xs: "1.25rem", sm: "1.5rem" }
                        }}
                    >
                        Control de Combustible
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{ color: "#64748b", mt: 0.5 }}
                    >
                        Registro y control de cargas de combustible
                        de GASPRYMAR
                    </Typography>
                </Box>

                <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={handleAbrirCrear}
                    disabled={cargando || operando || Boolean(error)}
                    sx={{
                        ...buttonStyle,
                        width: { xs: "100%", sm: "auto" },
                        flexShrink: 0
                    }}
                >
                    Nueva Carga
                </Button>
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

            {/* RESUMEN GENERAL */}

            {!cargando && !error && (
                <>
                    <Box
                        sx={{
                            display: "grid",
                            gridTemplateColumns: {
                                xs: "minmax(0,1fr)",
                                sm: "repeat(2,minmax(0,1fr))",
                                lg: "repeat(3,minmax(0,1fr))"
                            },
                            gap: 2,
                            mb: 3
                        }}
                    >
                        <TarjetaResumen
                            titulo="Cargas registradas"
                            valor={cargas.length}
                            icono={<ReceiptLongIcon />}
                            color="#3b82f6"
                        />

                        <TarjetaResumen
                            titulo="Galones registrados"
                            valor={formatearCantidad(totalGalones)}
                            icono={<LocalGasStationIcon />}
                            color="#d97706"
                        />

                        <TarjetaResumen
                            titulo="Gasto registrado"
                            valor={formatearMoneda(totalGastado)}
                            icono={<PaymentsIcon />}
                            color={LOGO_GREEN}
                        />
                    </Box>

                    {!resumenCompleto && (
                        <Alert severity="warning" sx={{ mb: 3 }}>
                            El resumen es parcial porque existen
                            registros sin cantidades o importes válidos.
                        </Alert>
                    )}
                </>
            )}

            {/* TABLA PRINCIPAL */}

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
                    <Box sx={{
                        display: "flex",
                        justifyContent: "center",
                        p: 6
                    }}>
                        <CircularProgress
                            aria-label="Cargando combustible"
                            sx={{ color: LOGO_GREEN }}
                        />
                    </Box>
                ) : !error ? (
                    <>
                        {isMobile && (
                            <Box sx={{
                                px: 2,
                                py: 1,
                                backgroundColor: "#f8fafc",
                                borderBottom: "1px solid #e2e8f0"
                            }}>
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Deslice horizontalmente para
                                    ver todos los datos.
                                </Typography>
                            </Box>
                        )}

                        <TableContainer sx={{
                            width: "100%",
                            maxWidth: "100%",
                            overflowX: "auto"
                        }}>
                            <Table
                                aria-label="Cargas de combustible"
                                size={isMobile ? "small" : "medium"}
                                sx={tableStyle}
                            >
                                <TableHead>
                                    <TableRow>
                                        {columnas.map((columna) => (
                                            <TableCell
                                                key={columna}
                                                align={
                                                    columna === "Acciones"
                                                        ? "center"
                                                        : [
                                                            "Galones",
                                                            "Precio/Galón",
                                                            "Total",
                                                            "Kilometraje"
                                                        ].includes(columna)
                                                            ? "right"
                                                            : "left"
                                                }
                                            >
                                                {columna}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                </TableHead>

                                <TableBody>
                                    {cargas.map((carga, index) => {
                                        const combustible =
                                            obtenerCombustible(
                                                carga.tipoCombustible
                                            );

                                        return (
                                            <TableRow
                                                key={carga.id}
                                                sx={{
                                                    backgroundColor:
                                                        index % 2 === 0
                                                            ? "#ffffff"
                                                            : "#fcfdff",
                                                    "&:hover": {
                                                        backgroundColor: "#f1f5f9"
                                                    }
                                                }}
                                            >
                                                <TableCell>
                                                    #{carga.id}
                                                </TableCell>

                                                <TableCell sx={{ fontWeight: 600 }}>
                                                    {carga.vehiculo}
                                                </TableCell>

                                                <TableCell>
                                                    {carga.proveedor}
                                                </TableCell>

                                                <TableCell sx={{ whiteSpace: "nowrap" }}>
                                                    {carga.fecha}
                                                </TableCell>

                                                <TableCell align="right">
                                                    {formatearCantidad(carga.galones)}
                                                </TableCell>

                                                <TableCell align="right">
                                                    {formatearMoneda(carga.precioGalon)}
                                                </TableCell>

                                                <TableCell align="right">
                                                    <Typography
                                                        variant="body2"
                                                        sx={{
                                                            fontWeight: 700,
                                                            color: LOGO_GREEN
                                                        }}
                                                    >
                                                        {formatearMoneda(carga.total)}
                                                    </Typography>
                                                </TableCell>

                                                <TableCell align="right">
                                                    {formatearCantidad(carga.kilometraje)}
                                                </TableCell>

                                                <TableCell>
                                                    <Chip
                                                        size="small"
                                                        label={combustible.label}
                                                        color={combustible.color}
                                                        variant="outlined"
                                                        sx={{ fontWeight: 600 }}
                                                    />
                                                </TableCell>

                                                <TableCell>
                                                    <Chip
                                                        size="small"
                                                        label={carga.numeroFactura || "N/D"}
                                                        variant="outlined"
                                                    />
                                                </TableCell>

                                                <TableCell sx={{
                                                    minWidth: 150,
                                                    maxWidth: 280,
                                                    overflowWrap: "anywhere"
                                                }}>
                                                    {carga.observaciones || "N/D"}
                                                </TableCell>

                                                <TableCell align="center">
                                                    <Box sx={{
                                                        display: "flex",
                                                        justifyContent: "center",
                                                        gap: 1
                                                    }}>
                                                        <Tooltip title="Editar">
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    disabled={operando}
                                                                    aria-label={`Editar carga ${carga.id}`}
                                                                    onClick={() =>
                                                                        handleAbrirEditar(carga)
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

                                                        <Tooltip title="Eliminar">
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    disabled={operando}
                                                                    aria-label={`Eliminar carga ${carga.id}`}
                                                                    onClick={() =>
                                                                        setCargaEliminar(carga)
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
                                                    </Box>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}

                                    {cargas.length === 0 && (
                                        <TableRow>
                                            <TableCell
                                                colSpan={12}
                                                align="center"
                                                sx={{ py: 6, color: "#94a3b8" }}
                                            >
                                                No hay cargas de combustible registradas.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>

                        <Box sx={{
                            px: 2,
                            py: 1.5,
                            backgroundColor: "#f8fafc",
                            borderTop: "1px solid #e2e8f0"
                        }}>
                            <Typography
                                variant="caption"
                                sx={{ color: "#64748b", fontWeight: 600 }}
                            >
                                Total de registros: {cargas.length}
                            </Typography>
                        </Box>
                    </>
                ) : null}
            </Paper>

            {/* FORMULARIO */}

            <Dialog
                open={openModal}
                onClose={handleCerrarModal}
                fullWidth
                fullScreen={isMobile}
                maxWidth="md"
                scroll="paper"
                disableEscapeKeyDown={guardando}
                aria-labelledby="combustible-dialog-title"
                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: { xs: 0, sm: 4 }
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
                        id="combustible-dialog-title"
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
                        <LocalGasStationIcon sx={{ color: LOGO_GREEN }} />

                        {isEditing
                            ? "Editar Carga de Combustible"
                            : "Registrar Nueva Carga"}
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
                        <Box sx={{
                            display: "grid",
                            gridTemplateColumns: {
                                xs: "minmax(0,1fr)",
                                sm: "repeat(2,minmax(0,1fr))"
                            },
                            gap: 2.5,
                            pt: 1
                        }}>

                            {/* VEHÍCULO */}

                            <TextField
                                select
                                name="vehiculoId"
                                label="Vehículo"
                                required
                                fullWidth
                                disabled={guardando}
                                value={cargaActual.vehiculoId}
                                onChange={handleChange}
                                sx={{
                                    ...inputStyle,
                                    gridColumn: "1 / -1"
                                }}
                            >
                                {vehiculos.map((vehiculo) => (
                                    <MenuItem
                                        key={vehiculo.id}
                                        value={vehiculo.id}
                                        sx={{ whiteSpace: "normal" }}
                                    >
                                        {vehiculo.placa} - {vehiculo.marca}
                                        {" "}{vehiculo.modelo}
                                    </MenuItem>
                                ))}

                                {cargaActual.vehiculoId !== "" &&
                                    !vehiculoSeleccionado && (
                                        <MenuItem
                                            value={cargaActual.vehiculoId}
                                            disabled
                                        >
                                            Vehículo no disponible
                                        </MenuItem>
                                    )}
                            </TextField>

                            {/* PROVEEDOR */}

                            <TextField
                                select
                                name="proveedorId"
                                label="Proveedor"
                                required
                                fullWidth
                                disabled={guardando}
                                value={cargaActual.proveedorId}
                                onChange={handleChange}
                                sx={{
                                    ...inputStyle,
                                    gridColumn: "1 / -1"
                                }}
                            >
                                {proveedores.map((proveedor) => (
                                    <MenuItem
                                        key={proveedor.id}
                                        value={proveedor.id}
                                        sx={{ whiteSpace: "normal" }}
                                    >
                                        {proveedor.nombreRazonSocial}
                                    </MenuItem>
                                ))}

                                {cargaActual.proveedorId !== "" &&
                                    !proveedorSeleccionado && (
                                        <MenuItem
                                            value={cargaActual.proveedorId}
                                            disabled
                                        >
                                            Proveedor no disponible
                                        </MenuItem>
                                    )}
                            </TextField>

                            {/* FECHA */}

                            <TextField
                                name="fecha"
                                label="Fecha"
                                type="date"
                                required
                                fullWidth
                                disabled={guardando}
                                value={cargaActual.fecha}
                                onChange={handleChange}
                                slotProps={{
                                    inputLabel: { shrink: true }
                                }}
                                sx={inputStyle}
                            />

                            {/* KILOMETRAJE */}

                            <TextField
                                name="kilometraje"
                                label="Kilometraje"
                                type="number"
                                required
                                fullWidth
                                disabled={guardando}
                                value={cargaActual.kilometraje}
                                onChange={handleChange}
                                slotProps={{
                                    htmlInput: {
                                        min: 0,
                                        step: 1
                                    }
                                }}
                                sx={inputStyle}
                            />

                            {/* COMBUSTIBLE */}

                            <TextField
                                select
                                name="tipoCombustible"
                                label="Tipo de Combustible"
                                required
                                fullWidth
                                disabled={guardando}
                                value={cargaActual.tipoCombustible}
                                onChange={handleChange}
                                sx={{
                                    ...inputStyle,
                                    gridColumn: "1 / -1"
                                }}
                            >
                                {combustibles.map((combustible) => (
                                    <MenuItem
                                        key={combustible.value}
                                        value={combustible.value}
                                    >
                                        {combustible.label}
                                    </MenuItem>
                                ))}
                            </TextField>

                            {/* GALONES */}

                            <TextField
                                name="galones"
                                label="Galones"
                                type="number"
                                required
                                fullWidth
                                disabled={guardando}
                                value={cargaActual.galones}
                                onChange={handleChange}
                                slotProps={{
                                    htmlInput: {
                                        min: 0.01,
                                        step: "0.01"
                                    }
                                }}
                                sx={inputStyle}
                            />

                            {/* PRECIO */}

                            <TextField
                                name="precioGalon"
                                label="Precio por Galón ($)"
                                type="number"
                                required
                                fullWidth
                                disabled={guardando}
                                value={cargaActual.precioGalon}
                                onChange={handleChange}
                                slotProps={{
                                    htmlInput: {
                                        min: 0.01,
                                        step: "0.01"
                                    }
                                }}
                                sx={inputStyle}
                            />

                            {/* TOTAL AUTOMÁTICO */}

                            <Paper
                                elevation={0}
                                sx={{
                                    gridColumn: "1 / -1",
                                    p: 3,
                                    borderRadius: 3,
                                    backgroundColor: "rgba(30,86,49,0.05)",
                                    border: "1px solid rgba(30,86,49,0.15)"
                                }}
                            >
                                <Box sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    gap: 2,
                                    flexWrap: "wrap"
                                }}>
                                    <Box>
                                        <Typography
                                            variant="body2"
                                            color="text.secondary"
                                        >
                                            Total calculado
                                        </Typography>

                                        <Typography
                                            variant="h4"
                                            sx={{
                                                fontWeight: 800,
                                                color: LOGO_GREEN,
                                                mt: 0.5,
                                                overflowWrap: "anywhere"
                                            }}
                                        >
                                            {formatearMoneda(totalCalculado)}
                                        </Typography>
                                    </Box>

                                    <PaymentsIcon sx={{
                                        fontSize: 42,
                                        color: LOGO_GREEN,
                                        opacity: 0.7
                                    }} />
                                </Box>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{ display: "block", mt: 1 }}
                                >
                                    {formatearCantidad(galones)} galones
                                    {" × "}
                                    {formatearMoneda(precioGalon)}
                                    {" por galón"}
                                </Typography>
                            </Paper>

                            {/* DOCUMENTO */}

                            <TextField
                                select
                                name="numeroFactura"
                                label="Tipo de Documento"
                                required
                                fullWidth
                                disabled={guardando}
                                value={cargaActual.numeroFactura}
                                onChange={handleChange}
                                sx={{
                                    ...inputStyle,
                                    gridColumn: "1 / -1"
                                }}
                            >
                                {documentos.map((documento) => (
                                    <MenuItem
                                        key={documento.value}
                                        value={documento.value}
                                        sx={{ whiteSpace: "normal" }}
                                    >
                                        {documento.label}
                                    </MenuItem>
                                ))}
                            </TextField>

                            {/* OBSERVACIONES */}

                            <TextField
                                name="observaciones"
                                label="Observaciones"
                                required
                                fullWidth
                                multiline
                                minRows={3}
                                disabled={guardando}
                                value={cargaActual.observaciones}
                                onChange={handleChange}
                                sx={{
                                    ...inputStyle,
                                    gridColumn: "1 / -1"
                                }}
                            />
                        </Box>
                    </DialogContent>

                    <DialogActions sx={{
                        px: { xs: 2, sm: 3 },
                        py: 2.5,
                        gap: 1
                    }}>
                        <Button
                            onClick={handleCerrarModal}
                            disabled={guardando}
                            sx={{
                                flex: { xs: 1, sm: "initial" },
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
                                flex: { xs: 1, sm: "initial" },
                                minWidth: 120
                            }}
                        >
                            {guardando ? (
                                <CircularProgress
                                    size={22}
                                    aria-label="Guardando carga"
                                    sx={{ color: LOGO_GREEN }}
                                />
                            ) : (
                                isEditing ? "Actualizar" : "Guardar"
                            )}
                        </Button>
                    </DialogActions>
                </Box>
            </Dialog>

            {/* CONFIRMACIÓN DE ELIMINACIÓN */}

            <Dialog
                open={Boolean(cargaEliminar)}
                onClose={handleCerrarEliminar}
                fullWidth
                maxWidth="xs"
                disableEscapeKeyDown={eliminando}
                aria-labelledby="eliminar-carga-title"
                slotProps={{
                    paper: {
                        sx: { borderRadius: 4 }
                    }
                }}
            >
                <DialogTitle
                    id="eliminar-carga-title"
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        fontWeight: 700
                    }}
                >
                    <DeleteIcon color="error" />
                    Eliminar Carga
                </DialogTitle>

                <DialogContent>
                    <DialogContentText>
                        ¿Deseas eliminar la carga de combustible
                        #{cargaEliminar?.id}?
                    </DialogContentText>

                    {cargaEliminar && (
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
                            <Typography sx={{ fontWeight: 700 }}>
                                {cargaEliminar.vehiculo}
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                            >
                                {cargaEliminar.proveedor}
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mt: 1 }}
                            >
                                Fecha: {cargaEliminar.fecha}
                            </Typography>

                            <Chip
                                size="small"
                                label={
                                    obtenerCombustible(
                                        cargaEliminar.tipoCombustible
                                    ).label
                                }
                                color={
                                    obtenerCombustible(
                                        cargaEliminar.tipoCombustible
                                    ).color
                                }
                                sx={{ my: 1 }}
                            />

                            <Typography variant="body2">
                                {formatearCantidad(cargaEliminar.galones)}
                                {" galones"}
                            </Typography>

                            <Typography
                                variant="h5"
                                sx={{
                                    fontWeight: 800,
                                    color: LOGO_GREEN,
                                    mt: 1
                                }}
                            >
                                {formatearMoneda(cargaEliminar.total)}
                            </Typography>
                        </Paper>
                    )}

                    <Alert
                        severity="warning"
                        sx={{ mt: 2, borderRadius: 2 }}
                    >
                        Este registro está relacionado con los gastos
                        de combustible. Verifica la información
                        antes de eliminarlo.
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
                                aria-label="Eliminando carga"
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