import {
    Box,
    Typography,
    Pagination,
    useMediaQuery
} from "@mui/material";

import { useTheme } from "@mui/material/styles";
import { LOGO_GREEN } from "../layouts/layoutConfig";

export default function TablePagination({ pagination }) {
    const theme = useTheme();

    const isMobile = useMediaQuery(
        theme.breakpoints.down("sm")
    );

    const {
        pagina,
        totalPaginas,
        totalRegistros,
        desde,
        hasta,
        cambiarPagina
    } = pagination;

    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: {
                    xs: "column",
                    md: "row"
                },
                justifyContent: "space-between",
                alignItems: "center",
                gap: 1.5,
                px: { xs: 1, sm: 2 },
                py: 2,
                backgroundColor: "#f8fafc",
                borderTop: "1px solid #e2e8f0"
            }}
        >
            <Typography
                variant="caption"
                sx={{
                    color: "#64748b",
                    fontWeight: 600,
                    textAlign: "center"
                }}
            >
                Mostrando {desde}–{hasta} de{" "}
                {totalRegistros} registros
            </Typography>

            {totalPaginas > 1 && (
                <Pagination
                    count={totalPaginas}
                    page={pagina}
                    onChange={(_, value) =>
                        cambiarPagina(value)
                    }
                    size={isMobile ? "small" : "medium"}
                    siblingCount={isMobile ? 0 : 1}
                    boundaryCount={1}
                    shape="rounded"
                    aria-label="Paginación de registros"
                    getItemAriaLabel={(type, page, selected) => {
                        switch (type) {
                            case "page":
                                return selected
                                    ? `Página ${page}, actual`
                                    : `Ir a la página ${page}`;
                            case "previous":
                                return "Página anterior";
                            case "next":
                                return "Página siguiente";
                            default:
                                return "Más páginas";
                        }
                    }}
                    sx={{
                        "& .MuiPaginationItem-root": {
                            fontWeight: 600,
                            color: "#475569"
                        },
                        "& .MuiPaginationItem-root.Mui-selected": {
                            backgroundColor: LOGO_GREEN,
                            color: "#ffffff",
                            "&:hover": {
                                backgroundColor: "#164225"
                            }
                        }
                    }}
                />
            )}
        </Box>
    );
}