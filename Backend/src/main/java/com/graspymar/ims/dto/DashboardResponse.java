package com.graspymar.ims.dto;

public record DashboardResponse(
        long insumos,
        long proveedores,
        long clientes,
        long estanques,
        long vehiculos,
        long maquinarias,
        long productos
) {
}