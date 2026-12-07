package com.Platinum.Asixstore.Config;

import com.auth0.jwt.algorithms.Algorithm;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

/**
 * Kunci untuk menandatangani token JWT.
 * Di server WAJIB diisi lewat environment variable JWT_SECRET, kecuali dengan PostgreSQL:
 * di sana kunci acak dibuat otomatis dan disimpan di database (lihat DataAwalPostgres).
 * Tanpa variabel itu, dipakai kunci khusus development lokal (jangan dipakai di produksi).
 */
public final class JwtConfig {
    private static final Logger log = LogManager.getLogger(JwtConfig.class);
    private static final String DEV_SECRET = "asix-dev-only-secret-ganti-di-produksi";
    private static volatile Algorithm algorithm;
    /** Claim penanda jenis token; refresh token diberi nilai "refresh". */
    public static final String CLAIM_TYPE = "type";
    public static final String TYPE_REFRESH = "refresh";

    static {
        String secret = System.getenv("JWT_SECRET");
        if (!adaDiEnv()) {
            log.warn("JWT_SECRET tidak diset (atau < 16 karakter). Memakai kunci development lokal.");
            secret = DEV_SECRET;
        }
        algorithm = Algorithm.HMAC512(secret.getBytes());
    }

    private JwtConfig() {}

    public static Algorithm algorithm() {
        return algorithm;
    }

    static boolean adaDiEnv() {
        String secret = System.getenv("JWT_SECRET");
        return secret != null && secret.trim().length() >= 16;
    }

    /** Dipanggil saat aplikasi menyala, sebelum server menerima request. */
    static void pakai(String secret) {
        algorithm = Algorithm.HMAC512(secret.getBytes());
    }
}
