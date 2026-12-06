package com.Platinum.Asixstore.Controller;

import com.Platinum.Asixstore.Dto.BuyerDto;
import com.Platinum.Asixstore.Dto.UserDto;
import com.Platinum.Asixstore.Entity.Role;
import com.Platinum.Asixstore.Entity.User;
import com.Platinum.Asixstore.Repository.UserRepo;
import com.Platinum.Asixstore.Service.UserService;
import com.Platinum.Asixstore.Service.impl.UserLoginServiceImpl;
import com.auth0.jwt.JWT;
import com.auth0.jwt.JWTVerifier;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.transaction.Transactional;
import java.io.IOException;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.HttpStatus.FORBIDDEN;
import static org.springframework.http.MediaType.APPLICATION_JSON_VALUE;

@RestController
@Transactional
public class UserController {
    @Autowired
    UserService userService;
    @Autowired
    UserLoginServiceImpl userLoginService;
    @Autowired
    UserRepo userRepo;




    public Authentication authentication() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth;
    }

    @GetMapping("/user/display") // view all user
    public ResponseEntity<?> display_user() {
        // Dinonaktifkan: membocorkan email, alamat, dan telepon semua user. Tidak dipakai frontend.
        return new ResponseEntity<>("Daftar user tidak tersedia", HttpStatus.FORBIDDEN);
    }

    @PutMapping("/user/update/{userId}") // update user
    public ResponseEntity<?> update_user(@PathVariable("userId") int userId, @RequestParam("img") MultipartFile fileUpload, UserDto userDto) throws IOException {

        User userToken = userRepo.findById(userId);

        if (userToken.getEmail().equalsIgnoreCase(authentication().getPrincipal().toString())) {
            userDto.setImg(fileUpload);
            userService.update_user(userId, userDto);
            userService.display_userId(userId);

            return new ResponseEntity<>("Update Profile Berhasil", HttpStatus.ACCEPTED);
        } else {
            return new ResponseEntity<>("blok", HttpStatus.BAD_GATEWAY);
        }

    }

    @PutMapping("/user/update-role/{userId}")
    public ResponseEntity<?> update_role(@PathVariable("userId") int userId, UserDto userDto) throws IOException {

        User userToken = userRepo.findById(userId);

        if (userToken.getEmail().equalsIgnoreCase(authentication().getPrincipal().toString())) {
            userService.update_role(userId);
            userService.display_userId(userId);
            return new ResponseEntity<>("Update Seller telah berhasil,\nAnda bisa menjual barang", HttpStatus.ACCEPTED);
        } else {
            return new ResponseEntity<>("baka mitaii", HttpStatus.BAD_GATEWAY);
        }

    }

    @GetMapping("/user/display/{email}") // view user by email
    public ResponseEntity<?> user_display_byEmail(@PathVariable String email) {
        // Profil (alamat, telepon) hanya boleh dilihat pemiliknya sendiri.
        if (!email.equalsIgnoreCase(String.valueOf(authentication().getPrincipal()))) {
            return new ResponseEntity<>("Kamu hanya bisa melihat profilmu sendiri", HttpStatus.FORBIDDEN);
        }
        if (userService.display_userEmail(email) != null) {
            User users = userService.display_userEmail(email);
            return new ResponseEntity<>(users, HttpStatus.ACCEPTED);
        } else {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
    }

    @PostMapping("/Buyer/registrasi") //register
    public ResponseEntity<?> submit_user_buyer(@RequestBody BuyerDto buyerDto) {
        String nama = buyerDto.getNama() == null ? "" : buyerDto.getNama().trim();
        String email = buyerDto.getEmail() == null ? "" : buyerDto.getEmail().trim();
        String password = buyerDto.getPassword() == null ? "" : buyerDto.getPassword();
        if (nama.length() < 2) return new ResponseEntity<>("Nama minimal 2 karakter", HttpStatus.BAD_REQUEST);
        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) return new ResponseEntity<>("Email tidak valid", HttpStatus.BAD_REQUEST);
        if (password.length() < 6) return new ResponseEntity<>("Password minimal 6 karakter", HttpStatus.BAD_REQUEST);
        buyerDto.setNama(nama);
        buyerDto.setEmail(email);

        User userLogin = userLoginService.findByUsername(email);
        if (userLogin != null) {
            // Jangan kirim data akun yang sudah ada (dulu alamat dan telepon ikut terkirim).
            return new ResponseEntity<>("Email sudah terdaftar", HttpStatus.BAD_REQUEST);
        } else {
            userLoginService.saveUserBuyer(buyerDto);
            return new ResponseEntity<>("Registrasi Berhasil", HttpStatus.CREATED);
        }
    }

    @GetMapping("/refresh-token")
    public void refreshTokenController(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String authorizationHeader = request.getHeader(AUTHORIZATION);
        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {

            try {
                String refresh_token = authorizationHeader.substring("Bearer ".length());
                Algorithm algorithm = com.Platinum.Asixstore.Config.JwtConfig.algorithm();
                JWTVerifier jwtVerifier = JWT.require(algorithm).build();
                DecodedJWT decodedJWT = jwtVerifier.verify(refresh_token);
                // Hanya refresh token (bukan access token) yang boleh dipakai di sini.
                if (!com.Platinum.Asixstore.Config.JwtConfig.TYPE_REFRESH.equals(decodedJWT.getClaim(com.Platinum.Asixstore.Config.JwtConfig.CLAIM_TYPE).asString())) {
                    throw new com.auth0.jwt.exceptions.JWTVerificationException("Bukan refresh token");
                }
                String usernameDecode = decodedJWT.getSubject();
                User userLogin = userLoginService.findByUsername(usernameDecode);
                String accessToken = JWT.create()
                        .withSubject(userLogin.getEmail())
                        .withExpiresAt(new Date(System.currentTimeMillis() + 24 * 6 * 10 * 60 * 1000))
                        .withIssuer(request.getRequestURL().toString())
                        .withClaim("roles", userLogin.getRoles().stream().map(Role::getRoleName).collect(Collectors.toList()))
                        .sign(algorithm);

                Map<String, String> map = new HashMap<>();
                map.put("access_token", accessToken);
                map.put("refresh_token", refresh_token);
                response.setContentType(APPLICATION_JSON_VALUE);
                new ObjectMapper().writeValue(response.getOutputStream(), map);
            } catch (Exception e) {
                response.setHeader("error", e.getMessage());
                response.setStatus(FORBIDDEN.value());

                Map<String, String> errorMap = new HashMap<>();
                errorMap.put("error_message", e.getMessage());
                response.setContentType(APPLICATION_JSON_VALUE);
                new ObjectMapper().writeValue(response.getOutputStream(), errorMap);
            }

        } else {
            response.setStatus(FORBIDDEN.value());
            response.setContentType(APPLICATION_JSON_VALUE);
            new ObjectMapper().writeValue(response.getOutputStream(), java.util.Collections.singletonMap("error_message", "Refresh token tidak ada"));
        }
    }

}
