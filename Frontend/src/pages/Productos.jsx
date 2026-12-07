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
import Inventory2Icon from "@mui/icons-material/Inventory2";
import RefreshIcon from "@mui/icons-material/Refresh";

import {
    listarProducto,
    crearProducto,
    actualizarProducto,
    eliminarProducto
} from "../services/productoService";

import { useNotification } from "../contexts/NotificationContext";
import { LOGO_GREEN } from "../layouts/layoutConfig";
import { canCreate, canUpdate, canDelete } from "../utils/permissions";

const MODULE = "productos";


// ESTADO INICIAL

const initialState = {
    nombre: "",
    categoria: "",
    unidadMedida: "",
    stockActual: "",
    precioVenta: ""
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
        name: "categoria",
        label: "Categoría",
        type: "text",
        required: true
    },
    {
        name: "unidadMedida",
        label: "Unidad de Medida",
        type: "text",
        required: true
    },
    {
        name: "stockActual",
        label: "Stock Actual",
        type: "number",
        required: true
    },
    {
        name: "precioVenta",
        label: "Precio de Venta ($)",
        type: "number",
        required: false
    }
];


// CONFIGURACIÓN DE COLUMNAS

const columnas = [
    { label: "ID" },
    { label: "Nombre" },
    { label: "Categoría" },
    { label: "Unidad de Medida" },
    { label: "Stock Actual", align: "right" },
    { label: "Precio Venta", align: "right" },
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
        backgroundColor: "rgba(30, 86, 49, 0.08)",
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


// FORMATO MONETARIO

const formatoMoneda = new Intl.NumberFormat("es-SV", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 4
});

