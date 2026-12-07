package com.Platinum.Asixstore;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/**
 * Dasar test integrasi: aplikasi penuh + H2 in-memory + data contoh dari h2-init.sql.
 * Setiap kelas test mendapat database baru (DirtiesContext), jadi urutan antar kelas tidak berpengaruh.
 *
 * Data contoh: user 1 = penjual@asix.test (Budi), 2 = rina@asix.test, 3 = pembeli@asix.test.
 * Barang 1–3, 7–9, 13 milik Budi; 4–6, 10–12, 14 milik Rina.
 */
// Nama database acak: tiap kelas test dapat H2 baru (nama tetap + DB_CLOSE_DELAY=-1 membuat data contoh terisi dua kali).
@SpringBootTest(properties = "spring.datasource.url=${TEST_DB_URL:jdbc:h2:mem:test-${random.uuid};DB_CLOSE_DELAY=-1}")
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
public abstract class ApiTestBase {
    protected static final String AUTH = "Authorization";
    protected static final String PEMBELI = "pembeli@asix.test";
    protected static final String BUDI = "penjual@asix.test";
    protected static final String RINA = "rina@asix.test";
    protected static final String PASSWORD = "asix123";

    /** Header PNG yang valid (cukup untuk lolos pengecekan tipe file). */
    protected static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0x0D, 'I', 'H', 'D', 'R', 0, 0, 0, 1};

    private static final AtomicInteger SEQ = new AtomicInteger();

    @Autowired
    protected MockMvc mvc;
    protected final ObjectMapper om = new ObjectMapper();

    protected JsonNode loginBody(String email, String password) throws Exception {
        MvcResult r = mvc.perform(post("/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}")).andReturn();
        assertEquals(200, r.getResponse().getStatus(), "login gagal untuk " + email);
        return om.readTree(r.getResponse().getContentAsString());
    }

    protected String login(String email) throws Exception {
        return loginBody(email, PASSWORD).get("access_token").asText();
    }

    protected String bearer(String token) {
        return "Bearer " + token;
    }

    protected JsonNode json(MvcResult r) throws Exception {
        return om.readTree(r.getResponse().getContentAsString());
    }

    protected String body(MvcResult r) throws Exception {
        return r.getResponse().getContentAsString();
    }

    protected MvcResult call(MockHttpServletRequestBuilder req, String token) throws Exception {
        if (token != null) req.header(AUTH, bearer(token));
        return mvc.perform(req).andReturn();
    }

    protected MvcResult callJson(MockHttpServletRequestBuilder req, String token, String jsonBody) throws Exception {
        return call(req.contentType(MediaType.APPLICATION_JSON).content(jsonBody), token);
    }

    /** Mendaftarkan pembeli baru, lalu login. Mengembalikan access token. */
    protected String pembeliBaru() throws Exception {
        String email = "uji" + SEQ.incrementAndGet() + "-" + System.nanoTime() + "@asix.test";
        MvcResult r = callJson(post("/Buyer/registrasi"), null,
                "{\"nama\":\"Pembeli Uji\",\"email\":\"" + email + "\",\"password\":\"rahasia1\"}");
        assertEquals(201, r.getResponse().getStatus(), "registrasi gagal: " + body(r));
        return loginBody(email, "rahasia1").get("access_token").asText();
    }

    /** Form pasang barang (multipart) dengan nilai default yang valid. */
    protected MockMultipartHttpServletRequestBuilder formBarang(String url, String nama, String harga) {
        return formBarang(url, nama, harga, java.util.Collections.emptyMap());
    }

    /** Sama seperti di atas, tapi beberapa field bisa diganti (mis. merk kosong, stok 0). */
    protected MockMultipartHttpServletRequestBuilder formBarang(String url, String nama, String harga, java.util.Map<String, String> ganti) {
        java.util.Map<String, String> f = new java.util.LinkedHashMap<>();
        f.put("namaBarang", nama);
        f.put("merk", "Uji");
        f.put("seri", "1");
        f.put("tipeBarang", "GITAR");
        f.put("hargaBarang", harga);
        f.put("stok", "2");
        f.put("deskripsi", "test");
        f.putAll(ganti);
        MockMultipartHttpServletRequestBuilder b = multipart(url);
        b.file(new MockMultipartFile("barangImg", "foto.png", "image/png", PNG));
        f.forEach(b::param);
        return b;
    }

    /** Multipart default-nya POST; endpoint update barang memakai PUT. */
    protected static MockHttpServletRequestBuilder asPut(MockHttpServletRequestBuilder b) {
        return b.with(req -> {
            req.setMethod("PUT");
            return req;
        });
    }

    protected int status(MvcResult r) {
        return r.getResponse().getStatus();
    }

    protected JsonNode cari(JsonNode array, String field, int value) {
        for (JsonNode n : array) if (n.path(field).asInt() == value) return n;
        return null;
    }
}
