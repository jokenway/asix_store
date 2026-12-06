package com.Platinum.Asixstore.Service;

import com.Platinum.Asixstore.Entity.Pemberitahuan;
import com.Platinum.Asixstore.Entity.User;
import com.Platinum.Asixstore.Repository.PemberitahuanRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import javax.transaction.Transactional;
import java.util.Date;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class PemberitahuanService {
    @Autowired
    PemberitahuanRepo repo;
    @Autowired
    CurrentUser currentUser;

    public void kirim(User ke, String tipe, String judul, String pesan, String tautan) {
        Pemberitahuan p = new Pemberitahuan();
        p.setUser(ke);
        p.setTipe(tipe);
        p.setJudul(judul);
        p.setPesan(pesan);
        p.setTautan(tautan);
        p.setDibaca(false);
        p.setCreatedAt(new Date());
        repo.save(p);
    }

    public List<Map<String, Object>> daftar() {
        User me = currentUser.get();
        return MarketMapper.list(repo.findTop50ByUserUserIdOrderByPemberitahuanIdDesc(me.getUserId()), MarketMapper::pemberitahuan);
    }

    public long jumlahBaru() {
        return repo.countByUserUserIdAndDibacaFalse(currentUser.get().getUserId());
    }

    public void baca(int id) {
        User me = currentUser.get();
        Pemberitahuan p = repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notifikasi tidak ditemukan."));
        if (p.getUser().getUserId() != me.getUserId()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bukan notifikasimu.");
        p.setDibaca(true);
    }

    public void bacaSemua() {
        repo.findByUserUserIdAndDibacaFalse(currentUser.get().getUserId()).forEach(p -> p.setDibaca(true));
    }
}
