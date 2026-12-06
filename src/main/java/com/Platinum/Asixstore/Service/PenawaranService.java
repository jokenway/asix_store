package com.Platinum.Asixstore.Service;

import com.Platinum.Asixstore.Dto.MarketRequest;
import com.Platinum.Asixstore.Entity.Barang;
import com.Platinum.Asixstore.Entity.Penawaran;
import com.Platinum.Asixstore.Entity.User;
import com.Platinum.Asixstore.Repository.BarangRepo;
import com.Platinum.Asixstore.Repository.PenawaranRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import javax.transaction.Transactional;
import java.text.NumberFormat;
import java.util.*;

@Service
@Transactional
public class PenawaranService {
    public static final String MENUNGGU_PENJUAL = "MENUNGGU_PENJUAL";
    public static final String MENUNGGU_PEMBELI = "MENUNGGU_PEMBELI";
    public static final String DITERIMA = "DITERIMA";
    public static final String DITOLAK = "DITOLAK";
    public static final String DIBATALKAN = "DIBATALKAN";
    public static final String SELESAI = "SELESAI";
    public static final List<String> AKTIF = Arrays.asList(MENUNGGU_PENJUAL, MENUNGGU_PEMBELI);

    private static final String LINK_PENJUAL = "/toko?tab=tawaran";
    private static final String LINK_PEMBELI = "/tawaran";

    @Autowired
    PenawaranRepo repo;
    @Autowired
    BarangRepo barangRepo;
    @Autowired
    CurrentUser currentUser;
    @Autowired
    PemberitahuanService notif;
    @Autowired
    KeranjangService keranjangService;

    static String rp(long n) {
        return "Rp" + NumberFormat.getIntegerInstance(new Locale("id", "ID")).format(n);
    }

