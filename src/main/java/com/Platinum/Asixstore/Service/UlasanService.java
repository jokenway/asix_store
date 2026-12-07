package com.Platinum.Asixstore.Service;

import com.Platinum.Asixstore.Dto.MarketRequest;
import com.Platinum.Asixstore.Entity.*;
import com.Platinum.Asixstore.Repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import javax.transaction.Transactional;
import java.util.*;
import java.util.stream.Collectors;

/** Ulasan dan rating per barang, hanya dari pembeli yang pesanannya sudah selesai. */
@Service
@Transactional
public class UlasanService {
    @Autowired
    UlasanRepo ulasanRepo;
    @Autowired
    PesananItemRepo pesananItemRepo;
    @Autowired
    BarangRepo barangRepo;
    @Autowired
    CurrentUser currentUser;
    @Autowired
    PemberitahuanService notif;

    private static ResponseStatusException bad(String msg) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
    }

    public Map<String, Object> tulis(int pesananItemId, MarketRequest.Ulas req) {
        User me = currentUser.get();
        PesananItem item = pesananItemRepo.findById(pesananItemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Barang pesanan tidak ditemukan."));
        Pesanan p = item.getPesanan();
        if (p.getBuyer().getUserId() != me.getUserId()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bukan pesananmu.");
        }
        if (!PesananService.SELESAI.equals(p.getStatus())) {
            throw bad("Ulasan bisa ditulis setelah kamu menerima barangnya.");
        }
        if (ulasanRepo.findFirstByPesananItemId(pesananItemId) != null) {
            throw bad("Kamu sudah menulis ulasan untuk barang ini.");
        }
        int bintang = req == null || req.getBintang() == null ? 0 : req.getBintang();
        if (bintang < 1 || bintang > 5) throw bad("Beri bintang 1 sampai 5.");
        String komentar = req.getKomentar() == null ? null : req.getKomentar().trim();
        if (komentar != null && komentar.length() > 1000) throw bad("Ulasan maksimal 1000 karakter.");

        Ulasan u = new Ulasan();
        u.setPesananItemId(pesananItemId);
        u.setBarangId(item.getBarangId());
        u.setSellerId(item.getSellerId());
        u.setBuyer(me);
        u.setBintang(bintang);
        u.setKomentar(komentar == null || komentar.isEmpty() ? null : komentar);
        u.setCreatedAt(new Date());
        ulasanRepo.save(u);

        Barang b = barangRepo.findByBarangId(item.getBarangId());
        if (b != null) {
            notif.kirim(b.getUser(), "ULASAN", "Ulasan baru untuk " + item.getNamaBarang(),
                    me.getNama() + " memberi " + bintang + " bintang"
                            + (u.getKomentar() == null ? "." : ": “" + ringkas(u.getKomentar()) + "”"),
                    "/barang/" + item.getBarangId());
        }
        return MarketMapper.ulasan(u);
    }

    private static String ringkas(String s) {
        return s.length() <= 80 ? s : s.substring(0, 80) + "…";
    }

    /** Daftar ulasan sebuah barang beserta ringkasan bintangnya. */
    public Map<String, Object> barang(int barangId) {
        List<Ulasan> semua = ulasanRepo.findByBarangIdOrderByUlasanIdDesc(barangId);
        Map<String, Object> m = new LinkedHashMap<>();
        m.putAll(ringkasan(barangId));
        m.put("daftar", semua.stream().map(MarketMapper::ulasan).collect(Collectors.toList()));
        return m;
    }

    /** Rata-rata bintang dan jumlah ulasan, untuk ditempel di kartu dan halaman barang. */
    public Map<String, Object> ringkasan(int barangId) {
        long jumlah = ulasanRepo.countByBarangId(barangId);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("jumlahUlasan", jumlah);
        m.put("rataRata", jumlah == 0 ? null : bulat(ulasanRepo.rataRata(barangId)));
        return m;
    }

    public Map<String, Object> ringkasanPenjual(int sellerId) {
        long jumlah = ulasanRepo.countBySellerId(sellerId);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("jumlahUlasan", jumlah);
        m.put("rataRata", jumlah == 0 ? null : bulat(ulasanRepo.rataRataPenjual(sellerId)));
        return m;
    }

    private static double bulat(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    /** Ulasan yang sudah ditulis untuk sekumpulan baris pesanan, dipetakan per pesananItemId. */
    public Map<Integer, Ulasan> untukItem(List<Integer> pesananItemIds) {
        if (pesananItemIds.isEmpty()) return Collections.emptyMap();
        Map<Integer, Ulasan> hasil = new HashMap<>();
        for (Ulasan u : ulasanRepo.findByPesananItemIdIn(pesananItemIds)) {
            hasil.put(u.getPesananItemId(), u);
        }
        return hasil;
    }
}
