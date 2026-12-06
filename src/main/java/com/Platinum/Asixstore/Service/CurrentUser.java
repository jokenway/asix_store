package com.Platinum.Asixstore.Service;

import com.Platinum.Asixstore.Entity.User;
import com.Platinum.Asixstore.Repository.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Mengambil user yang sedang login dari token JWT. */
@Component
public class CurrentUser {
    @Autowired
    UserRepo userRepo;

    public User get() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        Object principal = auth == null ? null : auth.getPrincipal();
        if (principal == null || "anonymousUser".equals(principal.toString())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Masuk dulu untuk melanjutkan.");
        }
        User user = userRepo.findByEmail(principal.toString());
        if (user == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Akun tidak ditemukan.");
        return user;
    }

    public boolean hasRole(User user, String role) {
        return user.getRoles() != null && user.getRoles().stream().anyMatch(r -> role.equalsIgnoreCase(r.getRoleName()));
    }

    public User buyer() {
        User user = get();
        if (!hasRole(user, "BUYER")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Fitur ini hanya untuk akun pembeli.");
        }
        return user;
    }

    public User seller() {
        User user = get();
        if (!hasRole(user, "SELLER")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Fitur ini hanya untuk akun penjual.");
        }
        return user;
    }
}
