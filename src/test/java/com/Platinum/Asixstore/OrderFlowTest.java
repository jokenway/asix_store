package com.Platinum.Asixstore;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/**
 * Alur pesanan sesudah checkout: pemecahan per penjual, rantai konfirmasi penjual,
 * pengiriman dengan resi, penerimaan pembeli, pembatalan, dan ulasan.
 *
 * Barang contoh yang dipakai sengaja yang berstok besar, karena semua test di kelas ini
 * berbagi satu database: barang 2 (Pick Alice, stok 50) milik Budi, barang 14 (Capo Alice,
 * stok 15) milik Rina.
 */
class OrderFlowTest extends ApiTestBase {

    private int keranjang(String token, int barangId, int jumlah) throws Exception {
        MvcResult r = callJson(post("/keranjang"), token,
                "{\"barangId\":" + barangId + ",\"jumlah\":" + jumlah + "}");
        assertEquals(200, status(r), body(r));
        for (JsonNode k : json(call(get("/keranjang"), token))) {
            if (k.get("barang").get("barangId").asInt() == barangId) return k.get("itemId").asInt();
        }
        throw new AssertionError("barang " + barangId + " tidak masuk keranjang");
    }

    private JsonNode checkout(String token, String metode, String tambahan, int... itemIds) throws Exception {
        StringBuilder ids = new StringBuilder();
        for (int i = 0; i < itemIds.length; i++) ids.append(i > 0 ? "," : "").append(itemIds[i]);
        MvcResult r = callJson(post("/pesanan"), token, "{\"itemIds\":[" + ids + "],\"metodeBayar\":\"" + metode
                + "\"" + tambahan + ",\"alamat\":\"Jl. Kemang Raya 8, Jakarta\"}");
        assertEquals(200, status(r), body(r));
        return json(r);
    }

    private JsonNode barang(int id) throws Exception {
        return json(call(get("/detail-barang/" + id), null));
    }

    /** Bawa satu pesanan sampai status DIKIRIM. */
    private int sampaiDikirim(String pembeli, String penjual, int barangId, int jumlah) throws Exception {
        int item = keranjang(pembeli, barangId, jumlah);
        JsonNode p = checkout(pembeli, "KARTU", ",\"kartuAkhir\":\"4321\"", item);
        int id = p.get("pesananId").asInt();
        assertEquals(200, status(call(put("/pesanan/" + id + "/konfirmasi"), penjual)));
        assertEquals(200, status(call(put("/pesanan/" + id + "/siap"), penjual)));
        assertEquals(200, status(callJson(put("/pesanan/" + id + "/kirim"), penjual,
                "{\"kurir\":\"JNE\",\"resi\":\"JP1234567890\"}")));
        return id;
    }

    // ------------------------------------------------------------------ pemecahan

    @Test
    @DisplayName("Checkout dua penjual dipecah jadi dua pesanan dengan satu pembayaran")
    void checkoutDipecahPerPenjual() throws Exception {
        String pembeli = login(PEMBELI);
        int itemBudi = keranjang(pembeli, 2, 1);
        int itemRina = keranjang(pembeli, 14, 1);

        JsonNode hasil = checkout(pembeli, "VIRTUAL_ACCOUNT", ",\"bank\":\"BCA\"", itemBudi, itemRina);
        assertEquals(2, hasil.get("jumlahPesanan").asInt(), "harus jadi dua pesanan");
        JsonNode daftar = hasil.get("pesanan");
        assertEquals(2, daftar.size());

        JsonNode a = daftar.get(0);
        JsonNode b = daftar.get(1);
        assertNotEquals(a.get("sellerId").asInt(), b.get("sellerId").asInt(), "tiap pesanan satu penjual");
        assertEquals(a.get("grup").asText(), b.get("grup").asText(), "berbagi satu kode grup");
        assertEquals(a.get("kodeBayar").asText(), b.get("kodeBayar").asText(), "satu checkout, satu pembayaran");
        assertEquals(hasil.get("totalGrup").asLong(), a.get("total").asLong() + b.get("total").asLong());
        for (JsonNode p : daftar) assertEquals(1, p.get("items").size());

        // Membayar satu pesanan melunasi seluruh grup, karena pembayarannya memang satu.
        assertEquals(200, status(call(put("/pesanan/" + a.get("pesananId").asInt() + "/bayar"), pembeli)));
        assertEquals("DIBAYAR", json(call(get("/pesanan/" + b.get("pesananId").asInt()), pembeli)).get("status").asText());
    }