const formatearPrecio = (precio) => {

    if (
        precio == null ||
        String(precio).trim() === "" ||
        !Number.isFinite(Number(precio))
    ) {
        return "N/D";
    }

    return formatoMoneda.format(Number(precio));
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


// ESTADO DE EXISTENCIAS

const obtenerEstadoStock = (stockActual) => {

    if (
        stockActual == null ||
        String(stockActual).trim() === "" ||
        !Number.isFinite(Number(stockActual))
    ) {
        return {
            label: "Sin datos",
            color: "default"
        };
    }

    const stock = Number(stockActual);

    if (stock < 0) {
        return {
            label: "Stock negativo",
            color: "error"
        };
    }

    if (stock === 0) {
        return {
            label: "Agotado",
            color: "error"
        };
    }

    return {
        label: "Disponible",
        color: "success"
    };
};


export default function Productos() {

    const notify = useNotification();
    const puedeCrear = canCreate(MODULE);
    const puedeEditar = canUpdate(MODULE);
    const puedeEliminar = canDelete(MODULE);
    const mostrarAcciones = puedeEditar || puedeEliminar;
    const columnasVisibles = columnas.filter(c => c.label !== "Acciones" || mostrarAcciones);

    const theme = useTheme();

    const isMobile = useMediaQuery(
        theme.breakpoints.down("sm")
    );


    // ESTADOS DE LA TABLA

    const [productos, setProductos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");


    // ESTADOS DEL FORMULARIO

    const [openModal, setOpenModal] = useState(false);

    const [productoActual, setProductoActual] =
        useState({ ...initialState });

    const [isEditing, setIsEditing] = useState(false);

    const [guardando, setGuardando] = useState(false);


    // ESTADOS DE ELIMINACIÓN

    const [productoEliminar, setProductoEliminar] =
        useState(null);

    const [eliminando, setEliminando] = useState(false);

    const operando = guardando || eliminando;

    const pagination = usePagination(productos, 10);

    // CARGA INICIAL

    useEffect(() => {
        cargarProductos();
    }, []);


    // LISTAR PRODUCTOS

    const cargarProductos = async () => {

        try {

            setCargando(true);
            setError("");

            const respuesta = await listarProducto();

            setProductos(respuesta.data);

            return true;

        } catch (err) {

            console.error(
                "Error cargando productos:",
                err
            );

            setError(
                "No se pudieron cargar los productos."
            );

            return false;

        } finally {

            setCargando(false);
        }
    };


    // ABRIR FORMULARIO DE CREACIÓN

    const handleAbrirCrear = () => {
        if (operando || !canCreate(MODULE)) return;

        setProductoActual({ ...initialState });

        setIsEditing(false);

        setOpenModal(true);
    };


    // ABRIR FORMULARIO DE EDICIÓN

    const handleAbrirEditar = (producto) => {
        if (operando || !canUpdate(MODULE)) return;

        setProductoActual({ ...producto });

        setIsEditing(true);

        setOpenModal(true);
    };


    // CERRAR FORMULARIO

    const handleCerrarModal = () => {

        if (guardando) return;

        setOpenModal(false);

        setProductoActual({ ...initialState });

        setIsEditing(false);
    };


    // ACTUALIZAR CAMPOS

    const handleChange = (e) => {

        const { name, value } = e.target;

        setProductoActual((prev) => ({
            ...prev,
            [name]: value
        }));
    };


    // CREAR O ACTUALIZAR PRODUCTO

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (operando || !(isEditing ? canUpdate(MODULE) : canCreate(MODULE))) return;

        const nombre =
            String(productoActual.nombre ?? "").trim();

        const categoria =
            String(productoActual.categoria ?? "").trim();

        const unidadMedida =
            String(productoActual.unidadMedida ?? "").trim();


        // Validar campos de texto

        if (!nombre || !categoria || !unidadMedida) {

            notify(
                "Completa los campos obligatorios.",
                "warning"
            );

            return;
        }


        // Validar stock

        const stock = productoActual.stockActual;

        if (
            stock == null ||
            String(stock).trim() === "" ||
            !Number.isFinite(Number(stock)) ||
            Number(stock) < 0
        ) {

            notify(
                "El stock debe ser un número mayor o igual a cero.",
                "warning"
            );

            return;
        }


        // Validar precio opcional

        const precio = productoActual.precioVenta;

        const precioVacio =
            precio == null ||
            String(precio).trim() === "";

        if (
            !precioVacio &&
            (
                !Number.isFinite(Number(precio)) ||
                Number(precio) < 0
            )
        ) {

            notify(
                "El precio de venta no es válido.",
                "warning"
            );

            return;
        }


        // Preparar datos

        const datos = {
            ...productoActual,
            nombre,
            categoria,
            unidadMedida,
            stockActual: Number(stock),
            precioVenta: precioVacio
                ? null
                : Number(precio)
        };


        try {

            setGuardando(true);

            if (isEditing) {

                await actualizarProducto(
                    productoActual.id,
                    datos
                );

            } else {

                await crearProducto(datos);
            }

            setOpenModal(false);

            setProductoActual({ ...initialState });

            setIsEditing(false);

            const actualizado = await cargarProductos();

            if (actualizado) {

                notify(
                    isEditing
                        ? "Producto actualizado correctamente."
                        : "Producto registrado correctamente.",
                    "success"
                );

            } else {

                notify(
                    "Producto guardado, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {

            console.error(
                "Error guardando producto:",
                err
            );

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo guardar el producto."
                ),
                "error"
            );

        } finally {

            setGuardando(false);
        }
    };


    // ABRIR CONFIRMACIÓN DE ELIMINACIÓN

    const handleAbrirEliminar = (producto) => {
        if (operando || !canDelete(MODULE)) return;

        setProductoEliminar(producto);
    };


    // CERRAR CONFIRMACIÓN

    const handleCerrarEliminar = () => {

        if (eliminando) return;

        setProductoEliminar(null);
    };


    // ELIMINAR PRODUCTO

    const handleEliminar = async () => {

        if (!productoEliminar || operando || !canDelete(MODULE)) return;

        try {

            setEliminando(true);

            await eliminarProducto(
                productoEliminar.id
            );

            setProductoEliminar(null);

            const actualizado = await cargarProductos();

            if (actualizado) {

                notify(
                    "Producto eliminado correctamente.",
                    "success"
                );

            } else {

                notify(
                    "Producto eliminado, pero no se pudo actualizar el listado.",
                    "warning"
                );
            }

        } catch (err) {

            console.error(
                "Error eliminando producto:",
                err
            );

            notify(
                obtenerMensajeError(
                    err,
                    "No se pudo eliminar el producto."
                ),
                "error"
            );

        } finally {

            setEliminando(false);
        }
    };


    return (

        <Box
            sx={{
                p: { xs: 0, sm: 1 },
                minWidth: 0
            }}
        >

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

                    boxShadow:
                        "0px 2px 4px rgba(0,0,0,0.02)",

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
                        Directorio de Productos
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{
                            color: "#dcfce7",
                            mt: 0.5
                        }}
                    >
                        Gestión y control de productos
                        comercializados por GASPRYMAR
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
                        Nuevo Producto
                    </Button>
                )}

            </Box>


            {/* =========================
                ERROR DE CARGA
            ========================= */}

            {error && (

                <Alert
                    severity="error"

                    sx={{
                        mb: 3,
                        borderRadius: 2
                    }}

                    action={
                        <Button
                            color="inherit"
                            size="small"

                            startIcon={<RefreshIcon />}

                            onClick={cargarProductos}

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

                    boxShadow:
                        "0px 4px 20px rgba(0,0,0,0.03)"
                }}
            >

                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1, p: 2, borderBottom: "1px solid #dcfce7" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: LOGO_GREEN }}><Inventory2Icon /><Typography fontWeight={700}>Productos registrados</Typography></Box>
                    {!cargando && !error && <Typography sx={{ bgcolor: "#dcfce7", color: LOGO_GREEN, px: 1.5, py: 0.5, borderRadius: 2, fontWeight: 700 }}>{productos.length} registros</Typography>}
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
                            aria-label="Cargando productos"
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

                                    borderBottom:
                                        "1px solid #e2e8f0"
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
                                aria-label="Directorio de productos"

                                size={
                                    isMobile
                                        ? "small"
                                        : "medium"
                                }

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

                                {/* ENCABEZADOS */}

                                <TableHead
                                    sx={{
                                        backgroundColor: "#dcfce7"
                                    }}
                                >

                                    <TableRow>

                                        {columnasVisibles.map((columna) => (

                                            <TableCell
                                                key={columna.label}

                                                align={
                                                    columna.align || "left"
                                                }
                                            >
                                                {columna.label}
                                            </TableCell>

                                        ))}

                                    </TableRow>

                                </TableHead>


                                {/* REGISTROS */}

                                <TableBody>

                                    {pagination.registrosPaginados.map((producto, index) => {

                                        const estado =
                                            obtenerEstadoStock(
                                                producto.stockActual
                                            );

                                        return (

                                            <TableRow
                                                key={producto.id}

                                                sx={{
                                                    backgroundColor:
                                                        index % 2 === 0
                                                            ? "#ffffff"
                                                            : "#f0fdf4",

                                                    "&:hover": {
                                                        backgroundColor:
                                                            "#dcfce7"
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
                                                    #{producto.id}
                                                </TableCell>


                                                <TableCell
                                                    sx={{
                                                        fontWeight: 600
                                                    }}
                                                >
                                                    {producto.nombre}
                                                </TableCell>


                                                <TableCell>
                                                    {producto.categoria || "N/D"}
                                                </TableCell>


                                                <TableCell>
                                                    {producto.unidadMedida || "N/D"}
                                                </TableCell>


                                                <TableCell
                                                    align="right"

                                                    sx={{
                                                        fontWeight: 700
                                                    }}
                                                >
                                                    {producto.stockActual ?? "N/D"}
                                                </TableCell>


                                                <TableCell
                                                    align="right"

                                                    sx={{
                                                        fontWeight: 600,
                                                        whiteSpace: "nowrap"
                                                    }}
                                                >
                                                    {formatearPrecio(
                                                        producto.precioVenta
                                                    )}
                                                </TableCell>


                                                {/* ESTADO */}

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

                                                                justifyContent:
                                                                    "center",

                                                                gap: 1
                                                            }}
                                                        >

                                                            {puedeEditar && (
                                                                <Tooltip title="Editar">

                                                            <span>

                                                                <IconButton
                                                                    size="small"

                                                                    aria-label={
                                                                        `Editar ${producto.nombre}`
                                                                    }

                                                                    disabled={operando}

                                                                    onClick={() =>
                                                                        handleAbrirEditar(
                                                                            producto
                                                                        )
                                                                    }

                                                                    sx={editButtonStyle}
                                                                >

                                                                    <EditIcon
                                                                        fontSize="small"
                                                                    />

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
                                                                        `Eliminar ${producto.nombre}`
                                                                    }

                                                                    disabled={operando}

                                                                    onClick={() =>
                                                                        handleAbrirEliminar(
                                                                            producto
                                                                        )
                                                                    }

                                                                    sx={deleteButtonStyle}
                                                                >

                                                                    <DeleteIcon
                                                                        fontSize="small"
                                                                    />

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

                                    {productos.length === 0 && (

                                        <TableRow>

                                            <TableCell
                                                colSpan={columnasVisibles.length}

                                                align="center"

                                                sx={{
                                                    py: 6,
                                                    color: "#94a3b8"
                                                }}
                                            >
                                                No hay productos registrados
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

                aria-labelledby="producto-dialog-title"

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
                        id="producto-dialog-title"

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

                        <Inventory2Icon
                            sx={{
                                color: LOGO_GREEN,
                                flexShrink: 0
                            }}
                        />

                        {isEditing
                            ? "Editar Producto"
                            : "Registrar Nuevo Producto"}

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

                                    required={campo.required}

                                    fullWidth

                                    disabled={guardando}

                                    value={
                                        productoActual[campo.name] ?? ""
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

                                    aria-label="Guardando producto"

                                    sx={{
                                        color: LOGO_GREEN
                                    }}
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
                open={Boolean(productoEliminar) && puedeEliminar}

                onClose={handleCerrarEliminar}

                fullWidth

                maxWidth="xs"

                disableEscapeKeyDown={eliminando}

                aria-labelledby="eliminar-producto-title"

                aria-describedby="eliminar-producto-description"

                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: 4
                        }
                    }
                }}
            >

                <DialogTitle
                    id="eliminar-producto-title"

                    sx={{
                        display: "flex",

                        alignItems: "center",

                        gap: 1.5,

                        fontWeight: 700,

                        color: "#1e293b"
                    }}
                >

                    <DeleteIcon color="error" />

                    Eliminar Producto

                </DialogTitle>


                <DialogContent>

                    <DialogContentText
                        id="eliminar-producto-description"
                    >

                        ¿Deseas eliminar el producto{" "}

                        <strong>
                            {productoEliminar?.nombre}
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
                        El producto dejará de aparecer
                        en el listado de registros activos.
                    </Alert>

                </DialogContent>


                <DialogActions
                    sx={{
                        px: 3,
                        pb: 3
                    }}
                >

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

                                aria-label="Eliminando producto"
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
