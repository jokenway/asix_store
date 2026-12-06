package com.Platinum.Asixstore;

import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Base64;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/** Pengujian keamanan: autentikasi, token, kebocoran data, dan akses ke data milik orang lain. */
class SecurityTest extends ApiTestBase {

    // ---------- Autentikasi dan token ----------

    @Test
    @DisplayName("Endpoint terlindungi menolak request tanpa token")
    void tanpaToken() throws Exception {
        assertEquals(403, status(call(get("/keranjang"), null)));
        assertEquals(403, status(call(get("/pesanan"), null)));
        assertEquals(403, status(call(get("/penawaran/saya"), null)));
    }

    @Test
    @DisplayName("Login dengan password salah atau email tak terdaftar ditolak tanpa membocorkan detail")
    void loginSalah() throws Exception {
        MvcResult salah = callJson(post("/login"), null, "{\"email\":\"" + PEMBELI + "\",\"password\":\"salah\"}");
        MvcResult takAda = callJson(post("/login"), null, "{\"email\":\"tidakada@asix.test\",\"password\":\"x\"}");
        assertTrue(status(salah) == 401 || status(salah) == 403);
        assertTrue(status(takAda) == 401 || status(takAda) == 403);
        assertFalse(body(takAda).contains("Exception"), "pesan error internal bocor: " + body(takAda));
    }

    @Test
    @DisplayName("Token tanpa tanda tangan (alg none) ditolak")
    void tokenAlgNone() throws Exception {
        Base64.Encoder e = Base64.getUrlEncoder().withoutPadding();
        String token = e.encodeToString("{\"alg\":\"none\",\"typ\":\"JWT\"}".getBytes()) + "."
                + e.encodeToString("{\"sub\":\"penjual@asix.test\",\"roles\":[\"SELLER\"]}".getBytes()) + ".";
        assertEquals(403, status(call(get("/penawaran/masuk"), token)));
    }

    @Test
    @DisplayName("Token yang ditandatangani dengan kunci lain ditolak")
    void tokenKunciLain() throws Exception {
        String token = JWT.create().withSubject(BUDI).withArrayClaim("roles", new String[]{"SELLER"})
                .withExpiresAt(new Date(System.currentTimeMillis() + 60000)).sign(Algorithm.HMAC512("Binar".getBytes()));
        assertEquals(403, status(call(get("/penawaran/masuk"), token)));
    }

    @Test
    @DisplayName("Refresh token bisa dipakai untuk minta access token baru")
    void refreshTokenValid() throws Exception {
        String refresh = loginBody(PEMBELI, PASSWORD).get("refresh_token").asText();
        MvcResult r = call(get("/refresh-token"), refresh);
        assertEquals(200, status(r));
        assertTrue(json(r).hasNonNull("access_token"));
    }

    @Test
    @DisplayName("Access token TIDAK bisa dipakai sebagai refresh token (sesi tak berujung)")
    void accessTokenBukanRefresh() throws Exception {
        assertEquals(403, status(call(get("/refresh-token"), login(PEMBELI))));
    }

    @Test
    @DisplayName("Refresh token TIDAK bisa dipakai untuk mengakses API")
    void refreshTokenBukanAccess() throws Exception {
        String refresh = loginBody(PEMBELI, PASSWORD).get("refresh_token").asText();
        assertEquals(403, status(call(get("/keranjang"), refresh)));
    }

    // ---------- Kebocoran data ----------

    @Test
    @DisplayName("Hash password tidak pernah dikirim ke klien")
    void passwordTidakBocor() throws Exception {
        MvcResult r = call(get("/user/display/" + PEMBELI), login(PEMBELI));
        assertEquals(202, status(r));
        assertFalse(body(r).contains("password"));
        assertFalse(body(r).contains("$2a$"));
    }

    @Test
    @DisplayName("Registrasi dengan email terdaftar tidak membocorkan data pemilik akun")
    void registrasiEmailTerdaftar() throws Exception {
        MvcResult r = callJson(post("/Buyer/registrasi"), null, "{\"nama\":\"Penyusup\",\"email\":\"" + BUDI + "\",\"password\":\"rahasia1\"}");
        assertEquals(400, status(r));
        assertFalse(body(r).contains("Braga"), "alamat bocor: " + body(r));
        assertFalse(body(r).contains("noTelepon"), "telepon bocor: " + body(r));
    }

