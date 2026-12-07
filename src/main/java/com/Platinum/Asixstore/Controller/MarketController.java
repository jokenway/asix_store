package com.Platinum.Asixstore.Controller;

import com.Platinum.Asixstore.Dto.MarketRequest;
import com.Platinum.Asixstore.Service.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Endpoint fitur baru: penawaran (dengan harga balik), keranjang, pesanan + pembayaran dummy,
 * wishlist, notifikasi, dan foto tambahan barang. Semua butuh login kecuali GET /foto-barang/{id}.
 */
@RestController
public class MarketController {
    @Autowired
    PenawaranService penawaranService;
    @Autowired
    KeranjangService keranjangService;
    @Autowired
    PesananService pesananService;
    @Autowired
    WishlistService wishlistService;
    @Autowired
    PemberitahuanService pemberitahuanService;
    @Autowired
    UlasanService ulasanService;
    @Autowired
    FotoBarangService fotoBarangService;

    // ---------- Penawaran ----------
    @PostMapping("/penawaran/{barangId}")
    public Map<String, Object> tawar(@PathVariable int barangId, @RequestBody MarketRequest.Tawar req) {
        return penawaranService.buat(barangId, req);
    }

    @GetMapping("/penawaran/masuk")
    public List<Map<String, Object>> penawaranMasuk() {
        return penawaranService.masuk();
    }

    @GetMapping("/penawaran/saya")
    public List<Map<String, Object>> penawaranSaya() {
        return penawaranService.saya();
    }

    @PutMapping("/penawaran/{id}/terima")
    public Map<String, Object> terima(@PathVariable int id) {
        return penawaranService.terima(id);
    }

    @PutMapping("/penawaran/{id}/tolak")
    public Map<String, Object> tolak(@PathVariable int id) {
        return penawaranService.tolak(id);
    }

    @PutMapping("/penawaran/{id}/balas")
    public Map<String, Object> balas(@PathVariable int id, @RequestBody MarketRequest.Balas req) {
        return penawaranService.balas(id, req);
    }

    // ---------- Keranjang ----------
    @GetMapping("/keranjang")
    public List<Map<String, Object>> keranjang() {
        return keranjangService.daftar();
    }

    @PostMapping("/keranjang")
    public Map<String, Object> tambahKeranjang(@RequestBody MarketRequest.Keranjang req) {
        return keranjangService.tambah(req);
    }

    @PutMapping("/keranjang/{itemId}")
    public Map<String, Object> ubahKeranjang(@PathVariable int itemId, @RequestBody MarketRequest.Keranjang req) {
        return keranjangService.ubahJumlah(itemId, req.getJumlah());
    }

    @DeleteMapping("/keranjang/{itemId}")
    public ResponseEntity<Void> hapusKeranjang(@PathVariable int itemId) {
        keranjangService.hapus(itemId);
        return ResponseEntity.noContent().build();
    }

    // ---------- Pesanan ----------
    @PostMapping("/pesanan")
    public Map<String, Object> checkout(@RequestBody MarketRequest.Checkout req) {
        return pesananService.checkout(req);
    }

    @GetMapping("/pesanan")
    public List<Map<String, Object>> pesananSaya() {
        return pesananService.daftar();
    }

    @GetMapping("/pesanan/{id}")
    public Map<String, Object> pesanan(@PathVariable int id) {
        return pesananService.detail(id);
    }

    @PutMapping("/pesanan/{id}/bayar")
    public Map<String, Object> bayar(@PathVariable int id) {
        return pesananService.bayar(id);
    }

    @PutMapping("/pesanan/{id}/batal")
    public Map<String, Object> batal(@PathVariable int id,
                                     @RequestBody(required = false) MarketRequest.Batal req) {
        return pesananService.batal(id, req);
    }

    // Langkah penjual: konfirmasi pesanan, barang disiapkan, lalu dikirim.
    @PutMapping("/pesanan/{id}/konfirmasi")
    public Map<String, Object> konfirmasiPesanan(@PathVariable int id) {
        return pesananService.konfirmasi(id);
    }

