package com.Platinum.Asixstore.Controller;

import com.Platinum.Asixstore.Dto.BarangDto;
import com.Platinum.Asixstore.Dto.TransaksiDto;
import com.Platinum.Asixstore.Entity.Barang;
import com.Platinum.Asixstore.Entity.Transaksi;
import com.Platinum.Asixstore.Repository.BarangRepo;
import com.Platinum.Asixstore.Repository.TransaksiRepo;
import com.Platinum.Asixstore.Repository.UserRepo;
import com.Platinum.Asixstore.Service.TransaksiService;
import com.Platinum.Asixstore.Service.ViewBarangService;
import com.Platinum.Asixstore.Service.ViewDaftarBeliService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import javax.transaction.Transactional;

@RestController
@Transactional
public class TransaksiController {
    @Autowired
    TransaksiService transaksiService;
    @Autowired
    TransaksiRepo transaksiRepo;
    @Autowired
    ViewDaftarBeliService viewDaftarBeliService;
    @Autowired
    BarangRepo barangRepo;
    @Autowired
    UserRepo userRepo;

    public Authentication authentication() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth;
    }

    // ---------------------------------------------------------------------------------------------
    // Alur tawar versi lama (satu tawaran per barang, mengubah status barang jadi DITAWAR) diganti
    // oleh /penawaran, /keranjang, dan /pesanan di MarketController. Endpoint lama dinonaktifkan karena
    // siapa pun bisa "mengunci" barang lewat /barang/tawar, dan /transaksi menerima userId sembarang.
    // ---------------------------------------------------------------------------------------------
    private static final String PINDAH = "Endpoint ini sudah tidak dipakai. Gunakan /penawaran, /keranjang, dan /pesanan.";

    @GetMapping("/transaksi/{userId}/{barangId}")
    public ResponseEntity<?> transaksi_seller_buyer(@PathVariable("barangId") int barangId, @PathVariable("userId") int userId) {
        return new ResponseEntity<>(PINDAH, HttpStatus.GONE);
    }

    @DeleteMapping ("/transaksi/tolak/{userId}/{barangId}")
    public ResponseEntity<?> transaksi_tolak(@PathVariable("barangId")int barangId, @PathVariable("userId") int userId){
        return new ResponseEntity<>(PINDAH, HttpStatus.GONE);
    }

    @PutMapping("/barang/tawar/{barangId}") // tawar barang untuk buyer
    public ResponseEntity<?> beli_tawar_harga(@PathVariable("barangId") int barangId, BarangDto barangDto) {
        return new ResponseEntity<>(PINDAH, HttpStatus.GONE);
    }

    @RequestMapping(value = "/daftar-beli/{userIdBuyer}/{statusBarang}", method = RequestMethod.GET)
    public ResponseEntity<?> display_daftarbeliBuyer(@PathVariable("userIdBuyer") int userIdBuyer, @PathVariable("statusBarang") String statusBarang) {
        com.Platinum.Asixstore.Entity.User me = userRepo.findByEmail(String.valueOf(authentication().getPrincipal()));
        if (me == null || me.getUserId() != userIdBuyer) {
            return new ResponseEntity<>("Kamu hanya bisa melihat daftar belimu sendiri", HttpStatus.FORBIDDEN);
        }
        return new ResponseEntity<>(viewDaftarBeliService.display_daftar_beli(userIdBuyer, statusBarang), HttpStatus.ACCEPTED);
    }

    @GetMapping("/transaksi-detail/{barangId}")
    public ResponseEntity<?> transaksi_byBarangId(@PathVariable("barangId") int barangId) {
        if (authentication().getPrincipal().toString().equalsIgnoreCase(barangRepo.findByBarangId(barangId).getUser().getEmail())) {
            return new ResponseEntity<>(transaksiService.view_transaksi_BarangId(barangId), HttpStatus.ACCEPTED);
        } else {
            return new ResponseEntity<>("Don't have any Access", HttpStatus.NO_CONTENT);
        }
    }

}