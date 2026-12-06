package com.Platinum.Asixstore.Service;

import com.Platinum.Asixstore.Dto.MarketRequest;
import com.Platinum.Asixstore.Entity.Barang;
import com.Platinum.Asixstore.Entity.KeranjangItem;
import com.Platinum.Asixstore.Entity.Penawaran;
import com.Platinum.Asixstore.Entity.User;
import com.Platinum.Asixstore.Repository.BarangRepo;
import com.Platinum.Asixstore.Repository.KeranjangItemRepo;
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
public class KeranjangService {
    @Autowired
    KeranjangItemRepo repo;
    @Autowired
    BarangRepo barangRepo;
    @Autowired
    CurrentUser currentUser;

    private static ResponseStatusException bad(String msg) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
    }

    private KeranjangItem milikku(int itemId, User buyer) {
        KeranjangItem k = repo.findById(itemId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item tidak ada di keranjang."));
        if (k.getBuyer().getUserId() != buyer.getUserId()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bukan keranjangmu.");
        return k;
    }

    public List<Map<String, Object>> daftar() {
        User buyer = currentUser.get();
        return MarketMapper.list(repo.findByBuyerUserIdOrderByItemIdDesc(buyer.getUserId()), MarketMapper::keranjang);
    }

    public int jumlahItem() {
        return repo.findByBuyerUserIdOrderByItemIdDesc(currentUser.get().getUserId()).stream().mapToInt(KeranjangItem::getJumlah).sum();
    }

    public long totalHarga() {
        return repo.findByBuyerUserIdOrderByItemIdDesc(currentUser.get().getUserId()).stream()
                .mapToLong(k -> (k.getHargaDeal() != null ? k.getHargaDeal() : MarketMapper.hargaEfektif(k.getBarang())) * k.getJumlah())
                .sum();
    }

    public Map<String, Object> tambah(MarketRequest.Keranjang req) {
        User buyer = currentUser.buyer();
        if (req.getBarangId() == null) throw bad("Barang belum dipilih.");
        Barang barang = barangRepo.findByBarangId(req.getBarangId());
        if (barang == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Barang tidak ditemukan.");
        if (barang.getUser().getUserId() == buyer.getUserId()) throw bad("Kamu tidak bisa membeli barang sendiri.");
        if (MarketMapper.statusId(barang) != MarketMapper.STATUS_TERSEDIA) throw bad("Barang ini sudah tidak tersedia.");
        int tambah = req.getJumlah() == null ? 1 : req.getJumlah();
        if (tambah < 1) throw bad("Jumlah minimal 1.");
        int stok = MarketMapper.stok(barang);

        KeranjangItem k = repo.findFirstByBuyerUserIdAndBarangBarangIdAndPenawaranIsNull(buyer.getUserId(), barang.getBarangId());
        int total = (k == null ? 0 : k.getJumlah()) + tambah;
        if (total > stok) throw bad("Stok hanya tersisa " + stok + (k == null ? "." : ", dan " + k.getJumlah() + " sudah ada di keranjangmu."));
        if (k == null) {
            k = new KeranjangItem();
            k.setBuyer(buyer);
            k.setBarang(barang);
            k.setCreatedAt(new Date());
        }
        k.setJumlah(total);
        repo.save(k);
        return MarketMapper.keranjang(k);
    }

    public Map<String, Object> ubahJumlah(int itemId, Integer jumlah) {
        User buyer = currentUser.get();
        KeranjangItem k = milikku(itemId, buyer);
        if (k.getPenawaran() != null) throw bad("Jumlah barang hasil tawar tidak bisa diubah.");
        if (jumlah == null || jumlah < 1) throw bad("Jumlah minimal 1.");
        int stok = MarketMapper.stok(k.getBarang());
        if (jumlah > stok) throw bad("Stok hanya tersisa " + stok + ".");
        k.setJumlah(jumlah);
        return MarketMapper.keranjang(k);
    }

    public void hapus(int itemId) {
        User buyer = currentUser.get();
        KeranjangItem k = milikku(itemId, buyer);
        if (k.getPenawaran() != null && PenawaranService.DITERIMA.equals(k.getPenawaran().getStatus())) {
            k.getPenawaran().setStatus(PenawaranService.DIBATALKAN);
            k.getPenawaran().setUpdatedAt(new Date());
        }
        repo.delete(k);
    }

    void tambahDariPenawaran(Penawaran p) {
        KeranjangItem k = new KeranjangItem();
        k.setBuyer(p.getBuyer());
        k.setBarang(p.getBarang());
        k.setJumlah(p.getJumlah());
        k.setHargaDeal(p.getHargaDeal());
        k.setPenawaran(p);
        k.setCreatedAt(new Date());
        repo.save(k);
    }
}