    @PutMapping("/pesanan/{id}/siap")
    public Map<String, Object> siapkanPesanan(@PathVariable int id) {
        return pesananService.siapkan(id);
    }

    @PutMapping("/pesanan/{id}/kirim")
    public Map<String, Object> kirimPesanan(@PathVariable int id,
                                            @RequestBody(required = false) MarketRequest.Kirim req) {
        return pesananService.kirim(id, req);
    }

    // Pembeli menutup pesanan setelah barangnya sampai.
    @PutMapping("/pesanan/{id}/terima")
    public Map<String, Object> terimaPesanan(@PathVariable int id) {
        return pesananService.terima(id);
    }

    // ---------- Ulasan ----------
    /** Terbuka tanpa login: calon pembeli perlu melihat ulasan sebelum membeli. */
    @GetMapping("/ulasan/barang/{barangId}")
    public Map<String, Object> ulasanBarang(@PathVariable int barangId) {
        return ulasanService.barang(barangId);
    }

    @PostMapping("/ulasan/{pesananItemId}")
    public Map<String, Object> tulisUlasan(@PathVariable int pesananItemId,
                                           @RequestBody(required = false) MarketRequest.Ulas req) {
        return ulasanService.tulis(pesananItemId, req);
    }

    @GetMapping("/penjualan")
    public List<Map<String, Object>> penjualan() {
        return pesananService.penjualan();
    }

    // ---------- Wishlist ----------
    @GetMapping("/wishlist")
    public List<Map<String, Object>> wishlist() {
        return wishlistService.daftar();
    }

    @GetMapping("/wishlist/ids")
    public List<Integer> wishlistIds() {
        return wishlistService.ids();
    }

    @PostMapping("/wishlist/{barangId}")
    public ResponseEntity<Void> tambahWishlist(@PathVariable int barangId) {
        wishlistService.tambah(barangId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/wishlist/{barangId}")
    public ResponseEntity<Void> hapusWishlist(@PathVariable int barangId) {
        wishlistService.hapus(barangId);
        return ResponseEntity.noContent().build();
    }

    // ---------- Notifikasi ----------
    @GetMapping("/pemberitahuan")
    public List<Map<String, Object>> pemberitahuan() {
        return pemberitahuanService.daftar();
    }

    /** Angka-angka untuk badge di navbar. */
    @GetMapping("/ringkasan")
    public Map<String, Object> ringkasan() {
        Map<String, Object> m = new HashMap<>();
        m.put("notifikasiBaru", pemberitahuanService.jumlahBaru());
        m.put("keranjang", keranjangService.jumlahItem());
        m.put("keranjangTotal", keranjangService.totalHarga());
        m.put("tawaranMasuk", penawaranService.jumlahMenungguPenjual());
        return m;
    }

    @PutMapping("/pemberitahuan/{id}/baca")
    public ResponseEntity<Void> baca(@PathVariable int id) {
        pemberitahuanService.baca(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/pemberitahuan/baca-semua")
    public ResponseEntity<Void> bacaSemua() {
        pemberitahuanService.bacaSemua();
        return ResponseEntity.noContent().build();
    }

    // ---------- Foto tambahan ----------
    @GetMapping("/foto-barang/{barangId}")
    public List<Map<String, Object>> foto(@PathVariable int barangId) {
        return fotoBarangService.daftar(barangId);
    }

    @PostMapping("/foto-barang/{barangId}")
    public List<Map<String, Object>> unggahFoto(@PathVariable int barangId, @RequestParam("foto") MultipartFile[] foto) throws IOException {
        return fotoBarangService.unggah(barangId, foto);
    }

    @DeleteMapping("/foto-barang/hapus/{fotoId}")
    public ResponseEntity<Void> hapusFoto(@PathVariable int fotoId) {
        fotoBarangService.hapus(fotoId);
        return ResponseEntity.noContent().build();
    }
}
