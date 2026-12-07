import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    Box,
    Button,
    Container,
    Paper,
    TextField,
    Typography,
    Alert,
    CircularProgress,
    InputAdornment,
    Divider
} from "@mui/material";

import PersonIcon from "@mui/icons-material/Person";
import LockIcon from "@mui/icons-material/Lock";

import { login } from "../services/authService";
import { LOGO_GREEN } from "../layouts/layoutConfig";

import Logo from "../logos/GCF.png";

// Estilos compartidos de los campos del formulario
const inputStyles = {
    "& .MuiOutlinedInput-root": {
        borderRadius: "50px",
        backgroundColor: "rgba(255, 255, 255, 0.08)",
        color: "#ffffff",

        "& fieldset": {
            borderColor: "rgba(255, 255, 255, 0.3)"
        },

        "&:hover fieldset": {
            borderColor: "rgba(255, 255, 255, 0.6)"
        },

        "&.Mui-focused fieldset": {
            borderColor: "#ffffff",
            borderWidth: "1.5px"
        }
    },

    "& .MuiInputBase-input": {
        fontSize: "1rem"
    },

    "& .MuiInputBase-input::placeholder": {
        color: "rgba(255, 255, 255, 0.7)",
        opacity: 1
    },

    "& .MuiInputBase-input.Mui-disabled": {
        WebkitTextFillColor: "rgba(255, 255, 255, 0.6)"
    }
};

const iconStyles = {
    color: "rgba(255, 255, 255, 0.7)"
};

