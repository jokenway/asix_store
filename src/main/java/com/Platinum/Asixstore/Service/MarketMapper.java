package com.Platinum.Asixstore.Service;

import com.Platinum.Asixstore.Entity.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Ubah entity menjadi Map untuk JSON (menghindari masalah lazy loading dan data sensitif seperti password). */
public final class MarketMapper {
    private MarketMapper() {}

    public static final int STATUS_TERSEDIA = 1;
    public static final int STATUS_TERJUAL = 2;

    public static long hargaEfektif(Barang b) {
        long harga = b.getHargaBarang() == null ? 0 : b.getHargaBarang();
        Long diskon = b.getHargaDiskon();
        return diskon != null && diskon > 0 && diskon < harga ? diskon : harga;
    }

    public static int stok(Barang b) {
        return b.getStok() == null ? 1 : b.getStok();
    }

    public static int statusId(Barang b) {
        return b.getStatus() == null || b.getStatus().isEmpty() ? STATUS_TERSEDIA : b.getStatus().get(0).getStatusId();
    }

    public static String statusBarang(Barang b) {
        return b.getStatus() == null || b.getStatus().isEmpty() ? "TERSEDIA" : b.getStatus().get(0).getStatusBarang();
    }

    public static Map<String, Object> user(User u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("userId", u.getUserId());
        m.put("nama", u.getNama());
        m.put("kota", u.getKota());
        m.put("img", u.getImg());
        return m;
    }

    public static Map<String, Object> barang(Barang b) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("barangId", b.getBarangId());
        m.put("namaBarang", b.getNamaBarang());
        m.put("merk", b.getMerk());
        m.put("seri", b.getSeri());
        m.put("tipeBarang", b.getTipeBarang());
        m.put("barangImg", b.getBarangImg());
        m.put("hargaBarang", b.getHargaBarang());
        m.put("hargaDiskon", b.getHargaDiskon());
        m.put("hargaEfektif", hargaEfektif(b));
        m.put("stok", stok(b));
        m.put("statusId", statusId(b));
        m.put("statusBarang", statusBarang(b));
        m.put("sellerId", b.getUser().getUserId());
        m.put("namaSeller", b.getUser().getNama());
        m.put("kota", b.getUser().getKota());
        return m;
    }

    public static Map<String, Object> penawaran(Penawaran p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("penawaranId", p.getPenawaranId());
        m.put("status", p.getStatus());
        m.put("jumlah", p.getJumlah());
        m.put("hargaAwal", p.getHargaAwal());
        m.put("hargaTawar", p.getHargaTawar());
        m.put("hargaBalik", p.getHargaBalik());
        m.put("hargaDeal", p.getHargaDeal());
        m.put("createdAt", p.getCreatedAt());
        m.put("updatedAt", p.getUpdatedAt());
        m.put("barang", barang(p.getBarang()));
        m.put("buyer", user(p.getBuyer()));
        return m;
    }

    public static Map<String, Object> keranjang(KeranjangItem k) {
        Barang b = k.getBarang();
        long normal = hargaEfektif(b);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("itemId", k.getItemId());
        m.put("jumlah", k.getJumlah());
        m.put("hargaSatuan", k.getHargaDeal() != null ? k.getHargaDeal() : normal);
        m.put("hargaNormal", normal);
        m.put("dariTawaran", k.getPenawaran() != null);
        m.put("penawaranId", k.getPenawaran() == null ? null : k.getPenawaran().getPenawaranId());
        boolean tersedia = statusId(b) == STATUS_TERSEDIA && stok(b) >= k.getJumlah();
        m.put("tersedia", tersedia);
        m.put("barang", barang(b));
        return m;
    }

    public static Map<String, Object> pesananItem(PesananItem i) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("pesananItemId", i.getPesananItemId());
        m.put("barangId", i.getBarangId());
        m.put("sellerId", i.getSellerId());
        m.put("namaSeller", i.getNamaSeller());
        m.put("namaBarang", i.getNamaBarang());
        m.put("img", i.getImg());
        m.put("hargaSatuan", i.getHargaSatuan());
        m.put("jumlah", i.getJumlah());
        m.put("subtotal", i.getHargaSatuan() * i.getJumlah());
        m.put("dariTawaran", i.isDariTawaran());
        return m;
    }

    public static Map<String, Object> pesanan(Pesanan p, boolean denganItem) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("pesananId", p.getPesananId());
        m.put("kode", String.format("ASX-%06d", p.getPesananId()));
        m.put("grup", p.getGrup());
        m.put("sellerId", p.getSellerId());
        m.put("namaSeller", p.getNamaSeller());
        m.put("status", p.getStatus());
        m.put("metodeBayar", p.getMetodeBayar());
        m.put("bank", p.getBank());
        m.put("kodeBayar", p.getKodeBayar());
        m.put("kartuAkhir", p.getKartuAkhir());
        m.put("total", p.getTotal());
        m.put("alamat", p.getAlamat());
        m.put("catatan", p.getCatatan());
        m.put("createdAt", p.getCreatedAt());
        m.put("batasBayar", p.getBatasBayar());
        m.put("dibayarAt", p.getDibayarAt());
        m.put("kurir", p.getKurir());
        m.put("resi", p.getResi());
        m.put("alasanBatal", p.getAlasanBatal());
        m.put("dikonfirmasiAt", p.getDikonfirmasiAt());
        m.put("disiapkanAt", p.getDisiapkanAt());
        m.put("dikirimAt", p.getDikirimAt());
        m.put("selesaiAt", p.getSelesaiAt());
        m.put("buyer", user(p.getBuyer()));
        m.put("jumlahBarang", p.getItems().stream().mapToInt(PesananItem::getJumlah).sum());
        if (denganItem) {
            m.put("items", p.getItems().stream().map(MarketMapper::pesananItem).collect(Collectors.toList()));
        } else if (!p.getItems().isEmpty()) {
            m.put("itemPertama", pesananItem(p.getItems().get(0)));
        }
        return m;
    }

    public static Map<String, Object> ulasan(Ulasan u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("ulasanId", u.getUlasanId());
        m.put("pesananItemId", u.getPesananItemId());
        m.put("barangId", u.getBarangId());
        m.put("bintang", u.getBintang());
        m.put("komentar", u.getKomentar());
        m.put("createdAt", u.getCreatedAt());
        m.put("namaBuyer", u.getBuyer() == null ? null : u.getBuyer().getNama());
        return m;
    }

    public static Map<String, Object> pemberitahuan(Pemberitahuan p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getPemberitahuanId());
        m.put("tipe", p.getTipe());
        m.put("judul", p.getJudul());
        m.put("pesan", p.getPesan());
        m.put("tautan", p.getTautan());
        m.put("dibaca", p.isDibaca());
        m.put("createdAt", p.getCreatedAt());
        return m;
    }

    public static <T> List<Map<String, Object>> list(List<T> items, java.util.function.Function<T, Map<String, Object>> f) {
        return items.stream().map(f).collect(Collectors.toList());
    }
}
