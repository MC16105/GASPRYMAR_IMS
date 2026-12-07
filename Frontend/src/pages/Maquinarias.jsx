import { useEffect, useState } from "react";
import usePagination from "../hooks/usePagination";
import TablePagination from "../components/TablePagination";
import {
    Box, Typography, Paper, Button, Table,
    TableBody, TableCell, TableContainer, TableHead,
    TableRow, IconButton, CircularProgress, Alert,
    Dialog, DialogTitle, DialogContent, DialogContentText,
    DialogActions, TextField, Tooltip, Chip, useMediaQuery
} from "@mui/material";

import { useTheme } from "@mui/material/styles";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import PrecisionManufacturingIcon from "@mui/icons-material/PrecisionManufacturing";
import RefreshIcon from "@mui/icons-material/Refresh";

import {
    listarMaquinaria,
    crearMaquinaria,
    actualizarMaquinaria,
    eliminarMaquinaria
} from "../services/maquinariaService";

import { useNotification } from "../contexts/NotificationContext";
import { LOGO_GREEN } from "../layouts/layoutConfig";
import { canCreate, canUpdate, canDelete } from "../utils/permissions";

const MODULE = "maquinarias";

// ESTADO INICIAL

const initialState = {
    nombre: "",
    codigo: "",
    tipo: "",
    marca: "",
    modelo: "",
    anio: "",
    estado: "",
    observaciones: ""
};

// CONFIGURACIÓN DE CAMPOS

const campos = [
    { name: "nombre", label: "Nombre", required: true },
    { name: "codigo", label: "Código", required: true },
    { name: "tipo", label: "Tipo", required: false },
    { name: "marca", label: "Marca", required: true },
    { name: "modelo", label: "Modelo", required: true },
    { name: "anio", label: "Año", required: false },
    { name: "estado", label: "Estado", required: false, fullRow: true },
    {
        name: "observaciones",
        label: "Observaciones",
        required: false,
        fullRow: true,
        multiline: true
    }
];

const columnas = [
    "ID", "Nombre", "Código", "Tipo", "Marca",
    "Modelo", "Año", "Estado", "Observaciones", "Acciones"
];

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

const paperStyle = {
    borderRadius: 4,
    border: "1px solid #e2e8f0",
    boxShadow: "0px 4px 20px rgba(0,0,0,0.03)"
};

const inputStyle = {
    "& .MuiOutlinedInput-root": {
        borderRadius: "10px"
    }
};

