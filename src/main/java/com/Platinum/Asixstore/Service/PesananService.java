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

/**
 * Checkout, pembayaran simulasi, dan perjalanan pesanan sampai diterima pembeli.
 * Tidak ada uang sungguhan yang diproses.
 *
 * Satu checkout dipecah menjadi satu pesanan per penjual. Semua pesanan dari
 * checkout yang sama berbagi satu kode grup dan satu pembayaran, tapi perjalanan
 * pengirimannya berjalan sendiri-sendiri.
 */
@Service
@Transactional
public class PesananService {
    public static final String MENUNGGU_PEMBAYARAN = "MENUNGGU_PEMBAYARAN";
    public static final String DIBAYAR = "DIBAYAR";
    public static final String BAYAR_DI_TEMPAT = "BAYAR_DI_TEMPAT";
    public static final String DIKONFIRMASI = "DIKONFIRMASI";
    public static final String DISIAPKAN = "DISIAPKAN";
    public static final String DIKIRIM = "DIKIRIM";
    public static final String SELESAI = "SELESAI";
    public static final String DIBATALKAN = "DIBATALKAN";

    /** Status saat penjual boleh mulai memproses: sudah dibayar, atau COD. */
    private static final List<String> SIAP_DIPROSES = Arrays.asList(DIBAYAR, BAYAR_DI_TEMPAT);
    /** Selama masih di salah satu status ini, pesanan boleh dibatalkan kedua pihak. */
    private static final List<String> BISA_DIBATALKAN =
            Arrays.asList(MENUNGGU_PEMBAYARAN, BAYAR_DI_TEMPAT, DIBAYAR, DIKONFIRMASI, DISIAPKAN);

    private static final List<String> METODE = Arrays.asList("TUNAI", "KARTU", "VIRTUAL_ACCOUNT", "TRANSFER_BANK");
    private static final List<String> KURIR = Arrays.asList("JNE", "J&T", "SICEPAT", "POS", "ANTERAJA", "GOSEND", "DIANTAR SENDIRI");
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
    UserRepo userRepo;
    @Autowired
    CurrentUser currentUser;
    @Autowired
    PemberitahuanService notif;
    @Autowired
    PenawaranService penawaranService;
    @Autowired
    UlasanService ulasanService;

