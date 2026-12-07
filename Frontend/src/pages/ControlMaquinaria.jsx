import { useEffect, useState } from "react";
import usePagination from "../hooks/usePagination";
import TablePagination from "../components/TablePagination";
import {
    Box, Typography, Paper, Button, Table,
    TableBody, TableCell, TableContainer, TableHead,
    TableRow, IconButton, CircularProgress, Alert,
    Dialog, DialogTitle, DialogContent, DialogContentText,
    DialogActions, TextField, Tooltip, MenuItem,
    Divider, Chip, useMediaQuery
} from "@mui/material";

import { useTheme } from "@mui/material/styles";

import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import VisibilityIcon from "@mui/icons-material/Visibility";
import PrecisionManufacturingIcon from "@mui/icons-material/PrecisionManufacturing";
import RefreshIcon from "@mui/icons-material/Refresh";

import {
    listarControlesMaquinaria,
    crearControlMaquinaria,
    eliminarControlMaquinaria
} from "../services/controlMaquinariaService.js";

import api from "../api/axiosConfig";
import { useNotification } from "../contexts/NotificationContext";
import { LOGO_GREEN } from "../layouts/layoutConfig";
import { canCreate, canRead, canDelete } from "../utils/permissions";

const MODULE = "control_maquinaria";

// ESTADO INICIAL

const initialState = {
    maquinariaId: "",
    fecha: "",
    horasUso: "",
    operador: "",
    detalles: []
};

const crearDetalleVacio = () => ({
    key: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
    insumoId: "",
    cantidad: ""
});

// ESTILOS REUTILIZABLES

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

const gridStyle = {
    display: "grid",
    gridTemplateColumns: {
        xs: "minmax(0,1fr)",
        sm: "repeat(2,minmax(0,1fr))"
    },
    gap: 2.5
};

