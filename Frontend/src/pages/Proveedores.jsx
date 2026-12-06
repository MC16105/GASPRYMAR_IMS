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
    Snackbar,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
    TextField,
    Tooltip,
    useMediaQuery,
    useTheme
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";

import {
    listarProveedor,
    crearProveedor,
    actualizarProveedor,
    eliminarProveedor
} from "../services/proveedorService";

const logoGreen = "#1E5631";

const initialState = {
    nombreRazonSocial: "",
    duiNit: "",
    nrc: "",
    direccion: "",
    telefono: "",
    correo: ""
};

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

export default function Proveedores() {

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

    const [proveedores, setProveedores] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [eliminando, setEliminando] = useState(false);

    const [openModal, setOpenModal] = useState(false);
    const [proveedorActual, setProveedorActual] = useState(initialState);
    const [isEditing, setIsEditing] = useState(false);

    const [openEliminar, setOpenEliminar] = useState(false);
    const [proveedorEliminar, setProveedorEliminar] = useState(null);

    const [notificacion, setNotificacion] = useState({
        open: false,
        mensaje: "",
        severity: "success"
    });

    const mostrarNotificacion = (mensaje, severity = "success") => {
        setNotificacion({
            open: true,
            mensaje,
            severity
        });
    };

    const cerrarNotificacion = (event, reason) => {
        if (reason === "clickaway") return;

        setNotificacion((prev) => ({
            ...prev,
            open: false
        }));
    };

    const pagination = usePagination(proveedores, 10);

    useEffect(() => {
        cargarProveedores();
    }, []);

    // Listar proveedores
    const cargarProveedores = async () => {
        try {
            setCargando(true);

            const respuesta = await listarProveedor();

            setProveedores(respuesta.data);

            return true;

        } catch (err) {
            console.error(err);

            mostrarNotificacion(
                obtenerMensajeError(
                    err,
                    "No se pudieron cargar los proveedores."
                ),
                "error"
            );

            return false;

        } finally {
            setCargando(false);
        }
    };

    // Abrir formulario de creación
    const handleAbrirCrear = () => {
        setProveedorActual({ ...initialState });
        setIsEditing(false);
        setOpenModal(true);
    };

    // Abrir formulario de edición
    const handleAbrirEditar = (proveedor) => {
        setProveedorActual({ ...proveedor });
        setIsEditing(true);
        setOpenModal(true);
    };

    // Cerrar formulario
    const handleCerrarModal = () => {
        if (guardando) return;

        setOpenModal(false);
        setProveedorActual({ ...initialState });
    };

    // Actualizar campos
    const handleChange = (e) => {
        const { name, value } = e.target;

        setProveedorActual((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // Crear o actualizar proveedor
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (guardando) return;

        try {
            setGuardando(true);

            if (isEditing) {
                await actualizarProveedor(
                    proveedorActual.id,
                    proveedorActual
                );
            } else {
                await crearProveedor(proveedorActual);
            }

            setOpenModal(false);
            setProveedorActual({ ...initialState });

            const actualizado = await cargarProveedores();

            if (actualizado) {
                mostrarNotificacion(
                    isEditing
                        ? "Proveedor actualizado correctamente."
                        : "Proveedor registrado correctamente."
                );
            } else {
                mostrarNotificacion(
                    "Proveedor guardado, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {
            console.error(err);

            mostrarNotificacion(
                obtenerMensajeError(
                    err,
                    "No se pudo guardar el proveedor."
                ),
                "error"
            );

        } finally {
            setGuardando(false);
        }
    };

    // Abrir confirmación de eliminación
    const handleAbrirEliminar = (proveedor) => {
        setProveedorEliminar(proveedor);
        setOpenEliminar(true);
    };

    // Cerrar confirmación
    const handleCerrarEliminar = () => {
        if (eliminando) return;

        setOpenEliminar(false);
        setProveedorEliminar(null);
    };

    // Eliminar proveedor
    const handleEliminar = async () => {
        if (!proveedorEliminar || eliminando) return;

        try {
            setEliminando(true);

            await eliminarProveedor(proveedorEliminar.id);

            setOpenEliminar(false);
            setProveedorEliminar(null);

            const actualizado = await cargarProveedores();

            if (actualizado) {
                mostrarNotificacion(
                    "Proveedor eliminado correctamente."
                );
            } else {
                mostrarNotificacion(
                    "Proveedor eliminado, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {
            console.error(err);

            mostrarNotificacion(
                obtenerMensajeError(
                    err,
                    "No se pudo eliminar el proveedor."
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
                    backgroundColor: "#ffffff",
                    p: { xs: 2, md: 3 },
                    borderRadius: 4,
                    boxShadow: "0px 2px 4px rgba(0,0,0,0.02)",
                    border: "1px solid #f1f5f9"
                }}
            >
                <Box sx={{ minWidth: 0 }}>
                    <Typography
                        variant="h5"
                        sx={{
                            fontWeight: 800,
                            color: "#1e293b",
                            letterSpacing: "-0.5px",
                            fontSize: {
                                xs: "1.25rem",
                                md: "1.5rem"
                            }
                        }}
                    >
                        Directorio de Proveedores
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{
                            color: "#64748b",
                            mt: 0.5
                        }}
                    >
                        Gestión y control de proveedores de GASPRYMAR
                    </Typography>
                </Box>

                <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={handleAbrirCrear}
                    disabled={guardando || eliminando}
                    sx={{
                        ...buttonStyle,
                        width: {
                            xs: "100%",
                            sm: "auto"
                        },
                        flexShrink: 0
                    }}
                >
                    Nuevo Proveedor
                </Button>
            </Box>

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
                {cargando ? (
                    <Box
                        sx={{
                            display: "flex",
                            justifyContent: "center",
                            p: 6
                        }}
                    >
                        <CircularProgress sx={{ color: logoGreen }} />
                    </Box>
                ) : (
                    <TableContainer
                        sx={{
                            width: "100%",
                            overflowX: "auto"
                        }}
                    >
                        <Table
                            aria-label="Directorio de proveedores"
                            sx={{
                                minWidth: 900,
                                "& .MuiTableCell-head": {
                                    fontWeight: 700,
                                    color: "#475569",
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
                                    backgroundColor: "#f8fafc"
                                }}
                            >
                                <TableRow>
                                    <TableCell>ID</TableCell>
                                    <TableCell>Nombre / Razón Social</TableCell>
                                    <TableCell>DUI / NIT</TableCell>
                                    <TableCell>NRC</TableCell>
                                    <TableCell>Dirección</TableCell>
                                    <TableCell>Teléfono</TableCell>
                                    <TableCell>Correo</TableCell>
                                    <TableCell align="center">
                                        Acciones
                                    </TableCell>
                                </TableRow>
                            </TableHead>

                            <TableBody>
                                {pagination.registrosPaginados.map((proveedor, index) => (
                                    <TableRow
                                        key={proveedor.id}
                                        sx={{
                                            backgroundColor:
                                                index % 2 === 0
                                                    ? "#ffffff"
                                                    : "#fcfdff",
                                            "&:hover": {
                                                backgroundColor: "#f1f5f9"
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
                                            #{proveedor.id}
                                        </TableCell>

                                        <TableCell
                                            sx={{
                                                fontWeight: 600
                                            }}
                                        >
                                            {proveedor.nombreRazonSocial}
                                        </TableCell>

                                        <TableCell>
                                            {proveedor.duiNit}
                                        </TableCell>

                                        <TableCell>
                                            {proveedor.nrc || "N/D"}
                                        </TableCell>

                                        <TableCell>
                                            {proveedor.direccion || "N/D"}
                                        </TableCell>

                                        <TableCell>
                                            {proveedor.telefono || "N/D"}
                                        </TableCell>

                                        <TableCell>
                                            {proveedor.correo || "N/D"}
                                        </TableCell>

                                        <TableCell
                                            align="center"
                                            sx={{
                                                whiteSpace: "nowrap"
                                            }}
                                        >
                                            <Tooltip title="Editar">
                                                <IconButton
                                                    aria-label="Editar proveedor"
                                                    size="small"
                                                    onClick={() =>
                                                        handleAbrirEditar(proveedor)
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
                                            </Tooltip>

                                            <Tooltip title="Eliminar">
                                                <IconButton
                                                    aria-label="Eliminar proveedor"
                                                    size="small"
                                                    onClick={() =>
                                                        handleAbrirEliminar(proveedor)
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
                                            </Tooltip>
                                        </TableCell>
                                    </TableRow>
                                ))}

                                {proveedores.length === 0 && (
                                    <TableRow>
                                        <TableCell
                                            colSpan={8}
                                            align="center"
                                            sx={{
                                                py: 6,
                                                color: "#94a3b8"
                                            }}
                                        >
                                            No hay proveedores registrados.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
            </Paper>

            <TablePagination pagination={pagination} />

            {/* FORMULARIO RESPONSIVE */}
            <Dialog
                open={openModal}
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
                        <PersonAddAlt1Icon
                            sx={{ color: logoGreen }}
                        />

                        {isEditing
                            ? "Editar Proveedor"
                            : "Registrar Nuevo Proveedor"}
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
                                    type={campo.type || "text"}
                                    required={campo.required || false}
                                    fullWidth
                                    disabled={guardando}
                                    value={
                                        proveedorActual[campo.name] ?? ""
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
                open={openEliminar}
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
                    Eliminar Proveedor
                </DialogTitle>

                <DialogContent>
                    <DialogContentText>
                        ¿Deseas eliminar al proveedor{" "}
                        <strong>
                            {proveedorEliminar?.nombreRazonSocial}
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
                        El proveedor dejará de aparecer en el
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
                            <CircularProgress size={22} />
                        ) : (
                            "Eliminar"
                        )}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* NOTIFICACIONES MUI */}
            <Snackbar
                open={notificacion.open}
                autoHideDuration={5000}
                onClose={cerrarNotificacion}
                anchorOrigin={{
                    vertical: "top",
                    horizontal: "right"
                }}
                sx={{
                    zIndex: (theme) => theme.zIndex.snackbar,
                    mt: { xs: 1, sm: 8 }
                }}
            >
                <Alert
                    onClose={cerrarNotificacion}
                    severity={notificacion.severity}
                    variant="filled"
                    elevation={6}
                    sx={{
                        width: "100%",
                        borderRadius: 3,
                        fontWeight: 500
                    }}
                >
                    {notificacion.mensaje}
                </Alert>
            </Snackbar>
        </Box>
    );
}