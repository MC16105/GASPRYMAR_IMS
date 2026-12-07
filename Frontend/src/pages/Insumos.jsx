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
    useMediaQuery,
    useTheme
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import Inventory2Icon from "@mui/icons-material/Inventory2";

import {
    listarInsumo,
    crearInsumo,
    actualizarInsumo,
    eliminarInsumo
} from "../services/insumoService";

import { useNotification } from "../contexts/NotificationContext";
import { LOGO_GREEN as logoGreen } from "../layouts/layoutConfig";
import { canCreate, canUpdate, canDelete } from "../utils/permissions";
import RefreshIcon from "@mui/icons-material/Refresh";

const MODULE = "insumos";

const initialState = {
    nombre: "",
    unidadMedida: "",
    stockActual: "",
    stockMinimo: "",
    precioReferencia: ""
};

const campos = [
    {
        name: "nombre",
        label: "Nombre",
        type: "text"
    },
    {
        name: "unidadMedida",
        label: "Unidad de Medida",
        type: "text"
    },
    {
        name: "stockActual",
        label: "Stock Actual",
        type: "number"
    },
    {
        name: "stockMinimo",
        label: "Stock Mínimo",
        type: "number"
    },
    {
        name: "precioReferencia",
        label: "Precio de Referencia ($)",
        type: "number"
    }
];

const buttonStyle = {
    fontWeight: 600,
    color: logoGreen,
    borderColor: logoGreen,
    backgroundColor: "#ffffff",
    borderRadius: "10px",
    px: 3,
    py: 1,
    textTransform: "none",
    boxShadow: "none",
    "&:hover": {
        backgroundColor: "rgba(30, 86, 49, 0.08)",
        borderColor: logoGreen
    }
};

const formatoMoneda = new Intl.NumberFormat("es-SV", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 4
});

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

// Determinar el estado del inventario
const obtenerEstadoStock = (stockActual, stockMinimo) => {
    if (
        stockActual == null ||
        stockMinimo == null ||
        stockActual === "" ||
        stockMinimo === ""
    ) {
        return {
            label: "Sin datos",
            color: "default"
        };
    }

    const actual = Number(stockActual);
    const minimo = Number(stockMinimo);

    if (!Number.isFinite(actual) || !Number.isFinite(minimo)) {
        return {
            label: "Sin datos",
            color: "default"
        };
    }

    if (actual <= 0) {
        return {
            label: "Agotado",
            color: "error"
        };
    }

    if (actual <= minimo) {
        return {
            label: "Stock bajo",
            color: "warning"
        };
    }

    return {
        label: "Disponible",
        color: "success"
    };
};