    @Test
    @DisplayName("Penjual hanya melihat pesanan dari tokonya sendiri")
    void penjualanTerpisahPerToko() throws Exception {
        String pembeli = login(PEMBELI);
        String budi = login(BUDI);
        int itemBudi = keranjang(pembeli, 2, 1);
        int itemRina = keranjang(pembeli, 14, 1);
        JsonNode hasil = checkout(pembeli, "KARTU", ",\"kartuAkhir\":\"1111\"", itemBudi, itemRina);
        String grup = hasil.get("pesanan").get(0).get("grup").asText();

        for (JsonNode p : json(call(get("/penjualan"), budi))) {
            if (grup.equals(p.path("grup").asText())) {
                for (JsonNode i : p.get("items")) {
                    assertEquals(2, i.get("barangId").asInt(), "pesanan Rina tidak boleh bocor ke Budi");
                }
            }
        }
    }

    // ------------------------------------------------------------------ rantai penjual

    @Test
    @DisplayName("Rantai lengkap: konfirmasi, disiapkan, dikirim, diterima pembeli")
    void rantaiStatusLengkap() throws Exception {
        String pembeli = login(PEMBELI);
        String budi = login(BUDI);
        int item = keranjang(pembeli, 2, 1);
        JsonNode p = checkout(pembeli, "KARTU", ",\"kartuAkhir\":\"4321\"", item);
        int id = p.get("pesananId").asInt();
        assertEquals("DIBAYAR", p.get("status").asText());

        JsonNode k = json(call(put("/pesanan/" + id + "/konfirmasi"), budi));
        assertEquals("DIKONFIRMASI", k.get("status").asText());
        assertFalse(k.get("dikonfirmasiAt").isNull());

        assertEquals("DISIAPKAN", json(call(put("/pesanan/" + id + "/siap"), budi)).get("status").asText());

        JsonNode kirim = json(callJson(put("/pesanan/" + id + "/kirim"), budi,
                "{\"kurir\":\"JNE\",\"resi\":\"JP1234567890\"}"));
        assertEquals("DIKIRIM", kirim.get("status").asText());
        assertEquals("JNE", kirim.get("kurir").asText());
        assertEquals("JP1234567890", kirim.get("resi").asText());

        JsonNode selesai = json(call(put("/pesanan/" + id + "/terima"), pembeli));
        assertEquals("SELESAI", selesai.get("status").asText());
        assertFalse(selesai.get("selesaiAt").isNull());
        assertTrue(json(call(get("/pemberitahuan"), pembeli)).size() >= 3, "pembeli dikabari tiap langkah");
    }

    @Test
    @DisplayName("Langkah penjual tidak boleh dilompati atau dikerjakan sebelum dibayar")
    void urutanLangkahDijaga() throws Exception {
        String pembeli = login(PEMBELI);
        String budi = login(BUDI);
        int item = keranjang(pembeli, 2, 1);
        int id = checkout(pembeli, "VIRTUAL_ACCOUNT", ",\"bank\":\"BNI\"", item).get("pesananId").asInt();

        assertEquals(400, status(call(put("/pesanan/" + id + "/konfirmasi"), budi)), "belum dibayar");
        assertEquals(200, status(call(put("/pesanan/" + id + "/bayar"), pembeli)));

        assertEquals(400, status(call(put("/pesanan/" + id + "/siap"), budi)), "belum dikonfirmasi");
        assertEquals(400, status(callJson(put("/pesanan/" + id + "/kirim"), budi, "{\"kurir\":\"JNE\",\"resi\":\"JP1\"}")),
                "belum disiapkan");
        assertEquals(400, status(call(put("/pesanan/" + id + "/terima"), pembeli)), "belum dikirim");

        assertEquals(200, status(call(put("/pesanan/" + id + "/konfirmasi"), budi)));
        assertEquals(400, status(call(put("/pesanan/" + id + "/konfirmasi"), budi)), "tidak bisa dua kali");
    }

    @Test
    @DisplayName("Pengiriman wajib memilih kurir yang dikenal dan mengisi resi")
    void kirimButuhKurirDanResi() throws Exception {
        String pembeli = login(PEMBELI);
        String budi = login(BUDI);
        int item = keranjang(pembeli, 2, 1);
        int id = checkout(pembeli, "KARTU", ",\"kartuAkhir\":\"4321\"", item).get("pesananId").asInt();
        call(put("/pesanan/" + id + "/konfirmasi"), budi);
        call(put("/pesanan/" + id + "/siap"), budi);

        assertEquals(400, status(callJson(put("/pesanan/" + id + "/kirim"), budi, "{\"kurir\":\"KURIR_PALSU\",\"resi\":\"JP1234567890\"}")));
        assertEquals(400, status(callJson(put("/pesanan/" + id + "/kirim"), budi, "{\"kurir\":\"JNE\",\"resi\":\"AB\"}")), "resi terlalu pendek");
        // Diantar sendiri boleh tanpa resi.
        JsonNode ok = json(callJson(put("/pesanan/" + id + "/kirim"), budi, "{\"kurir\":\"DIANTAR SENDIRI\",\"resi\":\"\"}"));
        assertEquals("DIKIRIM", ok.get("status").asText());
        assertTrue(ok.get("resi").isNull());
    }

