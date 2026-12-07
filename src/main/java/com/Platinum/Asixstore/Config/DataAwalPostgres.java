package com.Platinum.Asixstore.Config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.StreamUtils;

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
 * Mengisi database PostgreSQL yang masih kosong dengan data contoh yang sama seperti H2 (perintah INSERT di h2-init.sql).
 * Aman dijalankan beberapa server sekaligus, dan tidak melakukan apa pun bila database sudah berisi.
 */
@Component
@Profile("postgres")
public class DataAwalPostgres implements CommandLineRunner {
    private static final Pattern FOTO = Pattern.compile("FILE_READ\\('classpath:([^']+)'\\)");

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;

    public DataAwalPostgres(JdbcTemplate jdbc, PlatformTransactionManager tm) {
        this.jdbc = jdbc;
        this.tx = new TransactionTemplate(tm);
        // Kunci development ada di kode publik, jadi tidak boleh dipakai di sini. Semua server memakai kunci yang sama dari database.
        if (!JwtConfig.adaDiEnv()) {
            byte[] acak = new byte[48];
            new SecureRandom().nextBytes(acak);
            jdbc.update("INSERT INTO kunci_jwt (id, nilai) VALUES (1, ?) ON CONFLICT DO NOTHING", Base64.getEncoder().encodeToString(acak));
            JwtConfig.pakai(jdbc.queryForObject("SELECT nilai FROM kunci_jwt WHERE id = 1", String.class));
        }
    }

    @Override
    public void run(String... args) {
        if (sudahTerisi()) return;
        tx.executeWithoutResult(s -> {
            jdbc.execute("SELECT pg_advisory_xact_lock(727274)");
            if (!sudahTerisi()) isi();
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
