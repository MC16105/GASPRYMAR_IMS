package com.graspymar.ims.controller;

import com.graspymar.ims.dto.VentaRequestDTO;
import com.graspymar.ims.dto.VentaResponseDTO;
import com.graspymar.ims.service.VentaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/ventas")
@RequiredArgsConstructor
public class VentaController {

    private final VentaService ventaService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','GERENTE','VENTAS')")
    public VentaResponseDTO crear(
            @Valid @RequestBody VentaRequestDTO dto) {
        return ventaService.crear(dto);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','GERENTE','VENTAS')")
    public List<VentaResponseDTO> listar() {
        return ventaService.listar();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','GERENTE','VENTAS')")
    public VentaResponseDTO buscarPorId(
            @PathVariable Long id) {
        return ventaService.buscarPorId(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public VentaResponseDTO actualizar(
            @PathVariable Long id,
            @Valid @RequestBody VentaRequestDTO dto) {
        return ventaService.actualizar(id, dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void eliminar(
            @PathVariable Long id) {
        ventaService.eliminar(id);
    }
}