    private static ResponseStatusException bad(String msg) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
    }

    private Penawaran find(int id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Tawaran tidak ditemukan."));
    }

    public Map<String, Object> buat(int barangId, MarketRequest.Tawar req) {
        User buyer = currentUser.buyer();
        Barang barang = barangRepo.findByBarangId(barangId);
        if (barang == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Barang tidak ditemukan.");
        if (barang.getUser().getUserId() == buyer.getUserId()) throw bad("Kamu tidak bisa menawar barang sendiri.");
        if (MarketMapper.statusId(barang) != MarketMapper.STATUS_TERSEDIA) throw bad("Barang ini sudah tidak tersedia.");

        int jumlah = req.getJumlah() == null ? 1 : req.getJumlah();
        int stok = MarketMapper.stok(barang);
        if (jumlah < 1) throw bad("Jumlah minimal 1.");
        if (jumlah > stok) throw bad("Stok hanya tersisa " + stok + ".");

        long harga = MarketMapper.hargaEfektif(barang);
        Long tawar = req.getHargaTawar();
        if (tawar == null || tawar <= 0) throw bad("Masukkan harga tawaran.");
        if (tawar >= harga) throw bad("Tawaran harus di bawah harga " + rp(harga) + ". Masukkan ke keranjang saja untuk membeli dengan harga ini.");
        if (!repo.findByBarangBarangIdAndBuyerUserIdAndStatusIn(barangId, buyer.getUserId(), AKTIF).isEmpty()) {
            throw bad("Kamu masih punya tawaran aktif untuk barang ini.");
        }

        Penawaran p = new Penawaran();
        p.setBarang(barang);
        p.setBuyer(buyer);
        p.setJumlah(jumlah);
        p.setHargaAwal(harga);
        p.setHargaTawar(tawar);
        p.setStatus(MENUNGGU_PENJUAL);
        p.setCreatedAt(new Date());
        p.setUpdatedAt(new Date());
        repo.save(p);

        notif.kirim(barang.getUser(), "TAWARAN_MASUK", "Tawaran baru untuk " + barang.getNamaBarang(),
                buyer.getNama() + " menawar " + rp(tawar) + " per unit untuk " + jumlah + " unit.", LINK_PENJUAL);
        return MarketMapper.penawaran(p);
    }

    public List<Map<String, Object>> masuk() {
        User seller = currentUser.seller();
        return MarketMapper.list(repo.findByBarangUserUserIdOrderByUpdatedAtDesc(seller.getUserId()), MarketMapper::penawaran);
    }

    public List<Map<String, Object>> saya() {
        User buyer = currentUser.get();
        return MarketMapper.list(repo.findByBuyerUserIdOrderByUpdatedAtDesc(buyer.getUserId()), MarketMapper::penawaran);
    }

    public long jumlahMenungguPenjual() {
        return repo.countByBarangUserUserIdAndStatus(currentUser.get().getUserId(), MENUNGGU_PENJUAL);
    }

    /** Penjual menerima tawaran pembeli, atau pembeli menerima harga balik penjual. */
    public Map<String, Object> terima(int id) {
        User me = currentUser.get();
        Penawaran p = find(id);
        boolean isSeller = p.getBarang().getUser().getUserId() == me.getUserId();
        boolean isBuyer = p.getBuyer().getUserId() == me.getUserId();

        if (isSeller && MENUNGGU_PENJUAL.equals(p.getStatus())) {
            p.setHargaDeal(p.getHargaTawar());
        } else if (isBuyer && MENUNGGU_PEMBELI.equals(p.getStatus())) {
            p.setHargaDeal(p.getHargaBalik());
        } else {
            throw bad("Tawaran ini tidak bisa diterima saat ini.");
        }
        Barang b = p.getBarang();
        if (MarketMapper.statusId(b) != MarketMapper.STATUS_TERSEDIA || MarketMapper.stok(b) < p.getJumlah()) {
            throw bad("Stok barang sudah tidak mencukupi.");
        }
        p.setStatus(DITERIMA);
        p.setUpdatedAt(new Date());
        keranjangService.tambahDariPenawaran(p);

        String deal = rp(p.getHargaDeal());
        if (isSeller) {
            notif.kirim(p.getBuyer(), "TAWARAN_DITERIMA", "Tawaranmu diterima",
                    b.getNamaBarang() + " seharga " + deal + " per unit sudah masuk ke keranjangmu.", "/keranjang");
        } else {
            notif.kirim(b.getUser(), "HARGA_BALIK_DITERIMA", "Harga balikmu diterima",
                    p.getBuyer().getNama() + " setuju membeli " + b.getNamaBarang() + " seharga " + deal + " per unit.", LINK_PENJUAL);
        }
        return MarketMapper.penawaran(p);
    }

    /** Penjual menolak tawaran, pembeli menolak harga balik, atau pembeli menarik tawarannya. */
    public Map<String, Object> tolak(int id) {
        User me = currentUser.get();
        Penawaran p = find(id);
        boolean isSeller = p.getBarang().getUser().getUserId() == me.getUserId();
        boolean isBuyer = p.getBuyer().getUserId() == me.getUserId();
        String nama = p.getBarang().getNamaBarang();

        if (isSeller && AKTIF.contains(p.getStatus())) {
            p.setStatus(DITOLAK);
            notif.kirim(p.getBuyer(), "TAWARAN_DITOLAK", "Tawaranmu ditolak",
                    "Penjual menolak tawaran " + rp(p.getHargaTawar()) + " untuk " + nama + ".", LINK_PEMBELI);
        } else if (isBuyer && MENUNGGU_PEMBELI.equals(p.getStatus())) {
            p.setStatus(DITOLAK);
            notif.kirim(p.getBarang().getUser(), "HARGA_BALIK_DITOLAK", "Harga balikmu ditolak",
                    p.getBuyer().getNama() + " menolak harga " + rp(p.getHargaBalik()) + " untuk " + nama + ".", LINK_PENJUAL);
        } else if (isBuyer && MENUNGGU_PENJUAL.equals(p.getStatus())) {
            p.setStatus(DIBATALKAN);
            notif.kirim(p.getBarang().getUser(), "TAWARAN_DIBATALKAN", "Tawaran dibatalkan",
                    p.getBuyer().getNama() + " membatalkan tawarannya untuk " + nama + ".", LINK_PENJUAL);
        } else {
            throw bad("Tawaran ini tidak bisa ditolak saat ini.");
        }
        p.setUpdatedAt(new Date());
        return MarketMapper.penawaran(p);
    }

    /** Penjual mengajukan harga balik (di antara tawaran pembeli dan harga barang). */
    public Map<String, Object> balas(int id, MarketRequest.Balas req) {
        User me = currentUser.get();
        Penawaran p = find(id);
        if (p.getBarang().getUser().getUserId() != me.getUserId()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bukan barangmu.");
        if (!MENUNGGU_PENJUAL.equals(p.getStatus())) throw bad("Tawaran ini sudah dijawab.");
        Long balik = req.getHargaBalik();
        long harga = MarketMapper.hargaEfektif(p.getBarang());
        if (balik == null || balik <= p.getHargaTawar()) throw bad("Harga balik harus di atas tawaran pembeli (" + rp(p.getHargaTawar()) + ").");
        if (balik >= harga) throw bad("Harga balik harus di bawah harga barang (" + rp(harga) + ").");

        p.setHargaBalik(balik);
        p.setStatus(MENUNGGU_PEMBELI);
        p.setUpdatedAt(new Date());
        notif.kirim(p.getBuyer(), "HARGA_BALIK", "Penjual mengajukan harga baru",
                "Untuk " + p.getBarang().getNamaBarang() + ", penjual menawarkan " + rp(balik) + " per unit. Terima atau tolak?", LINK_PEMBELI);
        return MarketMapper.penawaran(p);
    }

    /** Dipanggil saat stok habis: tutup semua tawaran yang masih berjalan. */
    public void tutupKarenaStokHabis(Barang barang) {
        for (Penawaran p : repo.findByBarangBarangIdAndStatusIn(barang.getBarangId(), AKTIF)) {
            p.setStatus(DITOLAK);
            p.setUpdatedAt(new Date());
            notif.kirim(p.getBuyer(), "STOK_HABIS", "Stok habis",
                    barang.getNamaBarang() + " sudah habis terjual, jadi tawaranmu ditutup.", LINK_PEMBELI);
        }
    }
}
