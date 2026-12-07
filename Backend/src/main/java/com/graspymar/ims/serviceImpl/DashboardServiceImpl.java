package com.graspymar.ims.serviceImpl;

import com.graspymar.ims.dto.DashboardResponse;
import com.graspymar.ims.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private final JdbcTemplate jdbcTemplate;

    @Override
    @Transactional(readOnly = true)
    public DashboardResponse obtenerResumen() {

        String sql = """
                SELECT
                    (SELECT COUNT(*) FROM insumo
                        WHERE activo = true) AS insumos,

                    (SELECT COUNT(*) FROM proveedor
                        WHERE activo = true) AS proveedores,

                    (SELECT COUNT(*) FROM clientes
                        WHERE activo = true) AS clientes,

                    (SELECT COUNT(*) FROM estanques
                        WHERE activo = true) AS estanques,

                    (SELECT COUNT(*) FROM vehiculo
                        WHERE activo = true) AS vehiculos,

                    (SELECT COUNT(*) FROM maquinarias
                        WHERE activo = true) AS maquinarias,

                    (SELECT COUNT(*) FROM productos
                        WHERE activo = true) AS productos
                """;

        return jdbcTemplate.queryForObject(
                sql,
                (rs, rowNum) -> new DashboardResponse(
                        rs.getLong("insumos"),
                        rs.getLong("proveedores"),
                        rs.getLong("clientes"),
                        rs.getLong("estanques"),
                        rs.getLong("vehiculos"),
                        rs.getLong("maquinarias"),
                        rs.getLong("productos")
                )
        );
    }
}
