package com.graspymar.ims.exception;

import jakarta.persistence.EntityNotFoundException;
import lombok.extern.slf4j.Slf4j;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AccountStatusException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.ErrorResponse;

import java.time.LocalDateTime;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    // REGISTRO NO ENCONTRADO (404)
    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<ErrorResponseDTO> handleNotFound(
            EntityNotFoundException ex
    ) {
        return construirRespuesta(
                HttpStatus.NOT_FOUND,
                "Not Found",
                ex.getMessage()
        );
    }

    // REGLAS DE NEGOCIO (400)
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponseDTO> handleIllegalArgument(
            IllegalArgumentException ex
    ) {
        return construirRespuesta(
                HttpStatus.BAD_REQUEST,
                "Bad Request",
                ex.getMessage()
        );
    }

    // VALIDACIONES @Valid (400)
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponseDTO> handleValidation(
            MethodArgumentNotValidException ex
    ) {
        String mensaje = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .findFirst()
                .map(error -> error.getDefaultMessage())
                .orElse("Error de validación");

        return construirRespuesta(
                HttpStatus.BAD_REQUEST,
                "Validation Error",
                mensaje
        );
    }

    // JSON INCORRECTO (400)
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponseDTO> handleInvalidJson(
            HttpMessageNotReadableException ex
    ) {
        return construirRespuesta(
                HttpStatus.BAD_REQUEST,
                "Bad Request",
                "El formato de los datos enviados no es válido"
        );
    }

    // AUTENTICACIÓN FALLIDA (401)
    @ExceptionHandler({
            BadCredentialsException.class,
            UsernameNotFoundException.class,
            AccountStatusException.class
    })
    public ResponseEntity<ErrorResponseDTO> handleAuthentication(
            Exception ex
    ) {
        return construirRespuesta(
                HttpStatus.UNAUTHORIZED,
                "Unauthorized",
                "Usuario o contraseña incorrectos"
        );
    }

    // ACCESO DENEGADO (403)
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponseDTO> handleAccessDenied(
            AccessDeniedException ex
    ) {
        return construirRespuesta(
                HttpStatus.FORBIDDEN,
                "Forbidden",
                "No tienes permisos para realizar esta acción"
        );
    }

    // CONFLICTOS DE INTEGRIDAD (409)
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponseDTO> handleDataIntegrity(
            DataIntegrityViolationException ex
    ) {
        log.warn("Conflicto de integridad en la base de datos");

        return construirRespuesta(
                HttpStatus.CONFLICT,
                "Conflict",
                "La operación entra en conflicto con los datos existentes"
        );
    }

    // ERRORES INESPERADOS
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponseDTO> handleGeneral(
            Exception ex
    ) {
        // Respetar los códigos HTTP propios de Spring MVC
        if (ex instanceof ErrorResponse errorResponse
                && !errorResponse.getStatusCode().is5xxServerError()) {

            HttpStatus status = HttpStatus.resolve(
                    errorResponse.getStatusCode().value()
            );

            if (status != null) {
                return construirRespuesta(
                        status,
                        status.getReasonPhrase(),
                        "No se pudo procesar la solicitud"
                );
            }
        }

        log.error("Error interno no controlado: {}",
                ex.getClass().getName());

        return construirRespuesta(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Internal Server Error",
                "Ocurrió un error interno en el servidor"
        );
    }

    // CONSTRUCTOR CENTRALIZADO DE RESPUESTAS
    private ResponseEntity<ErrorResponseDTO> construirRespuesta(
            HttpStatus status,
            String error,
            String mensaje
    ) {
        ErrorResponseDTO response = ErrorResponseDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(status.value())
                .error(error)
                .message(mensaje)
                .build();

        return ResponseEntity.status(status).body(response);
    }
}