    @Test
    @DisplayName("Registrasi dengan data kosong atau email tidak valid ditolak")
    void registrasiTidakValid() throws Exception {
        assertEquals(400, status(callJson(post("/Buyer/registrasi"), null, "{\"nama\":\"\",\"email\":\"\",\"password\":\"\"}")));
        assertEquals(400, status(callJson(post("/Buyer/registrasi"), null, "{\"nama\":\"Andi\",\"email\":\"bukan-email\",\"password\":\"rahasia1\"}")));
        assertEquals(400, status(callJson(post("/Buyer/registrasi"), null, "{\"nama\":\"Andi\",\"email\":\"andi2@asix.test\",\"password\":\"123\"}")));
    }

    @Test
    @DisplayName("User tidak bisa melihat profil (alamat, telepon) user lain")
    void profilOrangLain() throws Exception {
        assertEquals(403, status(call(get("/user/display/" + BUDI), login(PEMBELI))));
    }

    @Test
    @DisplayName("Daftar semua user tidak bisa diakses")
    void daftarSemuaUser() throws Exception {
        assertEquals(403, status(call(get("/user/display"), login(PEMBELI))));
        assertEquals(403, status(call(get("/user/display"), null)));
    }

    @Test
    @DisplayName("Daftar beli milik user lain tidak bisa dilihat (IDOR)")
    void daftarBeliOrangLain() throws Exception {
        assertEquals(403, status(call(get("/daftar-beli/3/DITAWAR"), login(BUDI))));
    }

    @Test
    @DisplayName("Error tak terduga tidak membocorkan nama exception Java")
    void errorTidakBocor() throws Exception {
        MvcResult r = call(delete("/barang/delete/9999"), login(BUDI));
        assertEquals(404, status(r));
        assertFalse(body(r).contains("Exception"));
    }

    // ---------- Endpoint lama yang bertabrakan dengan alur baru ----------

    @Test
    @DisplayName("Endpoint tawar lama dinonaktifkan dan tidak bisa mengunci barang")
    void tawarLama() throws Exception {
        MvcResult r = call(put("/barang/tawar/9").param("hargaTawar", "1"), login(PEMBELI));
        assertEquals(410, status(r));
        assertEquals("TERSEDIA", json(call(get("/detail-barang/9"), null)).get("statusBarang").asText());
    }

    @Test
    @DisplayName("Endpoint terima/tolak transaksi lama dinonaktifkan")
    void transaksiLama() throws Exception {
        String budi = login(BUDI);
        assertEquals(410, status(call(get("/transaksi/3/9"), budi)));
        assertEquals(410, status(call(delete("/transaksi/tolak/3/9"), budi)));
    }

    // ---------- Hak akses per peran ----------

    @Test
    @DisplayName("Akun penjual tidak bisa menawar atau memakai keranjang")
    void penjualBukanPembeli() throws Exception {
        String budi = login(BUDI);
        assertEquals(403, status(callJson(post("/penawaran/4"), budi, "{\"jumlah\":1,\"hargaTawar\":1000}")));
        assertEquals(403, status(callJson(post("/keranjang"), budi, "{\"barangId\":4,\"jumlah\":1}")));
    }

    @Test
    @DisplayName("Pembeli lain tidak bisa menerima tawaran yang bukan miliknya")
    void terimaTawaranOrangLain() throws Exception {
        MvcResult t = callJson(post("/penawaran/10"), login(PEMBELI), "{\"jumlah\":1,\"hargaTawar\":900000}");
        assertEquals(200, status(t));
        int id = json(t).get("penawaranId").asInt();
        assertEquals(400, status(call(put("/penawaran/" + id + "/terima"), pembeliBaru())));
        assertEquals(403, status(callJson(put("/penawaran/" + id + "/balas"), login(BUDI), "{\"hargaBalik\":950000}")));
    }

    @Test
    @DisplayName("Notifikasi milik orang lain tidak bisa ditandai dibaca")
    void notifikasiOrangLain() throws Exception {
        callJson(post("/penawaran/11"), login(PEMBELI), "{\"jumlah\":1,\"hargaTawar\":3000000}");
        JsonNode notif = json(call(get("/pemberitahuan"), login(RINA)));
        assertTrue(notif.size() > 0);
        assertEquals(403, status(call(put("/pemberitahuan/" + notif.get(0).get("id").asInt() + "/baca"), login(PEMBELI))));
    }
}
