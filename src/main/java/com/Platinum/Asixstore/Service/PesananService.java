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

/** Checkout dan pembayaran simulasi. Tidak ada uang sungguhan yang diproses. */
@Service
@Transactional
public class PesananService {
    public static final String MENUNGGU_PEMBAYARAN = "MENUNGGU_PEMBAYARAN";
    public static final String DIBAYAR = "DIBAYAR";
    public static final String BAYAR_DI_TEMPAT = "BAYAR_DI_TEMPAT";
    public static final String DIBATALKAN = "DIBATALKAN";

    private static final List<String> METODE = Arrays.asList("TUNAI", "KARTU", "VIRTUAL_ACCOUNT", "TRANSFER_BANK");
    private static final Map<String, String> PREFIX_VA = new HashMap<>();
    private static final Map<String, String> REKENING = new HashMap<>();
    static {
        PREFIX_VA.put("BCA", "39358");
        PREFIX_VA.put("BNI", "8808");
        PREFIX_VA.put("BRI", "26215");
        PREFIX_VA.put("MANDIRI", "89508");
        REKENING.put("BCA", "123 456 7890");
        REKENING.put("BNI", "0987 654 321");
        REKENING.put("BRI", "0123 0100 4567 508");
        REKENING.put("MANDIRI", "137 00 1234567 8");
    }

    @Autowired
    PesananRepo pesananRepo;
    @Autowired
    PesananItemRepo pesananItemRepo;
    @Autowired
    KeranjangItemRepo keranjangRepo;
    @Autowired
    BarangRepo barangRepo;
    @Autowired
    StatusRepo statusRepo;
    @Autowired
    CurrentUser currentUser;
    @Autowired
    PemberitahuanService notif;
    @Autowired
    PenawaranService penawaranService;

