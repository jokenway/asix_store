package com.Platinum.Asixstore.Config;

import com.auth0.jwt.JWT;
import com.auth0.jwt.exceptions.JWTVerificationException;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;

import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.HttpStatus.FORBIDDEN;
import static org.springframework.http.MediaType.APPLICATION_JSON_VALUE;

/**
 * Membaca access token dari header Authorization dan memasang user ke SecurityContext.
 *
 * Catatan perbaikan:
 *  - Hanya verifikasi token yang dibungkus try/catch. Sebelumnya seluruh filterChain ikut di dalam try,
 *    sehingga error apa pun dari controller berubah jadi 403 dan pesan exception internal ikut terkirim.
 *  - Refresh token (claim type=refresh) tidak boleh dipakai sebagai access token.
 *  - Path dibaca dari URI (getServletPath bisa kosong, mis. di MockMvc).
 */
public class CostumizeAuthorFilter extends OncePerRequestFilter {

    static String path(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String ctx = request.getContextPath();
        return ctx != null && !ctx.isEmpty() && uri.startsWith(ctx) ? uri.substring(ctx.length()) : uri;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain) throws ServletException, IOException {
        String path = path(request);
        String authHeader = request.getHeader(AUTHORIZATION);
        if (path.equalsIgnoreCase("/login") || path.equalsIgnoreCase("/refresh-token")
                || authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        UsernamePasswordAuthenticationToken auth;
        try {
            DecodedJWT jwt = JWT.require(JwtConfig.algorithm()).build().verify(authHeader.substring("Bearer ".length()));
            if (JwtConfig.TYPE_REFRESH.equals(jwt.getClaim(JwtConfig.CLAIM_TYPE).asString())) {
                throw new JWTVerificationException("Refresh token tidak bisa dipakai untuk mengakses API");
            }
            String[] roles = jwt.getClaim("roles").asArray(String.class);
            if (roles == null) throw new JWTVerificationException("Token tidak valid");
            Collection<SimpleGrantedAuthority> authorities = new ArrayList<>();
            for (String role : roles) authorities.add(new SimpleGrantedAuthority(role));
            auth = new UsernamePasswordAuthenticationToken(jwt.getSubject(), null, authorities);
        } catch (JWTVerificationException e) {
            // Pesan dari library JWT (mis. "The Token has expired on ...") aman dan dipakai frontend untuk refresh otomatis.
            response.setStatus(FORBIDDEN.value());
            response.setContentType(APPLICATION_JSON_VALUE);
            new ObjectMapper().writeValue(response.getOutputStream(), Collections.singletonMap("error_message", e.getMessage()));
            return;
        }
        SecurityContextHolder.getContext().setAuthentication(auth);
        filterChain.doFilter(request, response);
    }
}
