package com.graspymar.ims.controller;

import com.graspymar.ims.dto.ControlMaquinariaRequestDTO;
import com.graspymar.ims.dto.ControlMaquinariaResponseDTO;
import com.graspymar.ims.service.ControlMaquinariaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/control_maquinaria")
@RequiredArgsConstructor
public class ControlMaquinariaController {

    private final ControlMaquinariaService controlMaquinariaService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','GERENTE','PRODUCCION')")
    public ControlMaquinariaResponseDTO crear(
            @Valid @RequestBody ControlMaquinariaRequestDTO dto) {
        return controlMaquinariaService.crear(dto);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','GERENTE','PRODUCCION')")
    public List<ControlMaquinariaResponseDTO> listar() {
        return controlMaquinariaService.listar();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','GERENTE','PRODUCCION')")
    public ControlMaquinariaResponseDTO buscarPorId(
            @PathVariable Long id) {
        return controlMaquinariaService.buscarPorId(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ControlMaquinariaResponseDTO actualizar(
            @PathVariable Long id,
            @Valid @RequestBody ControlMaquinariaRequestDTO dto) {
        return controlMaquinariaService.actualizar(id, dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void eliminar(
            @PathVariable Long id) {
        controlMaquinariaService.eliminar(id);
    }
}