    private static ResponseStatusException bad(String msg) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
    }

    private static String rp(long n) {
        return PenawaranService.rp(n);
    }

    public static String kode(int pesananId) {
        return String.format("ASX-%06d", pesananId);
    }

    // ------------------------------------------------------------------ checkout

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

        // Ambil isi keranjang yang dipilih, kelompokkan per penjual (urutan tetap).
        Map<Integer, List<KeranjangItem>> perPenjual = new LinkedHashMap<>();
        for (Integer id : new LinkedHashSet<>(req.getItemIds())) {
            KeranjangItem k = keranjangRepo.findById(id)
                    .orElseThrow(() -> bad("Ada barang yang sudah tidak ada di keranjang. Muat ulang halaman."));
            if (k.getBuyer().getUserId() != buyer.getUserId()) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bukan keranjangmu.");
            }
            Barang b = k.getBarang();
            if (MarketMapper.statusId(b) != MarketMapper.STATUS_TERSEDIA || MarketMapper.stok(b) < k.getJumlah()) {
                throw bad(b.getNamaBarang() + " stoknya tidak mencukupi. Ubah jumlahnya dulu.");
            }
            perPenjual.computeIfAbsent(b.getUser().getUserId(), x -> new ArrayList<>()).add(k);
        }

        String grup = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Date sekarang = new Date();
        Date batasBayar = new Date(sekarang.getTime() + 24L * 60 * 60 * 1000);
        List<Pesanan> dibuat = new ArrayList<>();
        List<KeranjangItem> semuaItem = new ArrayList<>();
        Set<Barang> habis = new LinkedHashSet<>();
        long totalGrup = 0;

        for (Map.Entry<Integer, List<KeranjangItem>> e : perPenjual.entrySet()) {
            List<KeranjangItem> isi = e.getValue();
            User seller = isi.get(0).getBarang().getUser();

            Pesanan p = new Pesanan();
            p.setBuyer(buyer);
            p.setSellerId(seller.getUserId());
            p.setNamaSeller(seller.getNama());
            p.setGrup(grup);
            p.setMetodeBayar(metode);
            p.setAlamat(req.getAlamat().trim());
            p.setCatatan(req.getCatatan() == null ? null : req.getCatatan().trim());
            p.setCreatedAt(sekarang);

            long total = 0;
            for (KeranjangItem k : isi) {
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
            totalGrup += total;

            switch (metode) {
                case "KARTU":
                    p.setKartuAkhir(req.getKartuAkhir());
                    p.setStatus(DIBAYAR);
                    p.setDibayarAt(sekarang);
                    break;
                case "TUNAI":
                    p.setStatus(BAYAR_DI_TEMPAT);
                    break;
                default:
                    p.setBank(bank);
                    p.setStatus(MENUNGGU_PEMBAYARAN);
                    p.setBatasBayar(batasBayar);
            }
            pesananRepo.save(p);
            dibuat.add(p);
            semuaItem.addAll(isi);
        }

        // Satu checkout = satu pembayaran, jadi semua pesanan memakai kode bayar yang sama.
        if (metode.equals("VIRTUAL_ACCOUNT")) {
            long telepon = Math.abs(buyer.getNoTelepon()) % 100000000L;
            String va = PREFIX_VA.get(bank) + String.format("%03d%08d", dibuat.get(0).getPesananId() % 1000, telepon);
            for (Pesanan p : dibuat) p.setKodeBayar(va);
        } else if (metode.equals("TRANSFER_BANK")) {
            for (Pesanan p : dibuat) p.setKodeBayar(REKENING.get(bank));
        }

        keranjangRepo.deleteAll(semuaItem);
        for (Barang b : habis) penawaranService.tutupKarenaStokHabis(b);
        for (Pesanan p : dibuat) {
            kabariPenjual(p, metode.equals("KARTU") ? "Pesanan baru sudah dibayar" : "Pesanan baru masuk",
                    p.getBuyer().getNama() + " memesan " + daftarBarang(p) + " (" + rp(p.getTotal()) + ").");
        }

        Map<String, Object> respons = new LinkedHashMap<>();
        respons.put("grup", grup);
        respons.put("totalGrup", totalGrup);
        respons.put("jumlahPesanan", dibuat.size());
        respons.put("pesanan", dibuat.stream().map(this::hasil).collect(Collectors.toList()));
        // Pesanan pertama disalin ke akar supaya tautan langsung ke satu pesanan tetap jalan.
        respons.putAll(hasil(dibuat.get(0)));
        return respons;
    }

    private static String daftarBarang(Pesanan p) {
        return p.getItems().stream().map(PesananItem::getNamaBarang).collect(Collectors.joining(", "));
    }

    private void kabariPenjual(Pesanan p, String judul, String isi) {
        User seller = userRepo.findById(p.getSellerId());
        if (seller == null) return;
        notif.kirim(seller, "PESANAN", judul + " · " + kode(p.getPesananId()), isi, "/toko?tab=penjualan");
    }

    private void kabariPembeli(Pesanan p, String judul, String isi) {
        notif.kirim(p.getBuyer(), "PESANAN", judul + " · " + kode(p.getPesananId()), isi, "/pesanan");
    }

    // ------------------------------------------------------------------ baca

    private Pesanan cari(int id) {
        return pesananRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pesanan tidak ditemukan."));
    }

    private Pesanan milikPembeli(int id) {
        Pesanan p = cari(id);
        if (p.getBuyer().getUserId() != currentUser.get().getUserId()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bukan pesananmu.");
        }
        return p;
    }

    private Pesanan milikPenjual(int id) {
        Pesanan p = cari(id);
        if (p.getSellerId() != currentUser.seller().getUserId()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bukan pesanan di tokomu.");
        }
        return p;
    }

    public List<Map<String, Object>> daftar() {
        User me = currentUser.get();
        return MarketMapper.list(pesananRepo.findByBuyerUserIdOrderByPesananIdDesc(me.getUserId()),
                p -> MarketMapper.pesanan(p, false));
    }

    /**
     * Bentuk respons baku sebuah pesanan, lengkap dengan keadaan ulasannya.
     * Dipakai semua endpoint supaya hasil sesudah aksi sama isinya dengan hasil GET.
     */
    private Map<String, Object> hasil(Pesanan p) {
        User me = currentUser.get();
        boolean pembeli = p.getBuyer().getUserId() == me.getUserId();
        Map<String, Object> m = MarketMapper.pesanan(p, true);
        m.put("sebagaiPenjual", !pembeli && p.getSellerId() == me.getUserId());
        lengkapiUlasan(m, p, pembeli);
        return m;
    }

    /**
     * Tempelkan keadaan ulasan ke tiap baris barang: sudah diulas yang mana, dan
     * mana yang boleh diulas sekarang (hanya pesanan selesai, dan hanya oleh pembelinya).
     */
    @SuppressWarnings("unchecked")
    private void lengkapiUlasan(Map<String, Object> m, Pesanan p, boolean sebagaiPembeli) {
        Object isi = m.get("items");
        if (!(isi instanceof List)) return;
        List<Map<String, Object>> items = (List<Map<String, Object>>) isi;
        List<Integer> ids = items.stream()
                .map(i -> (Integer) i.get("pesananItemId")).collect(Collectors.toList());
        Map<Integer, Ulasan> sudah = ulasanService.untukItem(ids);
        boolean selesai = SELESAI.equals(p.getStatus());
        for (Map<String, Object> i : items) {
            Ulasan u = sudah.get((Integer) i.get("pesananItemId"));
            i.put("ulasan", u == null ? null : MarketMapper.ulasan(u));
            i.put("bisaUlas", sebagaiPembeli && selesai && u == null);
        }
    }

    public Map<String, Object> detail(int id) {
        User me = currentUser.get();
        Pesanan p = cari(id);
        boolean pembeli = p.getBuyer().getUserId() == me.getUserId();
        boolean penjual = p.getSellerId() == me.getUserId();
        if (!pembeli && !penjual) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bukan pesananmu.");
        return hasil(p);
    }

    /** Untuk penjual: pesanan yang masuk ke tokonya. */
    public List<Map<String, Object>> penjualan() {
        User seller = currentUser.seller();
        return MarketMapper.list(pesananRepo.findBySellerIdOrderByPesananIdDesc(seller.getUserId()), this::hasil);
    }

    // ------------------------------------------------------------------ pembayaran

    /** Simulasi: tandai pembayaran VA/transfer. Satu checkout dibayar sekaligus. */
    public Map<String, Object> bayar(int id) {
        Pesanan p = milikPembeli(id);
        if (!MENUNGGU_PEMBAYARAN.equals(p.getStatus())) throw bad("Pesanan ini tidak menunggu pembayaran.");
        Date sekarang = new Date();
        for (Pesanan s : sekelompok(p)) {
            if (!MENUNGGU_PEMBAYARAN.equals(s.getStatus())) continue;
            s.setStatus(DIBAYAR);
            s.setDibayarAt(sekarang);
            kabariPenjual(s, "Pembayaran diterima",
                    s.getBuyer().getNama() + " sudah membayar " + rp(s.getTotal()) + ". Mohon konfirmasi pesanannya.");
        }
        return hasil(p);
    }

    /** Pesanan lain dari checkout yang sama (termasuk dirinya sendiri). */
    private List<Pesanan> sekelompok(Pesanan p) {
        if (p.getGrup() == null) return Collections.singletonList(p);
        List<Pesanan> grup = pesananRepo.findByGrupOrderByPesananIdAsc(p.getGrup());
        return grup.isEmpty() ? Collections.singletonList(p) : grup;
    }

    // ------------------------------------------------------------------ langkah penjual

    public Map<String, Object> konfirmasi(int id) {
        Pesanan p = milikPenjual(id);
        if (!SIAP_DIPROSES.contains(p.getStatus())) {
            throw bad(MENUNGGU_PEMBAYARAN.equals(p.getStatus())
                    ? "Pesanan ini belum dibayar."
                    : "Pesanan ini sudah dikonfirmasi.");
        }
        p.setStatus(DIKONFIRMASI);
        p.setDikonfirmasiAt(new Date());
        kabariPembeli(p, "Pesanan dikonfirmasi penjual",
                p.getNamaSeller() + " menerima pesananmu dan akan segera menyiapkan barangnya.");
        return hasil(p);
    }

    public Map<String, Object> siapkan(int id) {
        Pesanan p = milikPenjual(id);
        if (!DIKONFIRMASI.equals(p.getStatus())) throw bad("Pesanan ini belum dikonfirmasi.");
        p.setStatus(DISIAPKAN);
        p.setDisiapkanAt(new Date());
        kabariPembeli(p, "Barang sedang disiapkan",
                p.getNamaSeller() + " sudah menyiapkan " + daftarBarang(p) + " dan siap mengirimkannya.");
        return hasil(p);
    }

    public Map<String, Object> kirim(int id, MarketRequest.Kirim req) {
        Pesanan p = milikPenjual(id);
        if (!DISIAPKAN.equals(p.getStatus())) throw bad("Tandai barang sudah disiapkan dulu.");
        String kurir = req == null || req.getKurir() == null ? "" : req.getKurir().trim().toUpperCase();
        if (!KURIR.contains(kurir)) throw bad("Pilih jasa kirim.");
        String resi = req.getResi() == null ? "" : req.getResi().trim();
        boolean antarSendiri = kurir.equals("DIANTAR SENDIRI");
        if (!antarSendiri && resi.length() < 5) throw bad("Isi nomor resi (minimal 5 karakter).");
        if (resi.length() > 50) throw bad("Nomor resi terlalu panjang.");

        p.setStatus(DIKIRIM);
        p.setKurir(kurir);
        p.setResi(antarSendiri && resi.isEmpty() ? null : resi);
        p.setDikirimAt(new Date());
        kabariPembeli(p, "Pesanan dikirim", antarSendiri
                ? p.getNamaSeller() + " mengantar sendiri pesananmu."
                : "Dikirim lewat " + kurir + (resi.isEmpty() ? "." : ", nomor resi " + resi + "."));
        return hasil(p);
    }

    // ------------------------------------------------------------------ penerimaan & pembatalan

    public Map<String, Object> terima(int id) {
        Pesanan p = milikPembeli(id);
        if (!DIKIRIM.equals(p.getStatus())) throw bad("Pesanan ini belum dikirim.");
        p.setStatus(SELESAI);
        p.setSelesaiAt(new Date());
        // COD baru lunas saat barang sampai di tangan pembeli.
        if (p.getDibayarAt() == null) p.setDibayarAt(p.getSelesaiAt());
        kabariPenjual(p, "Barang diterima pembeli",
                p.getBuyer().getNama() + " sudah menerima pesanannya. Penjualan selesai.");
        return hasil(p);
    }

    /** Pembeli maupun penjual boleh membatalkan selama barang belum dikirim. */
    public Map<String, Object> batal(int id, MarketRequest.Batal req) {
        User me = currentUser.get();
        Pesanan p = cari(id);
        boolean pembeli = p.getBuyer().getUserId() == me.getUserId();
        boolean penjual = p.getSellerId() == me.getUserId();
        if (!pembeli && !penjual) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bukan pesananmu.");
        if (DIBATALKAN.equals(p.getStatus())) throw bad("Pesanan ini sudah dibatalkan.");
        if (!BISA_DIBATALKAN.contains(p.getStatus())) {
            throw bad(SELESAI.equals(p.getStatus())
                    ? "Pesanan yang sudah selesai tidak bisa dibatalkan."
                    : "Barang sudah dikirim, pesanan tidak bisa dibatalkan.");
        }
        String alasan = req == null || req.getAlasan() == null ? null : req.getAlasan().trim();
        if (alasan != null && alasan.length() > 300) throw bad("Alasan terlalu panjang.");

        p.setStatus(DIBATALKAN);
        p.setAlasanBatal(alasan == null || alasan.isEmpty() ? null : alasan);
        kembalikanStok(p);

        String oleh = pembeli ? "pembeli" : "penjual";
        String ekor = p.getAlasanBatal() == null ? "" : " Alasan: " + p.getAlasanBatal();
        if (pembeli) {
            kabariPenjual(p, "Pesanan dibatalkan " + oleh, p.getBuyer().getNama() + " membatalkan pesanannya." + ekor);
        } else {
            kabariPembeli(p, "Pesanan dibatalkan " + oleh, p.getNamaSeller() + " membatalkan pesananmu." + ekor);
        }
        return hasil(p);
    }

    private void kembalikanStok(Pesanan p) {
        for (PesananItem it : p.getItems()) {
            Barang b = barangRepo.findByBarangId(it.getBarangId());
            if (b == null) continue;
            b.setStok(MarketMapper.stok(b) + it.getJumlah());
            if (MarketMapper.statusId(b) == MarketMapper.STATUS_TERJUAL) {
                b.setStatus(statusRepo.findByStatusId(MarketMapper.STATUS_TERSEDIA));
            }
        }
    }
}