const tableStyle = {
    minWidth: 1100,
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

// FUNCIONES AUXILIARES

const obtenerEstadoMaquinaria = (estado) => {
    const texto = String(estado ?? "").trim();

    if (!texto) {
        return { label: "Sin especificar", color: "default" };
    }

    const normalizado = texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/_/g, " ")
        .toLowerCase();

    const operativos = [
        "operativo", "operativa", "disponible",
        "activo", "activa", "bueno", "buen estado",
        "en funcionamiento"
    ];

    const mantenimiento = [
        "mantenimiento", "en mantenimiento",
        "reparacion", "en reparacion", "regular"
    ];

    const inoperativos = [
        "fuera de servicio", "inoperativo", "inoperativa",
        "inactivo", "inactiva", "averiado", "averiada",
        "malo", "mal estado", "no disponible"
    ];

    if (operativos.includes(normalizado)) {
        return { label: texto, color: "success" };
    }

    if (mantenimiento.includes(normalizado)) {
        return { label: texto, color: "warning" };
    }

    if (inoperativos.includes(normalizado)) {
        return { label: texto, color: "error" };
    }

    return { label: texto, color: "default" };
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

const mostrarValor = (valor) =>
    valor == null || String(valor).trim() === "" ? "N/D" : valor;

// COMPONENTE PRINCIPAL

export default function Maquinarias() {
    const notify = useNotification();
    const puedeCrear = canCreate(MODULE);
    const puedeEditar = canUpdate(MODULE);
    const puedeEliminar = canDelete(MODULE);
    const mostrarAcciones = puedeEditar || puedeEliminar;
    const columnasVisibles = columnas.filter(c => c !== "Acciones" || mostrarAcciones);
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

    const [maquinarias, setMaquinarias] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const [openModal, setOpenModal] = useState(false);
    const [maquinariaActual, setMaquinariaActual] = useState(initialState);
    const [isEditing, setIsEditing] = useState(false);
    const [guardando, setGuardando] = useState(false);

    const [maquinariaEliminar, setMaquinariaEliminar] = useState(null);
    const [eliminando, setEliminando] = useState(false);

    const operando = guardando || eliminando;

    const pagination = usePagination(maquinarias, 10);

    // CARGAR MAQUINARIAS

    useEffect(() => {
        cargarMaquinarias();
    }, []);

    const cargarMaquinarias = async () => {
        try {
            setCargando(true);
            setError("");

            const respuesta = await listarMaquinaria();
            setMaquinarias(respuesta.data);

            return true;
        } catch (err) {
            console.error("Error cargando maquinaria:", err);
            setError("No se pudieron cargar las maquinarias.");
            return false;
        } finally {
            setCargando(false);
        }
    };

    // FORMULARIO

    const handleAbrirCrear = () => {
        if (!canCreate(MODULE)) return;
        setMaquinariaActual({ ...initialState });
        setIsEditing(false);
        setOpenModal(true);
    };

    const handleAbrirEditar = (maquinaria) => {
        if (!canUpdate(MODULE)) return;
        setMaquinariaActual({ ...initialState, ...maquinaria });
        setIsEditing(true);
        setOpenModal(true);
    };

    const handleCerrarModal = () => {
        if (guardando) return;

        setOpenModal(false);
        setMaquinariaActual(initialState);
        setIsEditing(false);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setMaquinariaActual((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // GUARDAR / ACTUALIZAR

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!(isEditing ? canUpdate(MODULE) : canCreate(MODULE))) return;

        if (operando) return;

        const payload = { ...maquinariaActual };

        for (const campo of campos) {
            if (campo.required) {
                const valor = String(payload[campo.name] ?? "").trim();

                if (!valor) {
                    notify(`El campo ${campo.label} es obligatorio.`, "warning");
                    return;
                }

                payload[campo.name] = valor;
            }
        }

        try {
            setGuardando(true);

            if (isEditing) {
                await actualizarMaquinaria(maquinariaActual.id, payload);
            } else {
                await crearMaquinaria(payload);
            }

            const mensaje = isEditing
                ? "Maquinaria actualizada correctamente."
                : "Maquinaria registrada correctamente.";

            setOpenModal(false);
            setMaquinariaActual(initialState);
            setIsEditing(false);

            const actualizado = await cargarMaquinarias();

            notify(
                actualizado
                    ? mensaje
                    : "Maquinaria guardada, pero no se pudo actualizar el listado.",
                actualizado ? "success" : "warning"
            );
        } catch (err) {
            console.error("Error guardando maquinaria:", err);

            notify(
                obtenerMensajeError(err, "No se pudo guardar la maquinaria."),
                "error"
            );
        } finally {
            setGuardando(false);
        }
    };

    // ELIMINAR

    const handleAbrirEliminar = (maquinaria) => {
        if (!canDelete(MODULE)) return;
        setMaquinariaEliminar(maquinaria);
    };

    const handleCerrarEliminar = () => {
        if (!eliminando) setMaquinariaEliminar(null);
    };

    const handleEliminar = async () => {
        if (!canDelete(MODULE)) return;
        if (!maquinariaEliminar || operando) return;

        try {
            setEliminando(true);

            await eliminarMaquinaria(maquinariaEliminar.id);
            setMaquinariaEliminar(null);

            const actualizado = await cargarMaquinarias();

            notify(
                actualizado
                    ? "Maquinaria eliminada correctamente."
                    : "Maquinaria eliminada, pero no se pudo actualizar el listado.",
                actualizado ? "success" : "warning"
            );
        } catch (err) {
            console.error("Error eliminando maquinaria:", err);

            notify(
                obtenerMensajeError(err, "No se pudo eliminar la maquinaria."),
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
                background: "linear-gradient(135deg, #0f172a 0%, #14532d 65%, #1e5631 100%)",
                border: "1px solid #14532d",
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                justifyContent: "space-between",
                alignItems: { xs: "stretch", sm: "center" },
                gap: 2,
                mb: 3,
                p: { xs: 2, md: 3 }
            }}>
                <Box sx={{ minWidth: 0 }}>
                    <Typography component="h1" variant="h5" sx={{
                        fontWeight: 800,
                        color: "#ffffff",
                        letterSpacing: "-0.5px",
                        fontSize: { xs: "1.25rem", sm: "1.5rem" }
                    }}>
                        Directorio de Maquinaria
                    </Typography>

                    <Typography variant="body2" sx={{ color: "#dcfce7", mt: 0.5 }}>
                        Gestión y control de maquinaria de GASPRYMAR
                    </Typography>
                </Box>

                {puedeCrear && (
                    <Button variant="outlined"
                            startIcon={<AddIcon />}
                            onClick={handleAbrirCrear}
                            disabled={cargando || operando || Boolean(error)}
                            sx={{
                                ...buttonStyle,
                                backgroundColor: "#ffffff",
                                borderColor: "#ffffff",
                                "&:hover": { backgroundColor: "#dcfce7", borderColor: "#dcfce7" },
                                width: { xs: "100%", sm: "auto" },
                                flexShrink: 0
                            }}
                    >
                        Nueva Máquina
                    </Button>
                )}
            </Paper>

            {/* ERROR DE CARGA */}

            {error && (
                <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}
                       action={
                           <Button color="inherit" size="small"
                                   startIcon={<RefreshIcon />}
                                   onClick={cargarMaquinarias}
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
                        <CircularProgress
                            sx={{ color: LOGO_GREEN }}
                            aria-label="Cargando maquinaria"
                        />
                    </Box>
                ) : !error ? (
                    <>
                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1, px: 2, py: 1.5, borderBottom: "1px solid #dcfce7" }}>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: LOGO_GREEN }}>
                                <PrecisionManufacturingIcon />
                                <Typography fontWeight={700}>Maquinarias registradas</Typography>
                            </Box>
                            <Chip label={`${maquinarias.length} registros`} size="small" sx={{ bgcolor: "#dcfce7", color: "#14532d", fontWeight: 600 }} />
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
                                   aria-label="Directorio de maquinaria"
                            >
                                <TableHead>
                                    <TableRow>
                                        {columnasVisibles.map((columna) => (
                                            <TableCell key={columna}
                                                       align={columna === "Acciones" ? "center" : "left"}
                                            >
                                                {columna}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                </TableHead>

                                <TableBody>
                                    {pagination.registrosPaginados.map((maquinaria, index) => {
                                        const estado = obtenerEstadoMaquinaria(maquinaria.estado);

                                        return (
                                            <TableRow key={maquinaria.id} sx={{
                                                backgroundColor: index % 2 === 0
                                                    ? "#ffffff" : "#f0fdf4",
                                                "&:hover": { backgroundColor: "#dcfce7" }
                                            }}>
                                                <TableCell>#{maquinaria.id}</TableCell>

                                                <TableCell sx={{ fontWeight: 600 }}>
                                                    {maquinaria.nombre}
                                                </TableCell>

                                                <TableCell>
                                                    <Box component="span" sx={{
                                                        fontFamily: "monospace",
                                                        fontWeight: 600,
                                                        backgroundColor: "#f1f5f9",
                                                        border: "1px solid #e2e8f0",
                                                        borderRadius: 1.5,
                                                        px: 1,
                                                        py: 0.5,
                                                        whiteSpace: "nowrap"
                                                    }}>
                                                        {maquinaria.codigo}
                                                    </Box>
                                                </TableCell>

                                                <TableCell>{mostrarValor(maquinaria.tipo)}</TableCell>
                                                <TableCell>{mostrarValor(maquinaria.marca)}</TableCell>
                                                <TableCell>{mostrarValor(maquinaria.modelo)}</TableCell>
                                                <TableCell>{mostrarValor(maquinaria.anio)}</TableCell>

                                                <TableCell>
                                                    <Chip size="small"
                                                          label={estado.label}
                                                          color={estado.color}
                                                          variant="outlined"
                                                          sx={{ fontWeight: 600 }}
                                                    />
                                                </TableCell>

                                                <TableCell sx={{ maxWidth: 220 }}>
                                                    <Tooltip title={maquinaria.observaciones || ""}>
                                                        <Typography variant="body2" noWrap>
                                                            {mostrarValor(maquinaria.observaciones)}
                                                        </Typography>
                                                    </Tooltip>
                                                </TableCell>

                                                {mostrarAcciones && (
                                                    <TableCell align="center">
                                                        <Box sx={{
                                                            display: "flex",
                                                            justifyContent: "center",
                                                            gap: 1
                                                        }}>
                                                            {puedeEditar && (
                                                                <Tooltip title="Editar">
                                                                    <span>
                                                                        <IconButton size="small"
                                                                                    disabled={operando}
                                                                                    aria-label={`Editar ${maquinaria.nombre}`}
                                                                                    onClick={() => handleAbrirEditar(maquinaria)}
                                                                                    sx={{
                                                                                        color: "#3b82f6",
                                                                                        backgroundColor: "rgba(59,130,246,0.08)"
                                                                                    }}
                                                                        >
                                                                            <EditIcon fontSize="small" />
                                                                        </IconButton>
                                                                    </span>
                                                                </Tooltip>
                                                            )}

                                                            {puedeEliminar && (
                                                                <Tooltip title="Eliminar">
                                                                    <span>
                                                                        <IconButton size="small"
                                                                                    disabled={operando}
                                                                                    aria-label={`Eliminar ${maquinaria.nombre}`}
                                                                                    onClick={() => handleAbrirEliminar(maquinaria)}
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
                                                )}
                                            </TableRow>
                                        );
                                    })}

                                    {maquinarias.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={columnasVisibles.length} align="center"
                                                       sx={{ py: 6, color: "#94a3b8" }}
                                            >
                                                No hay maquinarias registradas.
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

            {/* MODAL CREAR / EDITAR */}

            <Dialog
                open={openModal && (isEditing ? puedeEditar : puedeCrear)}
                onClose={handleCerrarModal}
                fullWidth
                fullScreen={isMobile}
                maxWidth="md"
                scroll="paper"
                disableEscapeKeyDown={guardando}
                aria-labelledby="maquinaria-dialog-title"
                slotProps={{
                    paper: {
                        sx: { borderRadius: { xs: 0, sm: 4 } }
                    }
                }}
            >
                <Box component="form" onSubmit={handleSubmit} sx={{
                    display: "flex",
                    flexDirection: "column",
                    flex: 1,
                    minHeight: 0
                }}>
                    <DialogTitle id="maquinaria-dialog-title" sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        fontWeight: 700,
                        color: "#1e293b",
                        px: { xs: 2, sm: 3 },
                        py: 2.5
                    }}>
                        <PrecisionManufacturingIcon sx={{ color: LOGO_GREEN }} />

                        {isEditing
                            ? "Editar Maquinaria"
                            : "Registrar Nueva Maquinaria"}
                    </DialogTitle>

                    <DialogContent dividers sx={{
                        px: { xs: 2, sm: 3 },
                        py: 2,
                        flex: 1,
                        overflowY: "auto"
                    }}>
                        <Box sx={{
                            display: "grid",
                            gridTemplateColumns: {
                                xs: "minmax(0,1fr)",
                                sm: "repeat(2,minmax(0,1fr))"
                            },
                            gap: 2.5,
                            pt: 1
                        }}>
                            {campos.map((campo) => (
                                <TextField
                                    key={campo.name}
                                    name={campo.name}
                                    label={campo.label}
                                    required={campo.required}
                                    fullWidth
                                    disabled={guardando}
                                    value={maquinariaActual[campo.name] ?? ""}
                                    onChange={handleChange}
                                    multiline={Boolean(campo.multiline)}
                                    minRows={campo.multiline ? 3 : undefined}
                                    maxRows={campo.multiline ? 6 : undefined}
                                    slotProps={campo.name === "anio"
                                        ? { htmlInput: { inputMode: "numeric" } }
                                        : undefined
                                    }
                                    sx={{
                                        ...inputStyle,
                                        gridColumn: campo.fullRow ? "1 / -1" : "auto"
                                    }}
                                />
                            ))}
                        </Box>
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
                                disabled={guardando}
                                sx={{
                                    ...buttonStyle,
                                    flex: { xs: 1, sm: "initial" },
                                    minWidth: 120
                                }}
                        >
                            {guardando
                                ? <CircularProgress size={22}
                                                    aria-label="Guardando maquinaria"
                                                    sx={{ color: LOGO_GREEN }}
                                />
                                : isEditing ? "Actualizar" : "Guardar"}
                        </Button>
                    </DialogActions>
                </Box>
            </Dialog>

            {/* CONFIRMACIÓN DE ELIMINACIÓN */}

            <Dialog
                open={Boolean(maquinariaEliminar) && puedeEliminar}
                onClose={handleCerrarEliminar}
                fullWidth
                maxWidth="xs"
                disableEscapeKeyDown={eliminando}
                aria-labelledby="eliminar-maquinaria-title"
                slotProps={{ paper: { sx: { borderRadius: 4 } } }}
            >
                <DialogTitle id="eliminar-maquinaria-title" sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                    fontWeight: 700
                }}>
                    <DeleteIcon color="error" />
                    Eliminar Maquinaria
                </DialogTitle>

                <DialogContent>
                    <DialogContentText>
                        ¿Deseas eliminar esta maquinaria?
                    </DialogContentText>

                    {maquinariaEliminar && (
                        <Paper elevation={0} sx={{
                            p: 2,
                            mt: 2,
                            borderRadius: 3,
                            backgroundColor: "#f8fafc",
                            border: "1px solid #e2e8f0"
                        }}>
                            <Typography sx={{ fontWeight: 700, color: "#1e293b" }}>
                                {maquinariaEliminar.nombre}
                            </Typography>

                            <Typography variant="body2" color="text.secondary">
                                Código: {maquinariaEliminar.codigo}
                            </Typography>

                            <Typography variant="body2" color="text.secondary">
                                {maquinariaEliminar.marca} {maquinariaEliminar.modelo}
                            </Typography>

                            <Typography variant="body2" color="text.secondary">
                                Año: {mostrarValor(maquinariaEliminar.anio)}
                            </Typography>

                            <Chip size="small" variant="outlined"
                                  label={obtenerEstadoMaquinaria(maquinariaEliminar.estado).label}
                                  color={obtenerEstadoMaquinaria(maquinariaEliminar.estado).color}
                                  sx={{ mt: 1.5 }}
                            />
                        </Paper>
                    )}

                    <Alert severity="warning" sx={{ mt: 2, borderRadius: 2 }}>
                        Esta maquinaria puede estar relacionada con registros
                        históricos de uso. Verifica la información antes de eliminarla.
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
                        {eliminando
                            ? <CircularProgress size={22} color="inherit"
                                                aria-label="Eliminando maquinaria"
                            />
                            : "Eliminar"}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
