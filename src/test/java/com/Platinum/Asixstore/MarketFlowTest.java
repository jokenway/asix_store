package com.Platinum.Asixstore;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/** Pengujian fungsional (QA) alur utama: tawar → balas → keranjang → checkout → bayar/batal. */
class MarketFlowTest extends ApiTestBase {

    private JsonNode barang(int id) throws Exception {
        return json(call(get("/detail-barang/" + id), null));
    }

    private JsonNode itemKeranjang(String token, int barangId) throws Exception {
        for (JsonNode k : json(call(get("/keranjang"), token))) if (k.get("barang").get("barangId").asInt() == barangId) return k;
        return null;
    }

    @Test
    @DisplayName("Alur lengkap: tawar, penjual balas, pembeli terima, checkout VA, bayar")
    void alurLengkap() throws Exception {
        String pembeli = login(PEMBELI);
        String budi = login(BUDI);

        // Yamaha F310 (barang 7): Rp1.650.000, stok 3
        MvcResult t = callJson(post("/penawaran/7"), pembeli, "{\"jumlah\":2,\"hargaTawar\":1400000}");
        assertEquals(200, status(t), body(t));
        int id = json(t).get("penawaranId").asInt();
        assertEquals("MENUNGGU_PENJUAL", cari(json(call(get("/penawaran/masuk"), budi)), "penawaranId", id).get("status").asText());

        assertEquals("MENUNGGU_PEMBELI", json(callJson(put("/penawaran/" + id + "/balas"), budi, "{\"hargaBalik\":1500000}")).get("status").asText());
        assertEquals("DITERIMA", json(call(put("/penawaran/" + id + "/terima"), pembeli)).get("status").asText());

        JsonNode item = itemKeranjang(pembeli, 7);
        assertNotNull(item, "barang hasil tawar harus masuk keranjang");
        assertEquals(1500000, item.get("hargaSatuan").asLong());
        assertEquals(2, item.get("jumlah").asInt());
        assertTrue(item.get("dariTawaran").asBoolean());

        MvcResult c = callJson(post("/pesanan"), pembeli, "{\"itemIds\":[" + item.get("itemId").asInt()
                + "],\"metodeBayar\":\"VIRTUAL_ACCOUNT\",\"bank\":\"BCA\",\"alamat\":\"Jl. Kemang Raya 8, Jakarta\"}");
        assertEquals(200, status(c), body(c));
        JsonNode p = json(c);
        assertEquals("MENUNGGU_PEMBAYARAN", p.get("status").asText());
        assertEquals(3000000, p.get("total").asLong());
        assertTrue(p.get("kodeBayar").asText().startsWith("39358"));
        assertEquals(1, barang(7).get("stok").asInt(), "stok harus berkurang saat checkout");
        assertNull(itemKeranjang(pembeli, 7), "item harus keluar dari keranjang");

        assertEquals("DIBAYAR", json(call(put("/pesanan/" + p.get("pesananId").asInt() + "/bayar"), pembeli)).get("status").asText());
        JsonNode jual = json(call(get("/penjualan"), budi));
        assertNotNull(cari(jual, "pesananId", p.get("pesananId").asInt()));
        assertTrue(json(call(get("/pemberitahuan"), budi)).size() >= 2, "penjual harus dapat notifikasi");
    }

    @Test
    @DisplayName("Stok habis: barang jadi TERJUAL, tawaran lain ditutup; batal mengembalikan stok")
    void stokHabisDanBatal() throws Exception {
        String a = login(PEMBELI);
        String b = pembeliBaru();
        // Epiphone (barang 12): stok 1
        JsonNode item = json(callJson(post("/keranjang"), a, "{\"barangId\":12,\"jumlah\":1}"));
        int tawaranB = json(callJson(post("/penawaran/12"), b, "{\"jumlah\":1,\"hargaTawar\":4000000}")).get("penawaranId").asInt();

        JsonNode p = json(callJson(post("/pesanan"), a, "{\"itemIds\":[" + item.get("itemId").asInt() + "],\"metodeBayar\":\"TUNAI\",\"alamat\":\"Jl. Uji 1, Jakarta\"}"));
        assertEquals("BAYAR_DI_TEMPAT", p.get("status").asText());
        assertEquals("TERJUAL", barang(12).get("statusBarang").asText());
        assertEquals("DITOLAK", cari(json(call(get("/penawaran/saya"), b)), "penawaranId", tawaranB).get("status").asText());

        assertEquals("DIBATALKAN", json(call(put("/pesanan/" + p.get("pesananId").asInt() + "/batal"), a)).get("status").asText());
        JsonNode setelah = barang(12);
        assertEquals("TERSEDIA", setelah.get("statusBarang").asText());
        assertEquals(1, setelah.get("stok").asInt());
    }

    @Test
    @DisplayName("Harga diskon dipakai di keranjang; tawaran >= harga diskon ditolak")
    void diskon() throws Exception {
        String a = login(PEMBELI);
        JsonNode item = json(callJson(post("/keranjang"), a, "{\"barangId\":13,\"jumlah\":2}"));
        assertEquals(199000, item.get("hargaSatuan").asLong());
        assertEquals(400, status(callJson(post("/penawaran/13"), a, "{\"jumlah\":1,\"hargaTawar\":199000}")));
    }

