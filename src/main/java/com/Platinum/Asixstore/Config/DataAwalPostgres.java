package com.Platinum.Asixstore.Config;

import org.springframework.context.annotation.Profile;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionException;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.StreamUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Menyiapkan database saat request pertama, bukan saat aplikasi menyala: database Neon yang tidur bisa lama bangun,
 * dan Vercel menghentikan server yang belum membuka port dalam 25 detik.
 * Membuat tabel, kunci login, lalu mengisi database PostgreSQL yang masih kosong dengan data contoh yang sama seperti H2 (perintah INSERT di h2-init.sql).
 * Aman dijalankan beberapa server sekaligus, dan tidak melakukan apa pun bila database sudah berisi.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@Profile("postgres")
public class DataAwalPostgres extends OncePerRequestFilter {
    private static final Pattern FOTO = Pattern.compile("FILE_READ\\('classpath:([^']+)'\\)");

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private volatile boolean siap;

    public DataAwalPostgres(JdbcTemplate jdbc, PlatformTransactionManager tm) {
        this.jdbc = jdbc;
        this.tx = new TransactionTemplate(tm);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        try {
            siapkan();
        } catch (DataAccessException | TransactionException e) {
            logger.error("Database belum siap", e);
            res.sendError(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            return;
        }
        chain.doFilter(req, res);
    }

    private void siapkan() {
        if (siap) return;
        synchronized (this) {
            if (siap) return;
            jdbc.execute(new String(baca("schema-postgres.sql"), StandardCharsets.UTF_8));
            // Database yang sudah terisi tidak tersentuh skrip di atas, jadi perubahan skema
            // menyusul lewat berkas migrasi yang aman dijalankan berulang.
            jdbc.execute(new String(baca("migrasi-postgres.sql"), StandardCharsets.UTF_8));
            // Kunci development ada di kode publik, jadi tidak boleh dipakai di sini. Semua server memakai kunci yang sama dari database.
            if (!JwtConfig.adaDiEnv()) {
                byte[] acak = new byte[48];
                new SecureRandom().nextBytes(acak);
                jdbc.update("INSERT INTO kunci_jwt (id, nilai) VALUES (1, ?) ON CONFLICT DO NOTHING", Base64.getEncoder().encodeToString(acak));
                JwtConfig.pakai(jdbc.queryForObject("SELECT nilai FROM kunci_jwt WHERE id = 1", String.class));
            }
            if (!sudahTerisi()) {
                tx.executeWithoutResult(s -> {
                    jdbc.execute("SELECT pg_advisory_xact_lock(727274)");
                    if (!sudahTerisi()) isi();
                });
            }
            gantiFotoCapo();
            siap = true;
        }
    }

    /** 2026-12-08: foto dua capo contoh diganti, satu kali saja, di database yang sudah terisi. */
    private void gantiFotoCapo() {
        tx.executeWithoutResult(s -> {
            if (jdbc.update("INSERT INTO migrasi_data (nama) VALUES ('2026-12-08-foto-capo') ON CONFLICT DO NOTHING") == 0) return;
            String sql = "UPDATE barang_table SET barang_img = ? WHERE nama_barang = ? AND user_id = (SELECT user_id FROM user_tabel WHERE email = ?)";
            jdbc.update(sql, baca("seed/capo-kyser-hitam.jpg"), "Capo Kyser Quick-Change Hitam", "penjual@asix.test");
            jdbc.update(sql, baca("seed/capo-alice-emas.jpg"), "Capo Alice A007D Emas", "rina@asix.test");
        });
    }

    private boolean sudahTerisi() {
        return Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM role_tabel)", Boolean.class));
    }

    private void isi() {
        List<String> perintah = new ArrayList<>();
        ScriptUtils.splitSqlScript(new String(baca("h2-init.sql"), StandardCharsets.UTF_8), ";", perintah);
        for (String sql : perintah) {
            if (!sql.startsWith("INSERT")) continue;
            Matcher m = FOTO.matcher(sql);
            if (m.find()) {
                byte[] foto = baca(m.group(1));
                jdbc.update(m.replaceFirst("?"), (Object) foto);
            } else {
                jdbc.update(sql);
            }
        }
        // Nomor telepon contoh bisa saja milik orang sungguhan; jangan tampilkan tombol WhatsApp ke nomor itu.
        jdbc.update("UPDATE user_tabel SET no_telepon = 0");
        // Password akun contoh tertulis di kode publik. Kunci akun penjual supaya barang contoh tidak bisa diubah sembarang orang.
        if (!"true".equals(System.getenv("PENJUAL_CONTOH_TERBUKA"))) {
            jdbc.update("UPDATE user_tabel SET password = 'terkunci' WHERE email IN ('penjual@asix.test', 'rina@asix.test')");
        }
    }

    private static byte[] baca(String path) {
        try (InputStream in = new ClassPathResource(path).getInputStream()) {
            return StreamUtils.copyToByteArray(in);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
