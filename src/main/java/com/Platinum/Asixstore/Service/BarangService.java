package com.Platinum.Asixstore.Service;

import com.Platinum.Asixstore.Dto.BarangDto;
import com.Platinum.Asixstore.Entity.*;
import com.Platinum.Asixstore.Repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import javax.transaction.Transactional;
import java.io.IOException;
import java.util.Date;
import java.util.List;
import java.util.Locale;

@Service
public class BarangService {
    @Autowired
    BarangRepo barangRepo;
    @Autowired
    UserRepo userRepo;

    @Autowired
    RoleRepo roleRepo;
    @Autowired
    StatusRepo statusRepo;
    @Autowired
    BarangFotoRepo barangFotoRepo;
    @Autowired
    WishlistRepo wishlistRepo;
    @Autowired
    KeranjangItemRepo keranjangItemRepo;
    @Autowired
    PenawaranRepo penawaranRepo;
    @Autowired
    UlasanRepo ulasanRepo;

    @Autowired
    ViewBarangRepo viewBarangRepo;

    @Autowired
    StatusMasterRepo statusMasterRepo;

    public Authentication authentication() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth;
    }

    public Barang submit_barang(int userId, BarangDto barangDto) throws IOException {

        // Batas 4 barang aktif per penjual sudah dihapus (sekarang ada stok per barang).
        validasi(barangDto);
        {
            Barang barang = new Barang();
            User user = userRepo.findById(userId);
            barangDto.setUserId(userId);
            barang.setUser(user);
            List<Status> getStatus = statusRepo.findByStatusId(1);
            barang.setStatus(getStatus);
            barang.setNamaBarang(barangDto.getNamaBarang());
            barang.setMerk(barangDto.getMerk());
            barang.setSeri(barangDto.getSeri());
            barang.setDeskripsi(barangDto.getDeskripsi());
            barang.setTipeBarang(barangDto.getTipeBarang().toUpperCase(Locale.ROOT));
            barang.setBarangImg(GambarValidator.wajibGambar(barangDto.getBarangImg(), "Foto barang"));
            barang.setHargaBarang(barangDto.getHargaBarang());
            barang.setHargaTawar(barangDto.getHargaBarang());
            barang.setStok(normalisasiStok(barangDto.getStok()));
            barang.setHargaDiskon(normalisasiDiskon(barangDto.getHargaDiskon(), barangDto.getHargaBarang()));
            barang.setCreatedAt(new Date());
            return barangRepo.save(barang);
        }
    }

    /** Validasi data wajib barang. Melempar 400 dengan pesan yang bisa ditampilkan ke user. */
    private void validasi(BarangDto d) {
        if (d.getNamaBarang() == null || d.getNamaBarang().trim().isEmpty()) throw bad("Nama barang wajib diisi.");
        if (d.getNamaBarang().trim().length() > 120) throw bad("Nama barang maksimal 120 karakter.");
        if (d.getMerk() == null || d.getMerk().trim().isEmpty()) throw bad("Merk wajib diisi.");
        String tipe = d.getTipeBarang() == null ? "" : d.getTipeBarang().trim().toUpperCase(Locale.ROOT);
        if (!tipe.equals("GITAR") && !tipe.equals("AKSESORIS")) throw bad("Tipe barang harus GITAR atau AKSESORIS.");
        if (d.getHargaBarang() == null || d.getHargaBarang() <= 0) throw bad("Harga harus lebih dari 0.");
        if (d.getHargaBarang() > 1_000_000_000L) throw bad("Harga terlalu besar.");
        if (d.getStok() != null && d.getStok() < 0) throw bad("Stok tidak boleh negatif.");
        d.setNamaBarang(d.getNamaBarang().trim());
        d.setTipeBarang(tipe);
    }

    private static org.springframework.web.server.ResponseStatusException bad(String msg) {
        return new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST, msg);
    }

    private Integer normalisasiStok(Integer stok) {
        return stok == null || stok < 0 ? 1 : stok;
    }

    // Diskon hanya berlaku bila lebih kecil dari harga normal.
    private Long normalisasiDiskon(Long diskon, Long harga) {
        if (diskon == null || diskon <= 0 || harga == null || diskon >= harga) return null;
        return diskon;
    }


    @Modifying
    public boolean delete_barang(int barangId) {
        Barang barang = barangRepo.findByBarangId(barangId);
        if (barang != null) {
            // Bersihkan data fitur baru yang menunjuk ke barang ini.
            barangFotoRepo.deleteByBarangBarangId(barangId);
            wishlistRepo.deleteByBarangBarangId(barangId);
            keranjangItemRepo.deleteByBarangBarangId(barangId);
            penawaranRepo.deleteByBarangBarangId(barangId);
            ulasanRepo.deleteByBarangId(barangId);
            statusMasterRepo.deleteNative(barangId);
            barangRepo.deleteById(barangId);
            return true;
        } else {
            return false;
        }
    }

    public Barang display_barang_byId(int barangId) throws IOException {
        return barangRepo.findByBarangId(barangId);
    }

    public void edit_barang(int barangId, int userId, BarangDto barangDto) throws IOException {
        validasi(barangDto);
        Barang barang = barangRepo.findByBarangId(barangId);
        // Pemilik barang tidak diubah di sini (dulu userId dari URL bisa memindahkan barang ke akun lain).
        barang.setNamaBarang(barangDto.getNamaBarang().trim());
        barang.setMerk(barangDto.getMerk().trim());
        barang.setSeri(barangDto.getSeri());
        barang.setDeskripsi(barangDto.getDeskripsi());
        barang.setTipeBarang(barangDto.getTipeBarang().toUpperCase(Locale.ROOT));
        // Foto opsional saat update: tanpa file baru, foto lama dipertahankan.
        if (barangDto.getBarangImg() != null && !barangDto.getBarangImg().isEmpty()) {
            barang.setBarangImg(GambarValidator.wajibGambar(barangDto.getBarangImg(), "Foto barang"));
        }
        barang.setHargaBarang(barangDto.getHargaBarang());
        barang.setHargaTawar(barangDto.getHargaBarang());
        barang.setStok(normalisasiStok(barangDto.getStok()));
        barang.setHargaDiskon(normalisasiDiskon(barangDto.getHargaDiskon(), barangDto.getHargaBarang()));
        // Stok diisi ulang → barang kembali tersedia; stok habis → terjual.
        int statusBaru = barang.getStok() > 0 ? 1 : 2;
        barang.setStatus(statusRepo.findByStatusId(statusBaru));
        barangRepo.save(barang);
    }


}
