package com.Platinum.Asixstore;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/** Pengujian pasang, ubah, hapus barang serta unggah foto (validasi dan kepemilikan). */
class BarangTest extends ApiTestBase {

    @Test
    @DisplayName("Pasang barang valid berhasil, menyimpan stok dan diskon, tanpa batas 4 barang")
    void pasangBarangValid() throws Exception {
        String budi = login(BUDI);
        int terakhir = 0;
        for (int i = 0; i < 5; i++) {
            MvcResult r = call(formBarang("/barang/1/daftar", "Gitar Uji " + i, "1500000", java.util.Collections.singletonMap("hargaDiskon", "1200000")), budi);
            assertEquals(201, status(r), body(r));
            terakhir = Integer.parseInt(body(r));
        }
        JsonNode d = json(call(get("/detail-barang/" + terakhir), null));
        assertEquals(2, d.get("stok").asInt());
        assertEquals(1200000, d.get("hargaDiskon").asLong());
    }

    @Test
    @DisplayName("Harga nol atau negatif ditolak")
    void hargaTidakValid() throws Exception {
        String budi = login(BUDI);
        assertEquals(400, status(call(formBarang("/barang/1/daftar", "Negatif", "-500000"), budi)));
        assertEquals(400, status(call(formBarang("/barang/1/daftar", "Nol", "0"), budi)));
    }

    @Test
    @DisplayName("Nama atau merk kosong dan tipe tidak dikenal ditolak")
    void dataWajib() throws Exception {
        String budi = login(BUDI);
        assertEquals(400, status(call(formBarang("/barang/1/daftar", "", "100000"), budi)));
        assertEquals(400, status(call(formBarang("/barang/1/daftar", "X", "100000", java.util.Collections.singletonMap("merk", "")), budi)));
        assertEquals(400, status(call(formBarang("/barang/1/daftar", "X", "100000", java.util.Collections.singletonMap("tipeBarang", "DRUM")), budi)));
    }

    @Test
    @DisplayName("Foto utama yang bukan gambar ditolak")
    void fotoUtamaBukanGambar() throws Exception {
        MvcResult r = call(multipart("/barang/1/daftar")
                .file(new MockMultipartFile("barangImg", "x.html", "text/html", "<script>alert(1)</script>".getBytes()))
                .param("namaBarang", "X").param("merk", "X").param("tipeBarang", "GITAR").param("hargaBarang", "1000"), login(BUDI));
        assertEquals(400, status(r));
    }

    @Test
    @DisplayName("Foto tambahan: bukan gambar ditolak, gambar 1,5 MB diterima")
    void fotoTambahan() throws Exception {
        String budi = login(BUDI);
        MvcResult bukan = call(multipart("/foto-barang/2")
                .file(new MockMultipartFile("foto", "x.svg", "image/svg+xml", "<svg onload='alert(1)'/>".getBytes())), budi);
        assertEquals(400, status(bukan));

        byte[] besar = new byte[1_500_000];
        System.arraycopy(PNG, 0, besar, 0, PNG.length);
        MvcResult ok = call(multipart("/foto-barang/2").file(new MockMultipartFile("foto", "besar.png", "image/png", besar)), budi);
        assertEquals(200, status(ok), body(ok));
    }

    @Test
    @DisplayName("Update tidak bisa memindahkan barang ke akun penjual lain")
    void updateTidakPindahPemilik() throws Exception {
        MvcResult r = call(asPut(formBarang("/barang/update/2/7", "Dipindah", "1000")), login(BUDI));
        assertEquals(403, status(r));
        JsonNode d = json(call(get("/detail-barang/7"), null));
        assertEquals(1, d.get("userId").asInt());
        assertEquals("Yamaha F310 Natural", d.get("namaBarang").asText());
    }

    @Test
    @DisplayName("Penjual lain tidak bisa mengubah atau menghapus barang")
    void barangOrangLain() throws Exception {
        String rina = login(RINA);
        assertEquals(403, status(call(asPut(formBarang("/barang/update/2/8", "Diubah", "1000")), rina)));
        assertEquals(403, status(call(delete("/barang/delete/8"), rina)));
    }

    @Test
    @DisplayName("Update valid mengubah data, stok 0 menandai barang habis")
    void updateValid() throws Exception {
        MvcResult r = call(asPut(formBarang("/barang/update/1/9", "Squier Uji", "3000000", java.util.Collections.singletonMap("stok", "0"))), login(BUDI));
        assertEquals(202, status(r), body(r));
        JsonNode d = json(call(get("/detail-barang/9"), null));
        assertEquals("Squier Uji", d.get("namaBarang").asText());
        assertEquals("TERJUAL", d.get("statusBarang").asText());
    }

    @Test
    @DisplayName("Update tanpa foto baru mempertahankan foto lama (termasuk ilustrasi SVG bawaan)")
    void updateTanpaFoto() throws Exception {
        String fotoLama = json(call(get("/detail-barang/10"), null)).get("barangImg").asText();
        MvcResult r = call(asPut(multipart("/barang/update/2/10")
                .param("namaBarang", "Yamaha C40 Baru").param("merk", "Yamaha").param("tipeBarang", "GITAR")
                .param("hargaBarang", "1100000").param("stok", "4")), login(RINA));
        assertEquals(202, status(r), body(r));
        JsonNode d = json(call(get("/detail-barang/10"), null));
        assertEquals("Yamaha C40 Baru", d.get("namaBarang").asText());
        assertEquals(fotoLama, d.get("barangImg").asText());
    }

    @Test
    @DisplayName("Barang yang tidak ada mengembalikan 404")
    void barangTidakAda() throws Exception {
        assertEquals(404, status(call(get("/detail-barang/9999"), null)));
        assertEquals(404, status(call(delete("/barang/delete/9999"), login(BUDI))));
    }

    @Test
    @DisplayName("Hapus barang yang punya tawaran, wishlist, dan isi keranjang berhasil bersih")
    void hapusBarangDenganRelasi() throws Exception {
        String pembeli = login(PEMBELI);
        callJson(post("/penawaran/3"), pembeli, "{\"jumlah\":1,\"hargaTawar\":5000}");
        call(post("/wishlist/3"), pembeli);
        callJson(post("/keranjang"), pembeli, "{\"barangId\":3,\"jumlah\":1}");
        assertEquals(202, status(call(delete("/barang/delete/3"), login(BUDI))));
        assertEquals(404, status(call(get("/detail-barang/3"), null)));
        for (JsonNode k : json(call(get("/keranjang"), pembeli))) {
            assertNotEquals(3, k.get("barang").get("barangId").asInt(), "item keranjang barang terhapus harus ikut hilang");
        }
    }
}