export default function Insumos() {

    const mostrarNotificacion = useNotification();
    const puedeCrear = canCreate(MODULE);
    const puedeEditar = canUpdate(MODULE);
    const puedeEliminar = canDelete(MODULE);
    const mostrarAcciones = puedeEditar || puedeEliminar;
    const [error, setError] = useState("");
    const theme = useTheme();
    const isMobile = useMediaQuery(
        theme.breakpoints.down("sm")
    );

    const [insumos, setInsumos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [eliminando, setEliminando] = useState(false);

    const [openModal, setOpenModal] = useState(false);
    const [insumoActual, setInsumoActual] = useState(initialState);
    const [isEditing, setIsEditing] = useState(false);

    const [openEliminar, setOpenEliminar] = useState(false);
    const [insumoEliminar, setInsumoEliminar] = useState(null);

    const operando = guardando || eliminando;

    useEffect(() => {
        cargarInsumos();
    }, []);

    // LISTAR INSUMOS
    const cargarInsumos = async () => {
        try {
            setCargando(true);
            setError("");

            const respuesta = await listarInsumo();

            if (!Array.isArray(respuesta.data)) throw new Error("Respuesta inválida");
            setInsumos(respuesta.data);

            return true;

        } catch (err) {
            console.error(err);
            setError(obtenerMensajeError(err, "No se pudieron cargar los insumos."));

            mostrarNotificacion(
                obtenerMensajeError(
                    err,
                    "No se pudieron cargar los insumos."
                ),
                "error"
            );

            return false;

        } finally {
            setCargando(false);
        }
    };

    const pagination = usePagination(insumos, 10);

    // ABRIR FORMULARIO DE CREACIÓN
    const handleAbrirCrear = () => {
        if (operando || !canCreate(MODULE)) return;
        setInsumoActual({ ...initialState });
        setIsEditing(false);
        setOpenModal(true);
    };

    // ABRIR FORMULARIO DE EDICIÓN
    const handleAbrirEditar = (insumo) => {
        if (operando || !canUpdate(MODULE)) return;
        setInsumoActual({ ...insumo });
        setIsEditing(true);
        setOpenModal(true);
    };

    // CERRAR FORMULARIO
    const handleCerrarModal = () => {
        if (guardando) return;

        setOpenModal(false);
        setInsumoActual({ ...initialState });
    };

    // ACTUALIZAR CAMPOS
    const handleChange = (e) => {
        const { name, value } = e.target;

        setInsumoActual((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // CREAR O ACTUALIZAR INSUMO
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (operando || !(isEditing ? canUpdate(MODULE) : canCreate(MODULE))) return;

        const nombre = insumoActual.nombre.trim();
        const unidadMedida = insumoActual.unidadMedida.trim();

        if (!nombre || !unidadMedida) {
            mostrarNotificacion(
                "Completa el nombre y la unidad de medida.",
                "warning"
            );
            return;
        }

        const camposNumericos = [
            "stockActual",
            "stockMinimo",
            "precioReferencia"
        ];

        const valoresInvalidos = camposNumericos.some((campo) => {
            const valor = insumoActual[campo];

            return (
                valor == null ||
                String(valor).trim() === "" ||
                !Number.isFinite(Number(valor)) ||
                Number(valor) < 0
            );
        });

        if (valoresInvalidos) {
            mostrarNotificacion(
                "El stock y el precio deben ser números válidos mayores o iguales a cero.",
                "warning"
            );
            return;
        }

        const datos = {
            ...insumoActual,
            nombre,
            unidadMedida,
            stockActual: Number(insumoActual.stockActual),
            stockMinimo: Number(insumoActual.stockMinimo),
            precioReferencia: Number(insumoActual.precioReferencia)
        };

        try {
            setGuardando(true);

            if (isEditing) {
                await actualizarInsumo(
                    insumoActual.id,
                    datos
                );
            } else {
                await crearInsumo(datos);
            }

            setOpenModal(false);
            setInsumoActual({ ...initialState });

            const actualizado = await cargarInsumos();

            if (actualizado) {
                mostrarNotificacion(
                    isEditing
                        ? "Insumo actualizado correctamente."
                        : "Insumo registrado correctamente."
                );
            } else {
                mostrarNotificacion(
                    "Insumo guardado, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {
            console.error(err);

            mostrarNotificacion(
                obtenerMensajeError(
                    err,
                    "No se pudo guardar el insumo."
                ),
                "error"
            );

        } finally {
            setGuardando(false);
        }
    };

    // ABRIR CONFIRMACIÓN DE ELIMINACIÓN
    const handleAbrirEliminar = (insumo) => {
        if (operando || !canDelete(MODULE)) return;
        setInsumoEliminar(insumo);
        setOpenEliminar(true);
    };

    // CERRAR CONFIRMACIÓN
    const handleCerrarEliminar = () => {
        if (eliminando) return;

        setOpenEliminar(false);
        setInsumoEliminar(null);
    };

    // ELIMINAR INSUMO
    const handleEliminar = async () => {
        if (!insumoEliminar || operando || !canDelete(MODULE)) return;

        try {
            setEliminando(true);

            await eliminarInsumo(insumoEliminar.id);

            setOpenEliminar(false);
            setInsumoEliminar(null);

            const actualizado = await cargarInsumos();

            if (actualizado) {
                mostrarNotificacion(
                    "Insumo eliminado correctamente."
                );
            } else {
                mostrarNotificacion(
                    "Insumo eliminado, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {
            console.error(err);

            mostrarNotificacion(
                obtenerMensajeError(
                    err,
                    "No se pudo eliminar el insumo."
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
                    mb: { xs: 2, md: 4 },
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
                        variant="h5"
                        sx={{
                            fontWeight: 800,
                            color: "#ffffff",
                            letterSpacing: "-0.5px",
                            fontSize: {
                                xs: "1.25rem",
                                md: "1.5rem"
                            }
                        }}
                    >
                        Directorio de Insumos
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{
                            color: "#dcfce7",
                            mt: 0.5
                        }}
                    >
                        Gestión y control de existencias de GASPRYMAR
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
                        Nuevo Insumo
                    </Button>
                )}
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" onClick={cargarInsumos} disabled={cargando || operando} startIcon={<RefreshIcon />}>Reintentar</Button>}>{error}</Alert>}
            {/* TABLA RESPONSIVE */}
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
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: logoGreen }}><Inventory2Icon /><Typography fontWeight={700}>Insumos registrados</Typography></Box>
                    {!cargando && !error && <Typography sx={{ bgcolor: "#dcfce7", color: logoGreen, px: 1.5, py: 0.5, borderRadius: 2, fontWeight: 700 }}>{insumos.length} registros</Typography>}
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
                            sx={{ color: logoGreen }}
                        />
                    </Box>
                ) : !error ? (
                    <TableContainer
                        sx={{
                            width: "100%",
                            overflowX: "auto"
                        }}
                    >
                        <Table
                            aria-label="Directorio de insumos"
                            sx={{
                                minWidth: 900,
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
                            <TableHead
                                sx={{
                                    backgroundColor: "#dcfce7"
                                }}
                            >
                                <TableRow>
                                    <TableCell>ID</TableCell>
                                    <TableCell>Nombre</TableCell>
                                    <TableCell>Unidad de Medida</TableCell>
                                    <TableCell align="right">
                                        Stock Actual
                                    </TableCell>
                                    <TableCell align="right">
                                        Stock Mínimo
                                    </TableCell>
                                    <TableCell align="right">
                                        Precio Referencia
                                    </TableCell>
                                    <TableCell align="center">
                                        Estado
                                    </TableCell>
                                    {mostrarAcciones && (<TableCell align="center">
                                        Acciones
                                    </TableCell>)}
                                </TableRow>
                            </TableHead>

                            <TableBody>
                                {pagination.registrosPaginados.map((insumo, index) => {

                                    const estado = obtenerEstadoStock(
                                        insumo.stockActual,
                                        insumo.stockMinimo
                                    );

                                    return (
                                        <TableRow
                                            key={insumo.id}
                                            sx={{
                                                backgroundColor:
                                                    index % 2 === 0
                                                        ? "#ffffff"
                                                        : "#f0fdf4",
                                                "&:hover": {
                                                    backgroundColor: "#dcfce7"
                                                },
                                                transition:
                                                    "background-color 0.2s"
                                            }}
                                        >
                                            <TableCell
                                                sx={{ fontWeight: 500 }}
                                            >
                                                #{insumo.id}
                                            </TableCell>

                                            <TableCell
                                                sx={{ fontWeight: 600 }}
                                            >
                                                {insumo.nombre}
                                            </TableCell>

                                            <TableCell>
                                                {insumo.unidadMedida}
                                            </TableCell>

                                            <TableCell
                                                align="right"
                                                sx={{ fontWeight: 700 }}
                                            >
                                                {insumo.stockActual}
                                            </TableCell>

                                            <TableCell align="right">
                                                {insumo.stockMinimo}
                                            </TableCell>

                                            <TableCell align="right">
                                                {insumo.precioReferencia != null
                                                    ? formatoMoneda.format(
                                                        insumo.precioReferencia
                                                    )
                                                    : "N/D"}
                                            </TableCell>

                                            {/* ESTADO DEL STOCK */}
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
                                                <TableCell
                                                    align="center"
                                                    sx={{
                                                        whiteSpace: "nowrap"
                                                    }}
                                                >
                                                    {puedeEditar && (
                                                        <Tooltip title="Editar">
                                                    <span>
                                                        <IconButton
                                                            aria-label="Editar insumo"
                                                            size="small"
                                                            disabled={operando}
                                                            onClick={() =>
                                                                handleAbrirEditar(insumo)
                                                            }
                                                            sx={{
                                                                color: "#3b82f6",
                                                                backgroundColor:
                                                                    "rgba(59,130,246,0.08)",
                                                                mr: 1,
                                                                "&:hover": {
                                                                    backgroundColor:
                                                                        "rgba(59,130,246,0.15)"
                                                                }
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
                                                        <IconButton
                                                            aria-label="Eliminar insumo"
                                                            size="small"
                                                            disabled={operando}
                                                            onClick={() =>
                                                                handleAbrirEliminar(insumo)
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
                                                            <DeleteIcon fontSize="small" />
                                                        </IconButton>
                                                    </span>
                                                        </Tooltip>
                                                    )}
                                                </TableCell>
                                            )}
                                        </TableRow>
                                    );
                                })}

                                {insumos.length === 0 && (
                                    <TableRow>
                                        <TableCell
                                            colSpan={mostrarAcciones ? 8 : 7}
                                            align="center"
                                            sx={{
                                                py: 6,
                                                color: "#94a3b8"
                                            }}
                                        >
                                            No hay insumos registrados.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>


                ) : null}
            </Paper>

            {!cargando && !error && <TablePagination pagination={pagination} />}

            {/* FORMULARIO RESPONSIVE */}
            <Dialog
                open={openModal && (isEditing ? puedeEditar : puedeCrear)}
                onClose={handleCerrarModal}
                fullWidth
                fullScreen={isMobile}
                maxWidth="sm"
                disableEscapeKeyDown={guardando}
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
                        minHeight: 0,
                        flex: 1
                    }}
                >
                    <DialogTitle
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1.5,
                            py: 3,
                            fontWeight: 700,
                            color: "#1e293b"
                        }}
                    >
                        <Inventory2Icon
                            sx={{ color: logoGreen }}
                        />

                        {isEditing
                            ? "Editar Insumo"
                            : "Registrar Nuevo Insumo"}
                    </DialogTitle>

                    <DialogContent dividers>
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
                                    type={campo.type}
                                    required
                                    fullWidth
                                    disabled={guardando}
                                    value={
                                        insumoActual[campo.name] ?? ""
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
                                        "& .MuiOutlinedInput-root": {
                                            borderRadius: "10px"
                                        }
                                    }}
                                />
                            ))}
                        </Box>
                    </DialogContent>

                    <DialogActions
                        sx={{
                            p: 3,
                            gap: 1
                        }}
                    >
                        <Button
                            onClick={handleCerrarModal}
                            disabled={guardando}
                            sx={{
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
                            sx={buttonStyle}
                        >
                            {guardando ? (
                                <CircularProgress
                                    size={22}
                                    sx={{ color: logoGreen }}
                                />
                            ) : isEditing ? (
                                "Actualizar"
                            ) : (
                                "Guardar"
                            )}
                        </Button>
                    </DialogActions>
                </Box>
            </Dialog>

            {/* CONFIRMACIÓN DE ELIMINACIÓN */}
            <Dialog
                open={openEliminar && puedeEliminar}
                onClose={handleCerrarEliminar}
                fullWidth
                maxWidth="xs"
                disableEscapeKeyDown={eliminando}
                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: 4
                        }
                    }
                }}
            >
                <DialogTitle
                    sx={{
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5
                    }}
                >
                    <DeleteIcon color="error" />
                    Eliminar Insumo
                </DialogTitle>

                <DialogContent>
                    <DialogContentText>
                        ¿Deseas eliminar el insumo{" "}
                        <strong>
                            {insumoEliminar?.nombre}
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
                        El insumo dejará de aparecer en el
                        listado de registros activos.
                    </Alert>
                </DialogContent>

                <DialogActions sx={{ p: 3 }}>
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
                            borderRadius: "10px",
                            textTransform: "none"
                        }}
                    >
                        {eliminando ? (
                            <CircularProgress
                                size={22}
                                color="inherit"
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