    @Test
    @DisplayName("Penjual lain tidak bisa memproses pesanan yang bukan miliknya")
    void penjualLainDitolak() throws Exception {
        String pembeli = login(PEMBELI);
        String rina = login(RINA);
        int item = keranjang(pembeli, 2, 1); // milik Budi
        int id = checkout(pembeli, "KARTU", ",\"kartuAkhir\":\"4321\"", item).get("pesananId").asInt();

        assertEquals(403, status(call(put("/pesanan/" + id + "/konfirmasi"), rina)));
        assertEquals(403, status(call(get("/pesanan/" + id), rina)));
        assertEquals(403, status(call(put("/pesanan/" + id + "/terima"), rina)), "hanya pembeli yang menerima");
    }

    // ------------------------------------------------------------------ pembatalan

    @Test
    @DisplayName("Pembeli dan penjual sama-sama bisa membatalkan sampai barang dikirim")
    void pembatalanDuaArah() throws Exception {
        String pembeli = login(PEMBELI);
        String budi = login(BUDI);

        // Penjual membatalkan sesudah mengonfirmasi: stok kembali.
        int stokAwal = barang(2).get("stok").asInt();
        int item = keranjang(pembeli, 2, 2);
        int id = checkout(pembeli, "KARTU", ",\"kartuAkhir\":\"4321\"", item).get("pesananId").asInt();
        assertEquals(stokAwal - 2, barang(2).get("stok").asInt());
        call(put("/pesanan/" + id + "/konfirmasi"), budi);
        JsonNode batal = json(callJson(put("/pesanan/" + id + "/batal"), budi, "{\"alasan\":\"Stok rusak\"}"));
        assertEquals("DIBATALKAN", batal.get("status").asText());
        assertEquals("Stok rusak", batal.get("alasanBatal").asText());
        assertEquals(stokAwal, barang(2).get("stok").asInt(), "stok harus kembali");

        // Pembeli membatalkan sesudah penjual menyiapkan barang.
        int item2 = keranjang(pembeli, 2, 1);
        int id2 = checkout(pembeli, "KARTU", ",\"kartuAkhir\":\"4321\"", item2).get("pesananId").asInt();
        call(put("/pesanan/" + id2 + "/konfirmasi"), budi);
        call(put("/pesanan/" + id2 + "/siap"), budi);
        assertEquals("DIBATALKAN", json(callJson(put("/pesanan/" + id2 + "/batal"), pembeli, "{}")).get("status").asText());
    }

    @Test
    @DisplayName("Pesanan yang sudah dikirim atau selesai tidak bisa dibatalkan")
    void batalTertutupSetelahDikirim() throws Exception {
        String pembeli = login(PEMBELI);
        String budi = login(BUDI);
        int id = sampaiDikirim(pembeli, budi, 2, 1);

        assertEquals(400, status(callJson(put("/pesanan/" + id + "/batal"), pembeli, "{}")), "sudah dikirim");
        assertEquals(400, status(callJson(put("/pesanan/" + id + "/batal"), budi, "{}")));
        assertEquals(200, status(call(put("/pesanan/" + id + "/terima"), pembeli)));
        assertEquals(400, status(callJson(put("/pesanan/" + id + "/batal"), pembeli, "{}")), "sudah selesai");
    }

    // ------------------------------------------------------------------ COD

    @Test
    @DisplayName("COD langsung bisa diproses penjual dan baru lunas saat barang diterima")
    void alurBayarDiTempat() throws Exception {
        String pembeli = login(PEMBELI);
        String budi = login(BUDI);
        int item = keranjang(pembeli, 2, 1);
        JsonNode p = checkout(pembeli, "TUNAI", "", item);
        int id = p.get("pesananId").asInt();
        assertEquals("BAYAR_DI_TEMPAT", p.get("status").asText());
        assertTrue(p.get("dibayarAt").isNull(), "COD belum dibayar saat checkout");

        assertEquals("DIKONFIRMASI", json(call(put("/pesanan/" + id + "/konfirmasi"), budi)).get("status").asText());
        call(put("/pesanan/" + id + "/siap"), budi);
        callJson(put("/pesanan/" + id + "/kirim"), budi, "{\"kurir\":\"GOSEND\",\"resi\":\"GS99887766\"}");

        JsonNode selesai = json(call(put("/pesanan/" + id + "/terima"), pembeli));
        assertEquals("SELESAI", selesai.get("status").asText());
        assertFalse(selesai.get("dibayarAt").isNull(), "COD lunas saat barang diterima");
    }