    private static ResponseStatusException bad(String msg) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
    }

    private static String rp(long n) {
        return PenawaranService.rp(n);
    }

    public Map<String, Object> checkout(MarketRequest.Checkout req) {
        User buyer = currentUser.buyer();
        if (req.getItemIds() == null || req.getItemIds().isEmpty()) throw bad("Pilih minimal satu barang.");
        String metode = req.getMetodeBayar() == null ? "" : req.getMetodeBayar().toUpperCase();
        if (!METODE.contains(metode)) throw bad("Pilih metode pembayaran.");
        String bank = req.getBank() == null ? null : req.getBank().toUpperCase();
        if ((metode.equals("VIRTUAL_ACCOUNT") || metode.equals("TRANSFER_BANK")) && !PREFIX_VA.containsKey(bank)) {
            throw bad("Pilih bank tujuan.");
        }
        if (metode.equals("KARTU") && (req.getKartuAkhir() == null || !req.getKartuAkhir().matches("\\d{4}"))) {
            throw bad("Data kartu tidak lengkap.");
        }
        if (req.getAlamat() == null || req.getAlamat().trim().length() < 5) throw bad("Isi alamat pengiriman.");

        List<KeranjangItem> items = new ArrayList<>();
        for (Integer id : new LinkedHashSet<>(req.getItemIds())) {
            KeranjangItem k = keranjangRepo.findById(id).orElseThrow(() -> bad("Ada barang yang sudah tidak ada di keranjang. Muat ulang halaman."));
            if (k.getBuyer().getUserId() != buyer.getUserId()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bukan keranjangmu.");
            Barang b = k.getBarang();
            if (MarketMapper.statusId(b) != MarketMapper.STATUS_TERSEDIA || MarketMapper.stok(b) < k.getJumlah()) {
                throw bad(b.getNamaBarang() + " stoknya tidak mencukupi. Ubah jumlahnya dulu.");
            }
            items.add(k);
        }

        Pesanan p = new Pesanan();
        p.setBuyer(buyer);
        p.setMetodeBayar(metode);
        p.setAlamat(req.getAlamat().trim());
        p.setCatatan(req.getCatatan() == null ? null : req.getCatatan().trim());
        p.setCreatedAt(new Date());
        long total = 0;
        Set<Barang> habis = new LinkedHashSet<>();
        for (KeranjangItem k : items) {
            Barang b = k.getBarang();
            long harga = k.getHargaDeal() != null ? k.getHargaDeal() : MarketMapper.hargaEfektif(b);
            PesananItem it = new PesananItem();
            it.setPesanan(p);
            it.setBarangId(b.getBarangId());
            it.setSellerId(b.getUser().getUserId());
            it.setNamaSeller(b.getUser().getNama());
            it.setNamaBarang(b.getNamaBarang());
            it.setImg(b.getBarangImg());
            it.setHargaSatuan(harga);
            it.setJumlah(k.getJumlah());
            it.setDariTawaran(k.getPenawaran() != null);
            p.getItems().add(it);
            total += harga * k.getJumlah();

            // Stok langsung dipotong saat checkout supaya tidak terjual dua kali.
            b.setStok(MarketMapper.stok(b) - k.getJumlah());
            if (b.getStok() <= 0) {
                b.setStatus(statusRepo.findByStatusId(MarketMapper.STATUS_TERJUAL));
                habis.add(b);
            }
            if (k.getPenawaran() != null) {
                k.getPenawaran().setStatus(PenawaranService.SELESAI);
                k.getPenawaran().setUpdatedAt(new Date());
            }
        }
        p.setTotal(total);

        switch (metode) {
            case "KARTU":
                p.setKartuAkhir(req.getKartuAkhir());
                p.setStatus(DIBAYAR);
                p.setDibayarAt(new Date());
                break;
            case "TUNAI":
                p.setStatus(BAYAR_DI_TEMPAT);
                break;
            default:
                p.setBank(bank);
                p.setStatus(MENUNGGU_PEMBAYARAN);
                p.setBatasBayar(new Date(System.currentTimeMillis() + 24L * 60 * 60 * 1000));
        }
        pesananRepo.save(p);
        if (metode.equals("VIRTUAL_ACCOUNT")) {
            long telepon = Math.abs(buyer.getNoTelepon()) % 100000000L;
            p.setKodeBayar(PREFIX_VA.get(bank) + String.format("%03d%08d", p.getPesananId() % 1000, telepon));
        } else if (metode.equals("TRANSFER_BANK")) {
            p.setKodeBayar(REKENING.get(bank));
        }

        keranjangRepo.deleteAll(items);
        for (Barang b : habis) penawaranService.tutupKarenaStokHabis(b);
        kabariPenjual(p, metode.equals("KARTU") ? "Pesanan baru sudah dibayar" : "Pesanan baru masuk");
        return MarketMapper.pesanan(p, true);
    }

    private void kabariPenjual(Pesanan p, String judul) {
        Map<Integer, List<PesananItem>> perPenjual = p.getItems().stream().collect(Collectors.groupingBy(PesananItem::getSellerId));
        perPenjual.forEach((sellerId, list) -> {
            Barang contoh = barangRepo.findByBarangId(list.get(0).getBarangId());
            if (contoh == null) return;
            String nama = list.stream().map(PesananItem::getNamaBarang).collect(Collectors.joining(", "));
            long subtotal = list.stream().mapToLong(i -> i.getHargaSatuan() * i.getJumlah()).sum();
            notif.kirim(contoh.getUser(), "PESANAN", judul,
                    p.getBuyer().getNama() + " memesan " + nama + " (" + rp(subtotal) + ").", "/toko?tab=penjualan");
        });
    }

    private Pesanan milikPembeli(int id) {
        User me = currentUser.get();
        Pesanan p = pesananRepo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pesanan tidak ditemukan."));
        if (p.getBuyer().getUserId() != me.getUserId()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bukan pesananmu.");
        return p;
    }

    public List<Map<String, Object>> daftar() {
        User me = currentUser.get();
        return MarketMapper.list(pesananRepo.findByBuyerUserIdOrderByPesananIdDesc(me.getUserId()), p -> MarketMapper.pesanan(p, false));
    }

    public Map<String, Object> detail(int id) {
        User me = currentUser.get();
        Pesanan p = pesananRepo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pesanan tidak ditemukan."));
        boolean pembeli = p.getBuyer().getUserId() == me.getUserId();
        boolean penjual = p.getItems().stream().anyMatch(i -> i.getSellerId() == me.getUserId());
        if (!pembeli && !penjual) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bukan pesananmu.");
        return MarketMapper.pesanan(p, true);
    }

    /** Simulasi: tandai pesanan VA/transfer sebagai sudah dibayar. */
    public Map<String, Object> bayar(int id) {
        Pesanan p = milikPembeli(id);
        if (!MENUNGGU_PEMBAYARAN.equals(p.getStatus())) throw bad("Pesanan ini tidak menunggu pembayaran.");
        p.setStatus(DIBAYAR);
        p.setDibayarAt(new Date());
        kabariPenjual(p, "Pembayaran pesanan diterima");
        return MarketMapper.pesanan(p, true);
    }

    public Map<String, Object> batal(int id) {
        Pesanan p = milikPembeli(id);
        if (!MENUNGGU_PEMBAYARAN.equals(p.getStatus()) && !BAYAR_DI_TEMPAT.equals(p.getStatus())) {
            throw bad("Pesanan yang sudah dibayar tidak bisa dibatalkan.");
        }
        p.setStatus(DIBATALKAN);
        for (PesananItem it : p.getItems()) {
            Barang b = barangRepo.findByBarangId(it.getBarangId());
            if (b == null) continue;
            b.setStok(MarketMapper.stok(b) + it.getJumlah());
            if (MarketMapper.statusId(b) == MarketMapper.STATUS_TERJUAL) {
                b.setStatus(statusRepo.findByStatusId(MarketMapper.STATUS_TERSEDIA));
            }
        }
        kabariPenjual(p, "Pesanan dibatalkan pembeli");
        return MarketMapper.pesanan(p, true);
    }

    /** Untuk penjual: semua item yang terjual dari tokonya, beserta info pesanan. */
    public List<Map<String, Object>> penjualan() {
        User seller = currentUser.seller();
        return pesananItemRepo.findBySellerIdOrderByPesananItemIdDesc(seller.getUserId()).stream().map(i -> {
            Map<String, Object> m = MarketMapper.pesananItem(i);
            Pesanan p = i.getPesanan();
            m.put("pesananId", p.getPesananId());
            m.put("kode", String.format("ASX-%06d", p.getPesananId()));
            m.put("status", p.getStatus());
            m.put("metodeBayar", p.getMetodeBayar());
            m.put("createdAt", p.getCreatedAt());
            m.put("alamat", p.getAlamat());
            m.put("buyer", MarketMapper.user(p.getBuyer()));
            return m;
        }).collect(Collectors.toList());
    }
}
