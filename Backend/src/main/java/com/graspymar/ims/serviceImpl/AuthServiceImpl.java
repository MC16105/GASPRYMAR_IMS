package com.graspymar.ims.serviceImpl;

import com.graspymar.ims.dto.LoginRequest;
import com.graspymar.ims.dto.LoginResponse;
import com.graspymar.ims.service.AuthService;
import com.graspymar.ims.security.JwtService;

import lombok.RequiredArgsConstructor;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    @Override
    public LoginResponse login(LoginRequest request) {

        Authentication authentication =
                authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                                request.getUsername(),
                                request.getPassword()
                        )
                );

        UserDetails userDetails =
                (UserDetails) authentication.getPrincipal();

        String rol = authentication.getAuthorities()
                .stream()
                .map(GrantedAuthority::getAuthority)
                .filter(authority -> authority.startsWith("ROLE_"))
                .map(authority -> authority.substring(5))
                .filter(authority ->
                        authority.equals("ADMIN") ||
                                authority.equals("GERENTE") ||
                                authority.equals("PRODUCCION") ||
                                authority.equals("VENTAS")
                )
                .findFirst()
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "El usuario no tiene un rol válido."
                        )
                );

        String token = jwtService.generateToken(userDetails);

        return new LoginResponse(token, rol);
    }
}