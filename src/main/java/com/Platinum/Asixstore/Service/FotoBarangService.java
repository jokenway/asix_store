package com.Platinum.Asixstore.Service;

import com.Platinum.Asixstore.Entity.Barang;
import com.Platinum.Asixstore.Entity.BarangFoto;
import com.Platinum.Asixstore.Entity.User;
import com.Platinum.Asixstore.Repository.BarangFotoRepo;
import com.Platinum.Asixstore.Repository.BarangRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.transaction.Transactional;
import java.io.IOException;
import java.util.*;

@Service
@Transactional
public class FotoBarangService {
    public static final int MAKS_FOTO_TAMBAHAN = 4;

    @Autowired
    BarangFotoRepo repo;
    @Autowired
    BarangRepo barangRepo;
    @Autowired
    CurrentUser currentUser;

    public List<Map<String, Object>> daftar(int barangId) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (BarangFoto f : repo.findByBarangBarangIdOrderByFotoIdAsc(barangId)) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("fotoId", f.getFotoId());
            m.put("img", f.getImg());
            out.add(m);
        }
        return out;
    }

    private Barang barangMilikku(int barangId) {
        User me = currentUser.get();
        Barang b = barangRepo.findByBarangId(barangId);
        if (b == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Barang tidak ditemukan.");
        if (b.getUser().getUserId() != me.getUserId()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bukan barangmu.");
        return b;
    }

    public List<Map<String, Object>> unggah(int barangId, MultipartFile[] files) throws IOException {
        Barang b = barangMilikku(barangId);
        if (files == null || files.length == 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pilih foto yang akan diunggah.");
        long ada = repo.countByBarangBarangId(barangId);
        if (ada + files.length > MAKS_FOTO_TAMBAHAN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Maksimal " + MAKS_FOTO_TAMBAHAN + " foto tambahan per barang.");
        }
        // Validasi semua file dulu, supaya tidak ada yang tersimpan sebagian.
        List<byte[]> isi = new ArrayList<>();
        for (MultipartFile file : files) {
            if (!file.isEmpty()) isi.add(GambarValidator.wajibGambar(file, "Foto"));
        }
        for (byte[] bytes : isi) {
            BarangFoto f = new BarangFoto();
            f.setBarang(b);
            f.setImg(bytes);
            f.setCreatedAt(new Date());
            repo.save(f);
        }
        return daftar(barangId);
    }

    public void hapus(int fotoId) {
        BarangFoto f = repo.findById(fotoId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Foto tidak ditemukan."));
        barangMilikku(f.getBarang().getBarangId());
        repo.delete(f);
    }
}
