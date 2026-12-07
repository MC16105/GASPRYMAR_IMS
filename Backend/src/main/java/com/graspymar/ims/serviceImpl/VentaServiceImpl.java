package com.graspymar.ims.serviceImpl;

import com.graspymar.ims.dto.DetalleVentaRequestDTO;
import com.graspymar.ims.dto.DetalleVentaResponseDTO;
import com.graspymar.ims.dto.VentaRequestDTO;
import com.graspymar.ims.dto.VentaResponseDTO;

import com.graspymar.ims.entity.Cliente;
import com.graspymar.ims.entity.DetalleVenta;
import com.graspymar.ims.entity.Producto;
import com.graspymar.ims.entity.Venta;

import com.graspymar.ims.repository.ClienteRepository;
import com.graspymar.ims.repository.ProductoRepository;
import com.graspymar.ims.repository.VentaRepository;

import com.graspymar.ims.service.VentaService;

import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class VentaServiceImpl implements VentaService {

    private final VentaRepository ventaRepository;
    private final ClienteRepository clienteRepository;
    private final ProductoRepository productoRepository;

    // =====================================================
    // CREAR VENTA
    // =====================================================

    @Override
    @Transactional
    public VentaResponseDTO crear(VentaRequestDTO dto) {

        Cliente cliente = clienteRepository.findById(dto.getClienteId())
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Cliente no encontrado."
                        )
                );

        if (!Boolean.TRUE.equals(cliente.getActivo())) {
            throw new IllegalArgumentException(
                    "No se puede registrar la venta porque el cliente está inactivo."
            );
        }

        if (dto.getDetalles() == null || dto.getDetalles().isEmpty()) {
            throw new IllegalArgumentException(
                    "La venta debe tener al menos un detalle."
            );
        }

        Venta venta = Venta.builder()
                .cliente(cliente)
                .fecha(dto.getFecha())
                .documentoFiscal(dto.getDocumentoFiscal())
                .observaciones(dto.getObservaciones())
                .build();

        BigDecimal total = BigDecimal.ZERO;

        for (DetalleVentaRequestDTO detalleDTO : dto.getDetalles()) {

            Producto producto = productoRepository.findById(
                            detalleDTO.getProductoId()
                    )
                    .orElseThrow(() ->
                            new EntityNotFoundException(
                                    "Producto no encontrado."
                            )
                    );

            if (!Boolean.TRUE.equals(producto.getActivo())) {
                throw new IllegalArgumentException(
                        "No se puede vender el producto '" +
                                producto.getNombre() +
                                "' porque está inactivo."
                );
            }

            if (detalleDTO.getCantidad() == null ||
                    detalleDTO.getCantidad().compareTo(BigDecimal.ZERO) <= 0) {

                throw new IllegalArgumentException(
                        "La cantidad del producto '" +
                                producto.getNombre() +
                                "' debe ser mayor que cero."
                );
            }

            if (detalleDTO.getPrecioUnitario() == null ||
                    detalleDTO.getPrecioUnitario().compareTo(BigDecimal.ZERO) < 0) {

                throw new IllegalArgumentException(
                        "El precio unitario del producto '" +
                                producto.getNombre() +
                                "' no puede ser negativo."
                );
            }

            if (producto.getStockActual()
                    .compareTo(detalleDTO.getCantidad()) < 0) {

                throw new IllegalArgumentException(
                        "Stock insuficiente para el producto: " +
                                producto.getNombre()
                );
            }

            BigDecimal subtotal = detalleDTO.getPrecioUnitario()
                    .multiply(detalleDTO.getCantidad());

            DetalleVenta detalle = DetalleVenta.builder()
                    .venta(venta)
                    .producto(producto)
                    .cantidad(detalleDTO.getCantidad())
                    .precioUnitario(detalleDTO.getPrecioUnitario())
                    .subtotal(subtotal)
                    .build();

            venta.getDetalles().add(detalle);

            total = total.add(subtotal);

            producto.setStockActual(
                    producto.getStockActual()
                            .subtract(detalleDTO.getCantidad())
            );

            productoRepository.save(producto);
        }

        venta.setMontoTotal(total);

        Venta ventaGuardada = ventaRepository.save(venta);

        return toResponse(ventaGuardada);
    }

    // =====================================================
    // LISTAR VENTAS ACTIVAS
    // =====================================================

    @Override
    @Transactional
    public List<VentaResponseDTO> listar() {

        return ventaRepository.findByActivoTrue()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // =====================================================
    // BUSCAR VENTA POR ID
    // =====================================================

    @Override
    @Transactional
    public VentaResponseDTO buscarPorId(Long id) {

        Venta venta = ventaRepository.findById(id)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Venta no encontrada."
                        )
                );

        if (!Boolean.TRUE.equals(venta.getActivo())) {
            throw new EntityNotFoundException(
                    "La venta no se encuentra activa."
            );
        }

        return toResponse(venta);
    }

    // =====================================================
    // ACTUALIZAR VENTA
    // =====================================================

    @Override
    @Transactional
    public VentaResponseDTO actualizar(Long id, VentaRequestDTO dto) {

        throw new UnsupportedOperationException(
                "Actualizar ventas aún no implementado."
        );
    }

    // =====================================================
    // ELIMINAR VENTA Y RESTITUIR STOCK
    // =====================================================

    @Override
    @Transactional
    public void eliminar(Long id) {

        Venta venta = ventaRepository.findById(id)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Venta no encontrada."
                        )
                );

        // Evitar anular nuevamente una venta inactiva
        if (!Boolean.TRUE.equals(venta.getActivo())) {
            throw new IllegalArgumentException(
                    "La venta ya se encuentra inactiva."
            );
        }

        // Restituir las cantidades vendidas al inventario
        for (DetalleVenta detalle : venta.getDetalles()) {

            Producto producto = detalle.getProducto();

            producto.setStockActual(
                    producto.getStockActual()
                            .add(detalle.getCantidad())
            );

            productoRepository.save(producto);
        }

        // Eliminación lógica de la venta
        venta.setActivo(false);

        ventaRepository.save(venta);
    }

    // =====================================================
    // CONVERTIR ENTIDAD A RESPONSE DTO
    // =====================================================

    private VentaResponseDTO toResponse(Venta venta) {

        List<DetalleVentaResponseDTO> detalles = venta.getDetalles()
                .stream()
                .map(detalle ->
                        DetalleVentaResponseDTO.builder()
                                .id(detalle.getId())
                                .productoId(
                                        detalle.getProducto().getId()
                                )
                                .nombreProducto(
                                        detalle.getProducto().getNombre()
                                )
                                .cantidad(detalle.getCantidad())
                                .precioUnitario(
                                        detalle.getPrecioUnitario()
                                )
                                .subtotal(detalle.getSubtotal())
                                .build()
                )
                .toList();

        return VentaResponseDTO.builder()
                .id(venta.getId())
                .cliente(
                        venta.getCliente().getNombreRazonSocial()
                )
                .fecha(venta.getFecha())
                .documentoFiscal(venta.getDocumentoFiscal())
                .montoTotal(venta.getMontoTotal())
                .observaciones(venta.getObservaciones())
                .detalles(detalles)
                .build();
    }
}