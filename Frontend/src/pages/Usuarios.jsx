import { useEffect, useState } from "react";
import usePagination from "../hooks/usePagination";
import TablePagination from "../components/TablePagination";
import {
    Box, Typography, Paper, Button, Table,
    TableBody, TableCell, TableContainer, TableHead,
    TableRow, IconButton, CircularProgress, Alert,
    Dialog, DialogTitle, DialogContent, DialogContentText,
    DialogActions, TextField, Tooltip, MenuItem,
    InputAdornment, Chip, useMediaQuery
} from "@mui/material";

import { useTheme } from "@mui/material/styles";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import RefreshIcon from "@mui/icons-material/Refresh";

import {
    listarUsuarios,
    crearUsuario,
    actualizarUsuario,
    eliminarUsuario
} from "../services/usuarioService";

import api from "../api/axiosConfig";
import { useNotification } from "../contexts/NotificationContext";
import { LOGO_GREEN } from "../layouts/layoutConfig";

// ESTADO INICIAL

const initialState = {
    username: "",
    password: "",
    nombreCompleto: "",
    correo: "",
    rolId: ""
};

const columnas = [
    "ID", "Usuario", "Nombre Completo",
    "Correo", "Rol", "Acciones"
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
    minWidth: 850,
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

const obtenerColorRol = (rol) => {
    switch (String(rol ?? "").trim().toUpperCase()) {
        case "ADMIN":
        case "ROLE_ADMIN":
            return "error";
        case "GERENTE":
        case "ROLE_GERENTE":
            return "primary";
        case "VENTAS":
        case "ROLE_VENTAS":
            return "success";
        case "BODEGA":
        case "ROLE_BODEGA":
            return "warning";
        default:
            return "default";
    }
};

// COMPONENTE PRINCIPAL

export default function Usuarios() {
    const notify = useNotification();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

    const [usuarios, setUsuarios] = useState([]);
    const [roles, setRoles] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const [openModal, setOpenModal] = useState(false);
    const [usuarioActual, setUsuarioActual] = useState(initialState);
    const [isEditing, setIsEditing] = useState(false);
    const [mostrarPassword, setMostrarPassword] = useState(false);
    const [guardando, setGuardando] = useState(false);

    const [usuarioEliminar, setUsuarioEliminar] = useState(null);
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

            const [usuariosResponse, rolesResponse] = await Promise.all([
                listarUsuarios(),
                api.get("/roles")
            ]);

            setUsuarios(usuariosResponse.data);
            setRoles(rolesResponse.data);

            return true;
        } catch {
            setError("No se pudieron cargar los usuarios.");
            return false;
        } finally {
            setCargando(false);
        }
    };

    // FORMULARIO

    const handleAbrirCrear = () => {
        if (roles.length === 0) {
            notify("No hay roles disponibles.", "warning");
            return;
        }

        setUsuarioActual({ ...initialState });
        setIsEditing(false);
        setMostrarPassword(false);
        setOpenModal(true);
    };

    const handleAbrirEditar = (usuario) => {
        const rolEncontrado = roles.find(
            (rol) => rol.nombre === usuario.rol
        );

        setUsuarioActual({
            id: usuario.id,
            username: usuario.username ?? "",
            password: "",
            nombreCompleto: usuario.nombreCompleto ?? "",
            correo: usuario.correo ?? "",
            rolId: rolEncontrado?.id ?? ""
        });

        setIsEditing(true);
        setMostrarPassword(false);
        setOpenModal(true);
    };

    const limpiarFormulario = () => {
        setOpenModal(false);
        setUsuarioActual({ ...initialState });
        setIsEditing(false);
        setMostrarPassword(false);
    };

    const handleCerrarModal = () => {
        if (!guardando) limpiarFormulario();
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setUsuarioActual((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // GUARDAR / ACTUALIZAR

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (operando) return;

        const username = usuarioActual.username.trim();
        const nombreCompleto = usuarioActual.nombreCompleto.trim();
        const correo = usuarioActual.correo.trim();

        if (!username || !nombreCompleto || !correo) {
            notify("Completa todos los campos obligatorios.", "warning");
            return;
        }

        const rolValido = roles.some(
            (rol) => String(rol.id) === String(usuarioActual.rolId)
        );

        if (!rolValido) {
            notify("Selecciona un rol válido.", "warning");
            return;
        }

        if (!isEditing && !usuarioActual.password.trim()) {
            notify("Debes ingresar una contraseña.", "warning");
            return;
        }

        if (usuarioActual.password && !usuarioActual.password.trim()) {
            notify("La contraseña no puede contener únicamente espacios.", "warning");
            return;
        }

        // CONTRATO ORIGINAL CON SPRING

        const payload = {
            username,
            password: usuarioActual.password,
            nombreCompleto,
            correo,
            rolId: Number(usuarioActual.rolId)
        };

        try {
            setGuardando(true);
            setMostrarPassword(false);

            if (isEditing) {
                await actualizarUsuario(usuarioActual.id, payload);
            } else {
                await crearUsuario(payload);
            }

            const mensaje = isEditing
                ? "Usuario actualizado correctamente."
                : "Usuario registrado correctamente.";

            limpiarFormulario();

            const actualizado = await cargarDatos();

            notify(
                actualizado
                    ? mensaje
                    : "Usuario guardado, pero no se pudo actualizar el listado.",
                actualizado ? "success" : "warning"
            );
        } catch (err) {
            const status = err.response?.status;

            if (status === 403) {
                notify("No tienes permisos para realizar esta operación.", "error");
            } else if (status === 409) {
                notify("Existe un conflicto con los datos del usuario.", "error");
            } else if (status === 400) {
                notify("Verifica los datos ingresados y las restricciones del usuario.", "error");
            } else {
                notify("No se pudo guardar el usuario.", "error");
            }
        } finally {
            setGuardando(false);
        }
    };

    // ELIMINAR USUARIO

    const handleCerrarEliminar = () => {
        if (!eliminando) setUsuarioEliminar(null);
    };

    const handleEliminar = async () => {
        if (!usuarioEliminar || operando) return;

        try {
            setEliminando(true);

            await eliminarUsuario(usuarioEliminar.id);
            setUsuarioEliminar(null);

            const actualizado = await cargarDatos();

            notify(
                actualizado
                    ? "Usuario eliminado correctamente."
                    : "Usuario eliminado, pero no se pudo actualizar el listado.",
                actualizado ? "success" : "warning"
            );
        } catch (err) {
            notify(
                err.response?.status === 403
                    ? "No tienes permisos para eliminar este usuario."
                    : "No se pudo eliminar el usuario.",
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
                p: { xs: 2, md: 3 }
            }}>
                <Box sx={{ minWidth: 0 }}>
                    <Typography component="h1" variant="h5" sx={{
                        fontWeight: 800,
                        color: "#1e293b",
                        letterSpacing: "-0.5px",
                        fontSize: { xs: "1.25rem", sm: "1.5rem" }
                    }}>
                        Gestión de Usuarios
                    </Typography>

                    <Typography variant="body2" sx={{ color: "#64748b", mt: 0.5 }}>
                        Administración de cuentas y accesos de GASPRYMAR
                    </Typography>
                </Box>

                <Button variant="outlined"
                        startIcon={<AddIcon />}
                        onClick={handleAbrirCrear}
                        disabled={cargando || operando || Boolean(error)}
                        sx={{
                            ...buttonStyle,
                            width: { xs: "100%", sm: "auto" },
                            flexShrink: 0
                        }}
                >
                    Nuevo Usuario
                </Button>
            </Paper>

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
                                          aria-label="Cargando usuarios"
                        />
                    </Box>
                ) : !error ? (
                    <>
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
                                   aria-label="Directorio de usuarios"
                            >
                                <TableHead>
                                    <TableRow>
                                        {columnas.map((columna) => (
                                            <TableCell key={columna}
                                                       align={columna === "Acciones" ? "center" : "left"}
                                            >
                                                {columna}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                </TableHead>

                                <TableBody>
                                    {usuarios.map((usuario, index) => (
                                        <TableRow key={usuario.id} sx={{
                                            backgroundColor: index % 2 === 0
                                                ? "#ffffff" : "#fcfdff",
                                            "&:hover": { backgroundColor: "#f1f5f9" }
                                        }}>
                                            <TableCell>#{usuario.id}</TableCell>

                                            <TableCell sx={{ fontWeight: 700 }}>
                                                {usuario.username}
                                            </TableCell>

                                            <TableCell>
                                                {usuario.nombreCompleto}
                                            </TableCell>

                                            <TableCell>
                                                {usuario.correo}
                                            </TableCell>

                                            <TableCell>
                                                <Chip size="small"
                                                      label={usuario.rol || "Sin rol"}
                                                      color={obtenerColorRol(usuario.rol)}
                                                      variant="outlined"
                                                      sx={{ fontWeight: 700 }}
                                                />
                                            </TableCell>

                                            <TableCell align="center">
                                                <Box sx={{
                                                    display: "flex",
                                                    justifyContent: "center",
                                                    gap: 1
                                                }}>
                                                    <Tooltip title="Editar">
                                                        <span>
                                                            <IconButton size="small"
                                                                        disabled={operando}
                                                                        aria-label={`Editar ${usuario.username}`}
                                                                        onClick={() => handleAbrirEditar(usuario)}
                                                                        sx={{
                                                                            color: "#3b82f6",
                                                                            backgroundColor: "rgba(59,130,246,0.08)"
                                                                        }}
                                                            >
                                                                <EditIcon fontSize="small" />
                                                            </IconButton>
                                                        </span>
                                                    </Tooltip>

                                                    <Tooltip title="Eliminar">
                                                        <span>
                                                            <IconButton size="small"
                                                                        disabled={operando}
                                                                        aria-label={`Eliminar ${usuario.username}`}
                                                                        onClick={() => setUsuarioEliminar(usuario)}
                                                                        sx={{
                                                                            color: "#ef4444",
                                                                            backgroundColor: "rgba(239,68,68,0.08)"
                                                                        }}
                                                            >
                                                                <DeleteIcon fontSize="small" />
                                                            </IconButton>
                                                        </span>
                                                    </Tooltip>
                                                </Box>
                                            </TableCell>
                                        </TableRow>
                                    ))}

                                    {usuarios.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={6} align="center"
                                                       sx={{ py: 6, color: "#94a3b8" }}
                                            >
                                                No hay usuarios registrados.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>

                        <Box sx={{
                            px: 2, py: 1.5,
                            backgroundColor: "#f8fafc",
                            borderTop: "1px solid #e2e8f0"
                        }}>
                            <Typography variant="caption"
                                        sx={{ color: "#64748b", fontWeight: 600 }}
                            >
                                Total de usuarios: {usuarios.length}
                            </Typography>
                        </Box>
                    </>
                ) : null}
            </Paper>

            {/* MODAL CREAR / EDITAR */}

            <Dialog
                open={openModal}
                onClose={handleCerrarModal}
                fullWidth
                fullScreen={isMobile}
                maxWidth="md"
                scroll="paper"
                disableEscapeKeyDown={guardando}
                aria-labelledby="usuario-dialog-title"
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
                    <DialogTitle id="usuario-dialog-title" sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        fontWeight: 700,
                        color: "#1e293b",
                        px: { xs: 2, sm: 3 },
                        py: 2.5
                    }}>
                        <PersonAddIcon sx={{ color: LOGO_GREEN }} />
                        {isEditing ? "Editar Usuario" : "Registrar Nuevo Usuario"}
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
                            <TextField
                                name="username"
                                label="Usuario"
                                required fullWidth
                                disabled={guardando}
                                value={usuarioActual.username}
                                onChange={handleChange}
                                autoComplete="off"
                                sx={inputStyle}
                            />

                            <TextField
                                name="nombreCompleto"
                                label="Nombre Completo"
                                required fullWidth
                                disabled={guardando}
                                value={usuarioActual.nombreCompleto}
                                onChange={handleChange}
                                sx={inputStyle}
                            />

                            <TextField
                                name="correo"
                                label="Correo Electrónico"
                                type="email"
                                required fullWidth
                                disabled={guardando}
                                value={usuarioActual.correo}
                                onChange={handleChange}
                                sx={inputStyle}
                            />

                            <TextField
                                select
                                name="rolId"
                                label="Rol"
                                required fullWidth
                                disabled={guardando}
                                value={usuarioActual.rolId}
                                onChange={handleChange}
                                sx={inputStyle}
                            >
                                {roles.map((rol) => (
                                    <MenuItem key={rol.id} value={rol.id}>
                                        <Chip size="small"
                                              label={rol.nombre}
                                              color={obtenerColorRol(rol.nombre)}
                                              variant="outlined"
                                        />
                                    </MenuItem>
                                ))}
                            </TextField>

                            <TextField
                                name="password"
                                label={isEditing ? "Nueva Contraseña" : "Contraseña"}
                                type={mostrarPassword ? "text" : "password"}
                                required={!isEditing}
                                fullWidth
                                disabled={guardando}
                                value={usuarioActual.password}
                                onChange={handleChange}
                                autoComplete="new-password"
                                helperText={isEditing
                                    ? "Déjala vacía si no deseas cambiarla."
                                    : "Contraseña de acceso al sistema."
                                }
                                slotProps={{
                                    input: {
                                        endAdornment: (
                                            <InputAdornment position="end">
                                                <IconButton
                                                    type="button"
                                                    disabled={guardando}
                                                    onClick={() => setMostrarPassword((prev) => !prev)}
                                                    aria-label={mostrarPassword
                                                        ? "Ocultar contraseña"
                                                        : "Mostrar contraseña"
                                                    }
                                                    onMouseDown={(e) => e.preventDefault()}
                                                    edge="end"
                                                >
                                                    {mostrarPassword
                                                        ? <VisibilityOffIcon />
                                                        : <VisibilityIcon />}
                                                </IconButton>
                                            </InputAdornment>
                                        )
                                    }
                                }}
                                sx={{
                                    ...inputStyle,
                                    gridColumn: "1 / -1"
                                }}
                            />

                            <Alert severity="info" sx={{
                                gridColumn: "1 / -1",
                                borderRadius: 2
                            }}>
                                El rol seleccionado determina los permisos de
                                acceso del usuario según la configuración del servidor.
                            </Alert>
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
                                                    sx={{ color: LOGO_GREEN }}
                                                    aria-label="Guardando usuario"
                                />
                                : isEditing ? "Actualizar" : "Guardar Usuario"}
                        </Button>
                    </DialogActions>
                </Box>
            </Dialog>

            {/* CONFIRMACIÓN DE ELIMINACIÓN */}

            <Dialog
                open={Boolean(usuarioEliminar)}
                onClose={handleCerrarEliminar}
                fullWidth
                maxWidth="xs"
                disableEscapeKeyDown={eliminando}
                aria-labelledby="eliminar-usuario-title"
                slotProps={{ paper: { sx: { borderRadius: 4 } } }}
            >
                <DialogTitle id="eliminar-usuario-title" sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                    fontWeight: 700
                }}>
                    <DeleteIcon color="error" />
                    Eliminar Usuario
                </DialogTitle>

                <DialogContent>
                    <DialogContentText>
                        ¿Deseas eliminar esta cuenta de usuario?
                    </DialogContentText>

                    {usuarioEliminar && (
                        <Paper elevation={0} sx={{
                            p: 2,
                            mt: 2,
                            borderRadius: 3,
                            backgroundColor: "#f8fafc",
                            border: "1px solid #e2e8f0"
                        }}>
                            <Typography sx={{ fontWeight: 700, color: "#1e293b" }}>
                                {usuarioEliminar.nombreCompleto}
                            </Typography>

                            <Typography variant="body2" color="text.secondary">
                                Usuario: {usuarioEliminar.username}
                            </Typography>

                            <Typography variant="body2" color="text.secondary"
                                        sx={{ overflowWrap: "anywhere" }}
                            >
                                {usuarioEliminar.correo}
                            </Typography>

                            <Chip size="small"
                                  label={usuarioEliminar.rol || "Sin rol"}
                                  color={obtenerColorRol(usuarioEliminar.rol)}
                                  variant="outlined"
                                  sx={{ mt: 1.5 }}
                            />
                        </Paper>
                    )}

                    <Alert severity="warning" sx={{ mt: 2, borderRadius: 2 }}>
                        Esta operación afecta una cuenta de acceso al sistema.
                        Verifica que hayas seleccionado el usuario correcto.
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
                                                aria-label="Eliminando usuario"
                            />
                            : "Eliminar"}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}