const dialogPaper = {
    paper: {
        sx: { borderRadius: { xs: 0, sm: 4 } }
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

const obtenerStock = (insumo) => {
    const valor = insumo?.stockActual;

    if (
        valor == null ||
        String(valor).trim() === "" ||
        !Number.isFinite(Number(valor))
    ) {
        return null;
    }

    return Number(valor);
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

// COMPONENTE PRINCIPAL

export default function ControlMaquinaria() {
    const notify = useNotification();
    const puedeCrear = canCreate(MODULE);
    const puedeEliminar = canDelete(MODULE);
    const puedeConsultar = canRead(MODULE);
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

    const [controles, setControles] = useState([]);
    const [maquinarias, setMaquinarias] = useState([]);
    const [insumos, setInsumos] = useState([]);

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const [openModal, setOpenModal] = useState(false);
    const [controlActual, setControlActual] = useState(initialState);
    const [guardando, setGuardando] = useState(false);

    const [controlSeleccionado, setControlSeleccionado] = useState(null);
    const [controlEliminar, setControlEliminar] = useState(null);
    const [eliminando, setEliminando] = useState(false);

    const operando = guardando || eliminando;

    const pagination = usePagination(controles, 10);

    // CARGAR DATOS

    useEffect(() => {
        cargarDatos();
    }, []);

    const cargarDatos = async () => {
        try {
            setCargando(true);
            setError("");

            const [controlesResponse, maquinariasResponse, insumosResponse] =
                await Promise.all([
                    listarControlesMaquinaria(),
                    api.get("/maquinarias"),
                    api.get("/insumos")
                ]);

            setControles(controlesResponse.data);
            setMaquinarias(maquinariasResponse.data);
            setInsumos(insumosResponse.data);

            return true;
        } catch (err) {
            console.error("Error cargando controles:", err);
            setError("No se pudieron cargar los datos de Control de Maquinaria.");
            return false;
        } finally {
            setCargando(false);
        }
    };

    // FORMULARIO

    const handleAbrirCrear = () => {
        if (!canCreate(MODULE)) return;
        if (maquinarias.length === 0) {
            notify("Debes registrar al menos una maquinaria.", "warning");
            return;
        }

        if (insumos.length === 0) {
            notify("Debes registrar al menos un insumo.", "warning");
            return;
        }

        setControlActual({
            ...initialState,
            fecha: obtenerFechaLocal(),
            detalles: [crearDetalleVacio()]
        });

        setOpenModal(true);
    };

    const handleCerrarModal = () => {
        if (guardando) return;

        setOpenModal(false);
        setControlActual(initialState);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setControlActual((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // DETALLES DINÁMICOS

    const agregarDetalle = () => {
        if (guardando) return;

        if (insumos.length === 0) {
            notify("No hay insumos disponibles.", "warning");
            return;
        }

        setControlActual((prev) => ({
            ...prev,
            detalles: [...prev.detalles, crearDetalleVacio()]
        }));
    };

    const actualizarDetalle = (key, campo, valor) => {
        setControlActual((prev) => ({
            ...prev,
            detalles: prev.detalles.map((detalle) =>
                detalle.key === key
                    ? { ...detalle, [campo]: valor }
                    : detalle
            )
        }));
    };

    const eliminarDetalle = (key) => {
        if (guardando) return;

        setControlActual((prev) => prev.detalles.length <= 1 ? prev : ({
            ...prev,
            detalles: prev.detalles.filter((detalle) => detalle.key !== key)
        }));
    };

    const obtenerInsumo = (id) =>
        insumos.find((insumo) => String(insumo.id) === String(id));

    // CONSUMO ACUMULADO

    const consumos = controlActual.detalles.reduce((acumulado, detalle) => {
        const cantidad = Number(detalle.cantidad);

        if (
            detalle.insumoId !== "" &&
            Number.isInteger(cantidad) &&
            cantidad >= 1
        ) {
            const id = String(detalle.insumoId);
            acumulado[id] = (acumulado[id] || 0) + cantidad;
        }

        return acumulado;
    }, {});

    const hayStockInsuficiente = Object.entries(consumos).some(
        ([id, cantidad]) => {
            const stock = obtenerStock(obtenerInsumo(id));
            return stock !== null && cantidad > stock;
        }
    );

    // GUARDAR CONTROL

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!canCreate(MODULE) || operando) return;

        const maquinariaValida = maquinarias.some(
            (item) => String(item.id) === String(controlActual.maquinariaId)
        );

        if (!maquinariaValida) {
            notify("Selecciona una maquinaria válida.", "warning");
            return;
        }

        if (!controlActual.fecha) {
            notify("Debes ingresar una fecha.", "warning");
            return;
        }

        if (!String(controlActual.horasUso).trim()) {
            notify("Debes ingresar las horas de uso.", "warning");
            return;
        }

        if (!controlActual.operador.trim()) {
            notify("Debes ingresar el operador.", "warning");
            return;
        }

        if (controlActual.detalles.length === 0) {
            notify("Debes registrar al menos un insumo utilizado.", "warning");
            return;
        }

        for (const detalle of controlActual.detalles) {
            const insumo = obtenerInsumo(detalle.insumoId);
            const cantidad = Number(detalle.cantidad);

            if (!insumo) {
                notify("Selecciona un insumo válido en cada detalle.", "warning");
                return;
            }

            if (!Number.isInteger(cantidad) || cantidad < 1) {
                notify("Las cantidades deben ser números enteros positivos.", "warning");
                return;
            }
        }

        for (const [id, cantidad] of Object.entries(consumos)) {
            const insumo = obtenerInsumo(id);
            const stock = obtenerStock(insumo);

            if (stock !== null && cantidad > stock) {
                notify(
                    `Stock insuficiente para ${insumo.nombre}. Disponible: ${stock}.`,
                    "warning"
                );
                return;
            }
        }

        // CONTRATO ORIGINAL CON SPRING

        const payload = {
            maquinariaId: Number(controlActual.maquinariaId),
            fecha: controlActual.fecha,
            horasUso: controlActual.horasUso,
            operador: controlActual.operador.trim(),
            detalles: controlActual.detalles.map((detalle) => ({
                insumoId: Number(detalle.insumoId),
                cantidad: Number(detalle.cantidad)
            }))
        };

        try {
            setGuardando(true);

            await crearControlMaquinaria(payload);

            setOpenModal(false);
            setControlActual(initialState);

            const actualizado = await cargarDatos();

            notify(
                actualizado
                    ? "Control de maquinaria registrado correctamente."
                    : "Control registrado, pero no se pudo actualizar el listado.",
                actualizado ? "success" : "warning"
            );
        } catch (err) {
            console.error("Error guardando control:", err);

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo guardar el control de maquinaria."
                ),
                "error"
            );
        } finally {
            setGuardando(false);
        }
    };

    // ELIMINAR CONTROL

    const handleCerrarEliminar = () => {
        if (!eliminando) setControlEliminar(null);
    };

    const handleEliminar = async () => {
        if (!canDelete(MODULE) || !controlEliminar || operando) return;

        try {
            setEliminando(true);

            await eliminarControlMaquinaria(controlEliminar.id);
            setControlEliminar(null);

            const actualizado = await cargarDatos();

            notify(
                actualizado
                    ? "Control de maquinaria anulado correctamente."
                    : "Control anulado, pero no se pudo actualizar el listado.",
                actualizado ? "success" : "warning"
            );
        } catch (err) {
            console.error("Error eliminando control:", err);

            notify(
                obtenerMensajeError(err, "No se pudo anular el control."),
                "error"
            );
        } finally {
            setEliminando(false);
        }
    };

    return (
        <Box sx={{ p: { xs: 0, sm: 1 }, minWidth: 0 }}>

            {/* CABECERA RESPONSIVE */}

            <Paper elevation={0} sx={{
                ...paperStyle,
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                justifyContent: "space-between",
                alignItems: { xs: "stretch", sm: "center" },
                gap: 2,
                mb: 3,
                background: "linear-gradient(135deg, #0f172a 0%, #14532d 65%, #1e5631 100%)",
                p: { xs: 2, md: 3 }
            }}>
                <Box sx={{ minWidth: 0 }}>
                    <Typography variant="overline" sx={{ color: "#bbf7d0", fontWeight: 700 }}>GASPRYMAR IMS · OPERACIONES</Typography>
                    <Typography component="h1" variant="h5" sx={{
                        fontWeight: 800,
                        color: "#ffffff",
                        letterSpacing: "-0.5px",
                        fontSize: { xs: "1.25rem", sm: "1.5rem" }
                    }}>
                        Control de Maquinaria
                    </Typography>

                    <Typography variant="body2" sx={{ color: "#dcfce7", mt: 0.5 }}>
                        Registro del uso de maquinaria e insumos de GASPRYMAR
                    </Typography>
                </Box>

                {puedeCrear && (
                    <Button
                        variant="outlined"
                        startIcon={<AddIcon />}
                        onClick={handleAbrirCrear}
                        disabled={cargando || operando || Boolean(error) || insumos.length === 0}
                        sx={{
                            ...buttonStyle,
                            backgroundColor: "#ffffff",
                            "&:hover": { backgroundColor: "#dcfce7" },
                            width: { xs: "100%", sm: "auto" },
                            flexShrink: 0
                        }}
                    >
                        Nuevo Control
                    </Button>
                )}
            </Paper>

            {puedeCrear && !cargando && !error && insumos.length === 0 && (
                <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>
                    Debes registrar al menos un insumo antes de crear un control de maquinaria.
                </Alert>
            )}

            {/* ERROR DE CARGA */}

            {error && (
                <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}
                       action={
                           <Button color="inherit" size="small"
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

            {/* TABLA PRINCIPAL */}

            <Paper elevation={0} sx={{
                ...paperStyle,
                width: "100%",
                minWidth: 0,
                overflow: "hidden"
            }}>
                {cargando ? (
                    <Box sx={{ display: "flex", justifyContent: "center", p: 6 }}>
                        <CircularProgress sx={{ color: LOGO_GREEN }}
                                          aria-label="Cargando controles"
                        />
                    </Box>
                ) : !error ? (
                    <>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: 2 }}>
                            <PrecisionManufacturingIcon sx={{ color: LOGO_GREEN }} />
                            <Typography sx={{ fontWeight: 700, flex: 1 }}>Controles registrados</Typography>
                            <Chip size="small" label={`${controles.length} registros`} sx={{ bgcolor: "#dcfce7", color: "#14532d" }} />
                        </Box>
                        {isMobile && (
                            <Box sx={{ px: 2, py: 1, backgroundColor: "#f8fafc" }}>
                                <Typography variant="caption" color="text.secondary">
                                    Deslice horizontalmente para ver todos los datos.
                                </Typography>
                            </Box>
                        )}

                        <TableContainer sx={{ width: "100%", overflowX: "auto" }}>
                            <Table sx={tableStyle}
                                   size={isMobile ? "small" : "medium"}
                                   aria-label="Controles de maquinaria"
                            >
                                <TableHead>
                                    <TableRow>
                                        <TableCell>ID</TableCell>
                                        <TableCell>Maquinaria</TableCell>
                                        <TableCell>Fecha</TableCell>
                                        <TableCell>Horas de Uso</TableCell>
                                        <TableCell>Operador</TableCell>
                                        <TableCell>Insumos</TableCell>
                                        <TableCell align="center">Acciones</TableCell>
                                    </TableRow>
                                </TableHead>

                                <TableBody>
                                    {pagination.registrosPaginados.map((control, index) => (
                                        <TableRow key={control.id} sx={{
                                            backgroundColor: index % 2 === 0
                                                ? "#ffffff" : "#f0fdf4",
                                            "&:hover": { backgroundColor: "#dcfce7" }
                                        }}>
                                            <TableCell>#{control.id}</TableCell>
                                            <TableCell sx={{ fontWeight: 600 }}>
                                                {control.maquinaria}
                                            </TableCell>
                                            <TableCell sx={{ whiteSpace: "nowrap" }}>
                                                {control.fecha}
                                            </TableCell>
                                            <TableCell>
                                                <Chip size="small" variant="outlined"
                                                      label={control.horasUso ?? "N/D"}
                                                />
                                            </TableCell>
                                            <TableCell>{control.operador}</TableCell>
                                            <TableCell>
                                                <Chip size="small" color="success"
                                                      variant="outlined"
                                                      label={Array.isArray(control.detalles)
                                                          ? `${control.detalles.length} detalles`
                                                          : "N/D"}
                                                />
                                            </TableCell>
                                            <TableCell align="center">
                                                <Box sx={{
                                                    display: "flex",
                                                    justifyContent: "center",
                                                    gap: 1
                                                }}>
                                                    <Tooltip title="Ver detalles">
                                                        <IconButton size="small"
                                                                    aria-label={`Ver control ${control.id}`}
                                                                    onClick={() => { if (canRead(MODULE)) setControlSeleccionado(control); }}
                                                                    sx={{
                                                                        color: "#2563eb",
                                                                        backgroundColor: "#dbeafe"
                                                                    }}
                                                        >
                                                            <VisibilityIcon fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>

                                                    {puedeEliminar && (
                                                        <Tooltip title="Anular">
                                                        <span>
                                                            <IconButton size="small"
                                                                        disabled={operando}
                                                                        aria-label={`Anular control ${control.id}`}
                                                                        onClick={() => { if (canDelete(MODULE)) setControlEliminar(control); }}
                                                                        sx={{
                                                                            color: "#ef4444",
                                                                            backgroundColor: "rgba(239,68,68,0.08)"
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

                                    {controles.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={7} align="center"
                                                       sx={{ py: 6, color: "#94a3b8" }}
                                            >
                                                No hay controles de maquinaria registrados.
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

            {/* MODAL NUEVO CONTROL */}

            <Dialog
                open={openModal && puedeCrear}
                onClose={handleCerrarModal}
                fullWidth
                fullScreen={isMobile}
                maxWidth="md"
                scroll="paper"
                disableEscapeKeyDown={guardando}
                aria-labelledby="maquinaria-control-title"
                slotProps={dialogPaper}
            >
                <Box component="form" onSubmit={handleSubmit} sx={{
                    display: "flex",
                    flexDirection: "column",
                    flex: 1,
                    minHeight: 0
                }}>
                    <DialogTitle id="maquinaria-control-title" sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        fontWeight: 700,
                        color: "#1e293b",
                        px: { xs: 2, sm: 3 },
                        py: 2.5
                    }}>
                        <PrecisionManufacturingIcon sx={{ color: LOGO_GREEN }} />
                        Registrar Control de Maquinaria
                    </DialogTitle>

                    <DialogContent dividers sx={{
                        px: { xs: 2, sm: 3 },
                        py: 2,
                        flex: 1,
                        overflowY: "auto"
                    }}>
                        {/* DATOS GENERALES */}

                        <Box sx={{ ...gridStyle, pt: 1 }}>
                            <TextField select name="maquinariaId"
                                       label="Maquinaria" required fullWidth
                                       disabled={guardando}
                                       value={controlActual.maquinariaId}
                                       onChange={handleChange}
                                       sx={inputStyle}
                            >
                                {maquinarias.map((item) => (
                                    <MenuItem key={item.id} value={item.id}
                                              sx={{ whiteSpace: "normal" }}
                                    >
                                        {item.nombre} - {item.codigo}
                                    </MenuItem>
                                ))}
                            </TextField>

                            <TextField name="fecha" label="Fecha"
                                       type="date" required fullWidth
                                       disabled={guardando}
                                       value={controlActual.fecha}
                                       onChange={handleChange}
                                       slotProps={{ inputLabel: { shrink: true } }}
                                       sx={inputStyle}
                            />

                            <TextField name="horasUso" label="Horas de Uso"
                                       required fullWidth disabled={guardando}
                                       value={controlActual.horasUso}
                                       onChange={handleChange}
                                       sx={inputStyle}
                            />

                            <TextField name="operador" label="Operador"
                                       required fullWidth disabled={guardando}
                                       value={controlActual.operador}
                                       onChange={handleChange}
                                       sx={inputStyle}
                            />
                        </Box>

                        <Divider sx={{ my: 3 }} />

                        {/* CABECERA DE DETALLES */}

                        <Box sx={{
                            display: "flex",
                            flexDirection: { xs: "column", sm: "row" },
                            justifyContent: "space-between",
                            alignItems: { xs: "stretch", sm: "center" },
                            gap: 1.5,
                            mb: 2
                        }}>
                            <Typography variant="h6"
                                        sx={{ fontWeight: 700, color: "#1e293b" }}
                            >
                                Insumos Utilizados (mínimo uno)
                            </Typography>

                            <Button variant="outlined"
                                    startIcon={<AddIcon />}
                                    onClick={agregarDetalle}
                                    disabled={guardando}
                                    sx={buttonStyle}
                            >
                                Agregar Insumo
                            </Button>
                        </Box>

                        {/* DETALLES DINÁMICOS */}

                        {controlActual.detalles.map((detalle, index) => {
                            const insumo = obtenerInsumo(detalle.insumoId);
                            const stock = obtenerStock(insumo);
                            const consumo = consumos[String(detalle.insumoId)] || 0;
                            const restante = stock !== null ? stock - consumo : null;
                            const insuficiente = restante !== null && restante < 0;

                            return (
                                <Paper key={detalle.key} elevation={0} sx={{
                                    p: { xs: 1.5, sm: 2 },
                                    mb: 2,
                                    borderRadius: 3,
                                    backgroundColor: "#f8fafc",
                                    border: insuficiente
                                        ? "1px solid #ef4444"
                                        : "1px solid #e2e8f0"
                                }}>
                                    <Box sx={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        mb: 2
                                    }}>
                                        <Typography variant="body2"
                                                    sx={{ fontWeight: 700, color: "#475569" }}
                                        >
                                            Insumo #{index + 1}
                                        </Typography>

                                        <Tooltip title={controlActual.detalles.length <= 1 ? "Se requiere al menos un insumo" : "Eliminar detalle"}>
                                            <span>
                                                <IconButton color="error" size="small"
                                                            disabled={guardando || controlActual.detalles.length <= 1}
                                                            aria-label={`Eliminar insumo ${index + 1}`}
                                                            onClick={() => eliminarDetalle(detalle.key)}
                                                >
                                                    <DeleteIcon fontSize="small" />
                                                </IconButton>
                                            </span>
                                        </Tooltip>
                                    </Box>

                                    <Box sx={{
                                        ...gridStyle,
                                        gridTemplateColumns: {
                                            xs: "minmax(0,1fr)",
                                            sm: "minmax(0,2fr) minmax(0,1fr)"
                                        }
                                    }}>
                                        <TextField select label="Insumo"
                                                   required fullWidth disabled={guardando}
                                                   value={detalle.insumoId}
                                                   onChange={(e) => actualizarDetalle(
                                                       detalle.key, "insumoId", e.target.value
                                                   )}
                                                   sx={inputStyle}
                                        >
                                            {insumos.map((item) => (
                                                <MenuItem key={item.id} value={item.id}
                                                          sx={{ whiteSpace: "normal" }}
                                                >
                                                    {item.nombre} — Stock: {formatearCantidad(item.stockActual)}
                                                </MenuItem>
                                            ))}
                                        </TextField>

                                        <TextField label="Cantidad" type="number"
                                                   required fullWidth disabled={guardando}
                                                   value={detalle.cantidad}
                                                   error={insuficiente}
                                                   helperText={insuficiente
                                                       ? "Stock insuficiente"
                                                       : insumo?.unidadMedida || ""}
                                                   onChange={(e) => actualizarDetalle(
                                                       detalle.key, "cantidad", e.target.value
                                                   )}
                                                   slotProps={{ htmlInput: { min: 1, step: 1 } }}
                                                   sx={inputStyle}
                                        />
                                    </Box>

                                    {insumo && (
                                        <Box sx={{
                                            display: "flex",
                                            flexWrap: "wrap",
                                            gap: 1,
                                            mt: 2
                                        }}>
                                            <Chip size="small" variant="outlined"
                                                  label={`Disponible: ${formatearCantidad(stock)}`}
                                            />
                                            <Chip size="small" variant="outlined"
                                                  label={`Consumo acumulado: ${formatearCantidad(consumo)}`}
                                            />

                                            {restante !== null && (
                                                <Chip size="small" variant="outlined"
                                                      color={insuficiente ? "error" : "success"}
                                                      label={`Restante estimado: ${formatearCantidad(restante)}`}
                                                />
                                            )}
                                        </Box>
                                    )}
                                </Paper>
                            );
                        })}

                        {controlActual.detalles.length === 0 && (
                            <Alert severity="warning" sx={{ borderRadius: 2 }}>
                                Debes registrar al menos un insumo utilizado.
                            </Alert>
                        )}

                        {/* RESUMEN */}

                        <Paper elevation={0} sx={{
                            p: 2,
                            mt: 2,
                            borderRadius: 3,
                            backgroundColor: "rgba(30,86,49,0.05)",
                            border: "1px solid rgba(30,86,49,0.15)"
                        }}>
                            <Typography variant="caption" color="text.secondary">
                                Resumen del control
                            </Typography>
                            <Typography variant="h6"
                                        sx={{ fontWeight: 800, color: LOGO_GREEN }}
                            >
                                {controlActual.detalles.length} detalles
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                {Object.keys(consumos).length} insumos diferentes
                                con cantidad ingresada
                            </Typography>
                        </Paper>

                        {hayStockInsuficiente && (
                            <Alert severity="warning" sx={{ mt: 2, borderRadius: 2 }}>
                                El consumo solicitado supera las existencias disponibles.
                            </Alert>
                        )}
                    </DialogContent>

                    <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 2.5, gap: 1 }}>
                        <Button onClick={handleCerrarModal} disabled={guardando}
                                sx={{
                                    flex: { xs: 1, sm: "initial" },
                                    color: "#64748b",
                                    textTransform: "none",
                                    fontWeight: 600
                                }}
                        >
                            Cancelar
                        </Button>

                        <Button type="submit" variant="outlined"
                                disabled={guardando || hayStockInsuficiente || controlActual.detalles.length === 0}
                                sx={{
                                    ...buttonStyle,
                                    flex: { xs: 1, sm: "initial" },
                                    minWidth: 120
                                }}
                        >
                            {guardando
                                ? <CircularProgress size={22}
                                                    aria-label="Guardando control"
                                                    sx={{ color: LOGO_GREEN }}
                                />
                                : "Guardar Control"}
                        </Button>
                    </DialogActions>
                </Box>
            </Dialog>

            {/* MODAL VER DETALLES */}

            <Dialog
                open={Boolean(controlSeleccionado) && puedeConsultar}
                onClose={() => setControlSeleccionado(null)}
                fullWidth
                fullScreen={isMobile}
                maxWidth="md"
                scroll="paper"
                aria-labelledby="detalle-maquinaria-title"
                slotProps={dialogPaper}
            >
                <DialogTitle id="detalle-maquinaria-title" sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                    fontWeight: 700
                }}>
                    <PrecisionManufacturingIcon sx={{ color: LOGO_GREEN }} />
                    Detalle del Control de Maquinaria
                </DialogTitle>

                <DialogContent dividers>
                    {controlSeleccionado && (
                        <>
                            <Paper elevation={0} sx={{
                                p: 2,
                                mb: 3,
                                borderRadius: 3,
                                backgroundColor: "#f8fafc",
                                border: "1px solid #e2e8f0"
                            }}>
                                <Typography variant="caption" color="text.secondary">
                                    Control #{controlSeleccionado.id}
                                </Typography>

                                <Typography variant="h6" sx={{
                                    color: LOGO_GREEN,
                                    fontWeight: 800,
                                    mb: 2
                                }}>
                                    {controlSeleccionado.maquinaria}
                                </Typography>

                                <Box sx={gridStyle}>
                                    {[
                                        ["Fecha", controlSeleccionado.fecha],
                                        ["Horas de uso", controlSeleccionado.horasUso],
                                        ["Operador", controlSeleccionado.operador]
                                    ].map(([label, valor]) => (
                                        <Box key={label} sx={{ overflowWrap: "anywhere" }}>
                                            <Typography variant="caption" color="text.secondary">
                                                {label}
                                            </Typography>
                                            <Typography variant="body1" sx={{ fontWeight: 600 }}>
                                                {valor ?? "N/D"}
                                            </Typography>
                                        </Box>
                                    ))}
                                </Box>
                            </Paper>

                            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                                Insumos utilizados
                            </Typography>

                            <TableContainer component={Paper} elevation={0}
                                            sx={{
                                                border: "1px solid #e2e8f0",
                                                borderRadius: 3,
                                                overflowX: "auto"
                                            }}
                            >
                                <Table size={isMobile ? "small" : "medium"}
                                       aria-label="Insumos utilizados"
                                       sx={{ minWidth: 260 }}
                                >
                                    <TableHead sx={{ backgroundColor: "#f8fafc" }}>
                                        <TableRow>
                                            <TableCell sx={{ fontWeight: 700 }}>Insumo</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                                                Cantidad
                                            </TableCell>
                                        </TableRow>
                                    </TableHead>

                                    <TableBody>
                                        {controlSeleccionado.detalles?.map((detalle, index) => (
                                            <TableRow key={detalle.id ?? index}>
                                                <TableCell>{detalle.nombreInsumo}</TableCell>
                                                <TableCell align="right" sx={{
                                                    color: LOGO_GREEN,
                                                    fontWeight: 700
                                                }}>
                                                    {formatearCantidad(detalle.cantidad)}
                                                </TableCell>
                                            </TableRow>
                                        ))}

                                        {!controlSeleccionado.detalles?.length && (
                                            <TableRow>
                                                <TableCell colSpan={2} align="center" sx={{ py: 4 }}>
                                                    No hay insumos registrados.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </>
                    )}
                </DialogContent>

                <DialogActions sx={{ px: 3, py: 2 }}>
                    <Button variant="outlined"
                            onClick={() => setControlSeleccionado(null)}
                            sx={{ ...buttonStyle, width: { xs: "100%", sm: "auto" } }}
                    >
                        Cerrar
                    </Button>
                </DialogActions>
            </Dialog>

            {/* CONFIRMACIÓN DE ELIMINACIÓN */}

            <Dialog
                open={Boolean(controlEliminar) && puedeEliminar}
                onClose={handleCerrarEliminar}
                fullWidth
                maxWidth="xs"
                disableEscapeKeyDown={eliminando}
                aria-labelledby="eliminar-maquinaria-control-title"
                slotProps={{ paper: { sx: { borderRadius: 4 } } }}
            >
                <DialogTitle id="eliminar-maquinaria-control-title" sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                    fontWeight: 700
                }}>
                    <DeleteIcon color="error" />
                    Anular Control
                </DialogTitle>

                <DialogContent>
                    <DialogContentText>
                        ¿Deseas anular el control de maquinaria #{controlEliminar?.id}?
                    </DialogContentText>

                    {controlEliminar && (
                        <Paper elevation={0} sx={{
                            p: 2,
                            mt: 2,
                            borderRadius: 3,
                            backgroundColor: "#f8fafc",
                            border: "1px solid #e2e8f0"
                        }}>
                            <Typography sx={{ fontWeight: 700, color: "#1e293b" }}>
                                {controlEliminar.maquinaria}
                            </Typography>

                            <Typography variant="body2" color="text.secondary">
                                Fecha: {controlEliminar.fecha}
                            </Typography>

                            <Typography variant="body2" color="text.secondary">
                                Operador: {controlEliminar.operador}
                            </Typography>

                            <Typography variant="body2" color="text.secondary">
                                Horas de uso: {controlEliminar.horasUso}
                            </Typography>
                        </Paper>
                    )}

                    <Alert severity="warning" sx={{ mt: 2, borderRadius: 2 }}>
                        Al anular este control, las cantidades de insumos registradas se restituirán al inventario. Anula únicamente registros incorrectos; esto no representa una devolución física.
                    </Alert>
                </DialogContent>

                <DialogActions sx={{ px: 3, pb: 3 }}>
                    <Button onClick={handleCerrarEliminar} disabled={eliminando}
                            sx={{
                                color: "#64748b",
                                textTransform: "none",
                                fontWeight: 600
                            }}
                    >
                        Cancelar
                    </Button>

                    <Button variant="contained" color="error"
                            onClick={handleEliminar} disabled={eliminando}
                            sx={{
                                minWidth: 100,
                                borderRadius: "10px",
                                textTransform: "none",
                                fontWeight: 600,
                                boxShadow: "none"
                            }}
                    >
                        {eliminando
                            ? <CircularProgress size={22} color="inherit"
                                                aria-label="Eliminando control"
                            />
                            : "Anular"}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
