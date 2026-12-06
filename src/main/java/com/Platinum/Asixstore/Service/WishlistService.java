package com.Platinum.Asixstore.Service;

import com.Platinum.Asixstore.Entity.Barang;
import com.Platinum.Asixstore.Entity.User;
import com.Platinum.Asixstore.Entity.Wishlist;
import com.Platinum.Asixstore.Repository.BarangRepo;
import com.Platinum.Asixstore.Repository.WishlistRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import javax.transaction.Transactional;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional
public class WishlistService {
    @Autowired
    WishlistRepo repo;
    @Autowired
    BarangRepo barangRepo;
    @Autowired
    CurrentUser currentUser;

    public List<Map<String, Object>> daftar() {
        User me = currentUser.get();
        return repo.findByUserUserIdOrderByWishlistIdDesc(me.getUserId()).stream().map(w -> {
            Map<String, Object> m = MarketMapper.barang(w.getBarang());
            m.put("wishlistId", w.getWishlistId());
            return m;
        }).collect(Collectors.toList());
    }

    public List<Integer> ids() {
        return repo.findByUserUserIdOrderByWishlistIdDesc(currentUser.get().getUserId()).stream()
                .map(w -> w.getBarang().getBarangId()).collect(Collectors.toList());
    }

    public void tambah(int barangId) {
        User me = currentUser.get();
        if (repo.findFirstByUserUserIdAndBarangBarangId(me.getUserId(), barangId) != null) return;
        Barang b = barangRepo.findByBarangId(barangId);
        if (b == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Barang tidak ditemukan.");
        Wishlist w = new Wishlist();
        w.setUser(me);
        w.setBarang(b);
        w.setCreatedAt(new Date());
        repo.save(w);
    }

    public void hapus(int barangId) {
        Wishlist w = repo.findFirstByUserUserIdAndBarangBarangId(currentUser.get().getUserId(), barangId);
        if (w != null) repo.delete(w);
    }
}
