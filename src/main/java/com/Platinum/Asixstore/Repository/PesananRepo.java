package com.Platinum.Asixstore.Repository;

import com.Platinum.Asixstore.Entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import javax.transaction.Transactional;
import java.util.Collection;
import java.util.List;

@Repository
@Transactional
public interface PesananRepo extends JpaRepository<Pesanan, Integer> {
    List<Pesanan> findByBuyerUserIdOrderByPesananIdDesc(int buyerId);

    List<Pesanan> findBySellerIdOrderByPesananIdDesc(int sellerId);

    List<Pesanan> findByGrupOrderByPesananIdAsc(String grup);
}
