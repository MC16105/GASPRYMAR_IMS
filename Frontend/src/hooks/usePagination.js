import { useState, useEffect } from "react";

export default function usePagination(
    registros = [],
    registrosPorPagina = 10
) {
    const [pagina, setPagina] = useState(1);

    const totalRegistros = registros.length;

    const totalPaginas = Math.max(
        1,
        Math.ceil(totalRegistros / registrosPorPagina)
    );

    const paginaActual = Math.min(pagina, totalPaginas);

    const inicio = (paginaActual - 1) * registrosPorPagina;

    const fin = Math.min(
        inicio + registrosPorPagina,
        totalRegistros
    );

    const registrosPaginados = registros.slice(inicio, fin);

    useEffect(() => {
        setPagina((prev) => Math.min(prev, totalPaginas));
    }, [totalPaginas]);

    const cambiarPagina = (nuevaPagina) => {
        setPagina(
            Math.max(1, Math.min(nuevaPagina, totalPaginas))
        );
    };

    const reiniciarPagina = () => {
        setPagina(1);
    };

    return {
        pagina: paginaActual,
        totalPaginas,
        totalRegistros,
        registrosPorPagina,
        registrosPaginados,
        desde: totalRegistros === 0 ? 0 : inicio + 1,
        hasta: fin,
        cambiarPagina,
        reiniciarPagina
    };
}