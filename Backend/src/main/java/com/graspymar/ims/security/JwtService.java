package com.graspymar.ims.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtParser;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Date;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final JwtParser jwtParser;
    private final long expiration;

    public JwtService(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration}") long expiration
    ) {
        if (expiration <= 0) {
            throw new IllegalArgumentException(
                    "La expiración JWT debe ser mayor que cero"
            );
        }

        byte[] keyBytes = Decoders.BASE64.decode(secret);

        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.expiration = expiration;

        this.jwtParser = Jwts.parser()
                .verifyWith(signingKey)
                .build();
    }

    // GENERAR TOKEN
    public String generateToken(UserDetails userDetails) {

        long ahora = System.currentTimeMillis();

        return Jwts.builder()
                .subject(userDetails.getUsername())
                .issuedAt(new Date(ahora))
                .expiration(new Date(ahora + expiration))
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();
    }

    // EXTRAER USUARIO
    public String extractUsername(String token) {
        return extractAllClaims(token).getSubject();
    }

    // VALIDAR TOKEN
    public boolean isTokenValid(
            String token,
            UserDetails userDetails
    ) {
        Claims claims = extractAllClaims(token);

        String username = claims.getSubject();
        Date fechaExpiracion = claims.getExpiration();

        return userDetails.getUsername().equals(username)
                && fechaExpiracion != null
                && fechaExpiracion.after(new Date());
    }

    // VERIFICAR FIRMA Y EXTRAER CLAIMS
    private Claims extractAllClaims(String token) {
        return jwtParser
                .parseSignedClaims(token)
                .getPayload();
    }

    // COMPROBAR EXPIRACIÓN
    public boolean isTokenExpired(String token) {
        try {
            Date fechaExpiracion =
                    extractAllClaims(token).getExpiration();

            return fechaExpiracion == null
                    || !fechaExpiracion.after(new Date());

        } catch (ExpiredJwtException e) {
            return true;
        }
    }
}