    // ------------------------------------------------------------------ ulasan

    @Test
    @DisplayName("Ulasan hanya setelah pesanan selesai, satu kali, dan ikut rata-rata barang")
    void ulasanSetelahSelesai() throws Exception {
        String pembeli = login(PEMBELI);
        String budi = login(BUDI);
        int item = keranjang(pembeli, 2, 1);
        int id = checkout(pembeli, "KARTU", ",\"kartuAkhir\":\"4321\"", item).get("pesananId").asInt();
        int barisId = json(call(get("/pesanan/" + id), pembeli)).get("items").get(0).get("pesananItemId").asInt();

        assertEquals(400, status(callJson(post("/ulasan/" + barisId), pembeli, "{\"bintang\":5}")),
                "belum diterima, belum boleh diulas");

        call(put("/pesanan/" + id + "/konfirmasi"), budi);
        call(put("/pesanan/" + id + "/siap"), budi);
        callJson(put("/pesanan/" + id + "/kirim"), budi, "{\"kurir\":\"JNE\",\"resi\":\"JP1234567890\"}");
        call(put("/pesanan/" + id + "/terima"), pembeli);

        assertEquals(400, status(callJson(post("/ulasan/" + barisId), pembeli, "{\"bintang\":0}")), "bintang di luar 1-5");
        assertEquals(400, status(callJson(post("/ulasan/" + barisId), pembeli, "{\"bintang\":6}")));

        JsonNode u = json(callJson(post("/ulasan/" + barisId), pembeli, "{\"bintang\":4,\"komentar\":\"Suaranya enak\"}"));
        assertEquals(4, u.get("bintang").asInt());
        assertEquals("Suaranya enak", u.get("komentar").asText());

        assertEquals(400, status(callJson(post("/ulasan/" + barisId), pembeli, "{\"bintang\":5}")), "tidak boleh dua kali");

        // Terbuka tanpa login, dan rata-ratanya ikut terhitung.
        JsonNode ringkas = json(call(get("/ulasan/barang/2"), null));
        assertTrue(ringkas.get("jumlahUlasan").asLong() >= 1);
        assertTrue(ringkas.get("rataRata").asDouble() >= 1);
        assertTrue(ringkas.get("daftar").size() >= 1);

        // Pesanan menandai barisnya sudah diulas, jadi form tidak muncul lagi.
        JsonNode baris = json(call(get("/pesanan/" + id), pembeli)).get("items").get(0);
        assertFalse(baris.get("bisaUlas").asBoolean());
        assertEquals(4, baris.get("ulasan").get("bintang").asInt());
    }

    @Test
    @DisplayName("Respons sesudah aksi membawa keadaan ulasan, sama seperti GET pesanan")
    void responsAksiSamaDenganGet() throws Exception {
        String pembeli = login(PEMBELI);
        String budi = login(BUDI);
        int id = sampaiDikirim(pembeli, budi, 2, 1);

        // Langsung dari respons PUT /terima, bukan dari GET susulan.
        JsonNode baris = json(call(put("/pesanan/" + id + "/terima"), pembeli)).get("items").get(0);
        assertTrue(baris.get("bisaUlas").asBoolean(), "form ulasan harus langsung tersedia");
        assertTrue(baris.get("ulasan").isNull());

        // Penjual melihat pesanan yang sama tanpa tombol ulasan.
        for (JsonNode p : json(call(get("/penjualan"), budi))) {
            if (p.get("pesananId").asInt() == id) {
                assertFalse(p.get("items").get(0).get("bisaUlas").asBoolean(), "penjual tidak mengulas");
            }
        }
    }

    @Test
    @DisplayName("Orang lain tidak bisa menulis ulasan atas pembelian orang")
    void ulasanOrangLainDitolak() throws Exception {
        String pembeli = login(PEMBELI);
        String budi = login(BUDI);
        String lain = pembeliBaru();
        int id = sampaiDikirim(pembeli, budi, 2, 1);
        call(put("/pesanan/" + id + "/terima"), pembeli);
        int barisId = json(call(get("/pesanan/" + id), pembeli)).get("items").get(0).get("pesananItemId").asInt();

        assertEquals(403, status(callJson(post("/ulasan/" + barisId), lain, "{\"bintang\":1}")));
        assertEquals(403, status(callJson(post("/ulasan/" + barisId), budi, "{\"bintang\":5}")),
                "penjual tidak bisa mengulas barangnya sendiri");
    }
}
