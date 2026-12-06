export const limpiarSesion = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("rol");
    localStorage.removeItem("username");
    localStorage.removeItem("nombreCompleto");
    localStorage.removeItem("nombre_completo");
};