export default function Login() {

    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (loading) return;

        setError("");
        setLoading(true);

        try {
            const respuesta = await login({
                username,
                password
            });

            const token = respuesta?.token;
            const rol = respuesta?.rol;

            const rolesValidos = [
                "ADMIN",
                "GERENTE",
                "PRODUCCION",
                "VENTAS"
            ];

            // Validar token recibido
            if (
                typeof token !== "string" ||
                !token.trim() ||
                token === "undefined" ||
                token === "null"
            ) {
                setError("Respuesta de autenticación inválida.");
                return;
            }

            // Validar rol recibido
            if (!rolesValidos.includes(rol)) {
                setError("El usuario no tiene un rol válido.");
                return;
            }

            // Limpiar sesión anterior
            localStorage.removeItem("token");
            localStorage.removeItem("rol");
            localStorage.removeItem("username");
            localStorage.removeItem("nombre_completo");
            localStorage.removeItem("nombreCompleto");

            // Almacenar nueva sesión
            localStorage.setItem("token", token);
            localStorage.setItem("rol", rol);

            setPassword("");

            navigate("/dashboard", { replace: true });

        } catch (err) {
            const status = err.response?.status;

            if (status === 401 || status === 403) {
                setError("Usuario o contraseña incorrectos.");
            } else if (err.code === "ECONNABORTED") {
                setError("El servidor tardó demasiado en responder.");
            } else if (!err.response) {
                setError("No se pudo establecer conexión con el servidor.");
            } else if (status >= 500) {
                setError("Error interno del servidor. Intenta más tarde.");
            } else {
                setError("No se pudo iniciar sesión.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box
            sx={{
                minHeight: "100dvh",
                width: "100%",
                boxSizing: "border-box",

                display: "flex",
                flexDirection: "column",
                alignItems: "center",

                py: { xs: 3, sm: 5 },

                backgroundColor: LOGO_GREEN,

                backgroundImage: `
                    linear-gradient(
                        rgba(15, 23, 42, 0.75),
                        rgba(30, 86, 49, 0.85)
                    ),
                    url(https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=1920&auto=format&fit=crop)
                `,

                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat"
            }}
        >
            <Container
                component="main"
                maxWidth="xs"
                sx={{
                    my: "auto",
                    px: { xs: 2, sm: 3 }
                }}
            >
                <Paper
                    elevation={24}
                    sx={{
                        p: { xs: 2.5, sm: 4.5 },

                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",

                        width: "100%",
                        boxSizing: "border-box",

                        borderRadius: {
                            xs: "20px",
                            sm: "28px"
                        },

                        backgroundColor:
                            "rgba(255, 255, 255, 0.12)",

                        backdropFilter: "blur(16px)",
                        WebkitBackdropFilter: "blur(16px)",

                        border:
                            "1px solid rgba(255, 255, 255, 0.25)",

                        boxShadow:
                            "0px 25px 50px rgba(0, 0, 0, 0.4)",

                        color: "#ffffff"
                    }}
                >
                    {/* Logo corporativo */}

                    <Box
                        component="img"
                        src={Logo}
                        alt="Logo GASPRYMAR"
                        sx={{
                            height: { xs: 60, sm: 75 },
                            maxWidth: "100%",
                            width: "auto",
                            objectFit: "contain",
                            mb: 1.5,

                        }}
                    />

                    {/* Título */}

                    <Typography
                        component="h1"
                        variant="h4"
                        sx={{
                            fontWeight: 700,
                            mb: { xs: 2, sm: 3 },

                            fontSize: {
                                xs: "1.5rem",
                                sm: "2rem"
                            },

                            letterSpacing: "0.5px",
                            color: "#ffffff",
                            textAlign: "center"
                        }}
                    >
                        GASPRYMAR IMS
                    </Typography>

                    {/* Mensaje de error */}

                    {error && (
                        <Alert
                            severity="error"
                            sx={{
                                width: "100%",
                                mb: 2,
                                borderRadius: "12px",
                                fontSize: "0.85rem",

                                backgroundColor:
                                    "rgba(211, 47, 47, 0.9)",

                                color: "#ffffff"
                            }}
                        >
                            {error}
                        </Alert>
                    )}

                    {/* Formulario */}

                    <Box
                        component="form"
                        onSubmit={handleSubmit}
                        aria-busy={loading}
                        sx={{ width: "100%" }}
                    >
                        <TextField
                            margin="normal"
                            required
                            fullWidth
                            id="username"
                            name="username"
                            placeholder="Usuario"
                            autoComplete="username"
                            disabled={loading}
                            value={username}

                            onChange={(e) =>
                                setUsername(e.target.value)
                            }

                            slotProps={{
                                htmlInput: {
                                    "aria-label": "Usuario",
                                    autoCapitalize: "none",
                                    spellCheck: false
                                },

                                input: {
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <PersonIcon
                                                sx={iconStyles}
                                            />
                                        </InputAdornment>
                                    )
                                }
                            }}

                            sx={inputStyles}
                        />

                        <TextField
                            margin="normal"
                            required
                            fullWidth
                            id="password"
                            name="password"
                            placeholder="Contraseña"
                            type="password"
                            autoComplete="current-password"
                            disabled={loading}
                            value={password}

                            onChange={(e) =>
                                setPassword(e.target.value)
                            }

                            slotProps={{
                                htmlInput: {
                                    "aria-label": "Contraseña"
                                },

                                input: {
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <LockIcon
                                                sx={iconStyles}
                                            />
                                        </InputAdornment>
                                    )
                                }
                            }}

                            sx={inputStyles}
                        />

                        {/* Separador */}

                        <Divider
                            sx={{
                                my: 2.5,
                                color: "#ffffff",
                                fontSize: "0.85rem",
                                fontWeight: 700,
                                letterSpacing: "0.5px",

                                "&::before, &::after": {
                                    borderColor:
                                        "rgba(255, 255, 255, 0.3)"
                                }
                            }}
                        >
                            ACCEDER
                        </Divider>

                        {/* Botón de acceso */}

                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            disabled={loading}

                            sx={{
                                mt: 1,
                                mb: 1,
                                py: { xs: 1.5, sm: 2 },

                                fontWeight: 700,
                                fontSize: "0.95rem",
                                letterSpacing: "0.5px",

                                bgcolor: "#066024",
                                color: "#ffffff",

                                borderRadius: "50px",

                                boxShadow:
                                    "0px 8px 20px rgba(0, 0, 0, 0.2)",

                                transition:
                                    "all 0.2s ease-in-out",

                                "&:hover": {
                                    bgcolor:
                                        "rgba(255, 255, 255, 0.9)",

                                    color: LOGO_GREEN,

                                    boxShadow:
                                        "0px 10px 25px rgba(0, 0, 0, 0.3)",

                                    transform: "translateY(-1px)"
                                },

                                "&.Mui-disabled": {
                                    backgroundColor:
                                        "rgba(255, 255, 255, 0.2)",

                                    color: "#ffffff"
                                }
                            }}
                        >
                            {loading ? (
                                <CircularProgress
                                    size={24}
                                    aria-label="Iniciando sesión"
                                    sx={{ color: "#ffffff" }}
                                />
                            ) : (
                                "INICIAR SESIÓN"
                            )}
                        </Button>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
}