    @Test
    @DisplayName("Keranjang tidak bisa melebihi stok; jumlah negatif ditolak")
    void batasStok() throws Exception {
        String a = login(PEMBELI);
        assertEquals(400, status(callJson(post("/keranjang"), a, "{\"barangId\":6,\"jumlah\":4}")));
        assertEquals(400, status(callJson(post("/keranjang"), a, "{\"barangId\":6,\"jumlah\":-1}")));
        JsonNode item = json(callJson(post("/keranjang"), a, "{\"barangId\":6,\"jumlah\":3}"));
        assertEquals(400, status(callJson(put("/keranjang/" + item.get("itemId").asInt()), a, "{\"jumlah\":4}")));
    }

    @Test
    @DisplayName("Jumlah barang hasil tawar di keranjang terkunci")
    void jumlahHasilTawarTerkunci() throws Exception {
        String a = pembeliBaru();
        int id = json(callJson(post("/penawaran/14"), a, "{\"jumlah\":1,\"hargaTawar\":40000}")).get("penawaranId").asInt();
        assertEquals(200, status(call(put("/penawaran/" + id + "/terima"), login(RINA))));
        JsonNode item = itemKeranjang(a, 14);
        assertEquals(40000, item.get("hargaSatuan").asLong());
        assertEquals(400, status(callJson(put("/keranjang/" + item.get("itemId").asInt()), a, "{\"jumlah\":3}")));
    }

    @Test
    @DisplayName("Tawaran tidak bisa di atas stok, dan hanya satu tawaran aktif per barang")
    void aturanTawaran() throws Exception {
        String a = pembeliBaru();
        assertEquals(400, status(callJson(post("/penawaran/5"), a, "{\"jumlah\":2,\"hargaTawar\":9000000}")));
        assertEquals(200, status(callJson(post("/penawaran/5"), a, "{\"jumlah\":1,\"hargaTawar\":9000000}")));
        assertEquals(400, status(callJson(post("/penawaran/5"), a, "{\"jumlah\":1,\"hargaTawar\":8000000}")));
    }

    @Test
    @DisplayName("Harga balik harus di antara tawaran dan harga barang")
    void batasHargaBalik() throws Exception {
        int id = json(callJson(post("/penawaran/4"), pembeliBaru(), "{\"jumlah\":1,\"hargaTawar\":7000000}")).get("penawaranId").asInt();
        String rina = login(RINA);
        assertEquals(400, status(callJson(put("/penawaran/" + id + "/balas"), rina, "{\"hargaBalik\":6000000}")));
        assertEquals(400, status(callJson(put("/penawaran/" + id + "/balas"), rina, "{\"hargaBalik\":8400000}")));
        assertEquals(200, status(callJson(put("/penawaran/" + id + "/balas"), rina, "{\"hargaBalik\":7800000}")));
    }

    @Test
    @DisplayName("Checkout kartu langsung dibayar dan hanya menyimpan 4 digit terakhir")
    void checkoutKartu() throws Exception {
        String a = pembeliBaru();
        JsonNode item = json(callJson(post("/keranjang"), a, "{\"barangId\":2,\"jumlah\":3}"));
        MvcResult r = callJson(post("/pesanan"), a, "{\"itemIds\":[" + item.get("itemId").asInt()
                + "],\"metodeBayar\":\"KARTU\",\"kartuAkhir\":\"1111\",\"alamat\":\"Jl. Uji 2, Bandung\"}");
        JsonNode p = json(r);
        assertEquals("DIBAYAR", p.get("status").asText());
        assertEquals(15000, p.get("total").asLong());
        assertEquals("1111", p.get("kartuAkhir").asText());
        assertEquals(400, status(callJson(post("/pesanan"), a, "{\"itemIds\":[1],\"metodeBayar\":\"KARTU\",\"kartuAkhir\":\"4111111111111111\",\"alamat\":\"Jl. Uji\"}")));
    }

    @Test
    @DisplayName("Pesanan milik orang lain tidak bisa dilihat, dibayar, atau dibatalkan")
    void pesananOrangLain() throws Exception {
        String a = pembeliBaru();
        JsonNode item = json(callJson(post("/keranjang"), a, "{\"barangId\":2,\"jumlah\":1}"));
        int pid = json(callJson(post("/pesanan"), a, "{\"itemIds\":[" + item.get("itemId").asInt()
                + "],\"metodeBayar\":\"TRANSFER_BANK\",\"bank\":\"BNI\",\"alamat\":\"Jl. Uji 3, Surabaya\"}")).get("pesananId").asInt();
        String lain = pembeliBaru();
        assertEquals(403, status(call(get("/pesanan/" + pid), lain)));
        assertEquals(403, status(call(put("/pesanan/" + pid + "/bayar"), lain)));
        assertEquals(403, status(call(put("/pesanan/" + pid + "/batal"), lain)));
        assertEquals(200, status(call(get("/pesanan/" + pid), login(BUDI))), "penjual barangnya boleh melihat");
    }

    @Test
    @DisplayName("Wishlist: tambah, cek, hapus")
    void wishlist() throws Exception {
        String a = pembeliBaru();
        assertEquals(204, status(call(post("/wishlist/5"), a)));
        assertEquals(204, status(call(post("/wishlist/5"), a)), "menambah dua kali tidak boleh error");
        assertTrue(body(call(get("/wishlist/ids"), a)).contains("5"));
        assertEquals(204, status(call(delete("/wishlist/5"), a)));
        assertEquals("[]", body(call(get("/wishlist/ids"), a)));
    }
}
