package com.Platinum.Asixstore.Repository;

import com.Platinum.Asixstore.Entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import javax.transaction.Transactional;
import java.util.Collection;
import java.util.List;

@Repository
@Transactional
public interface KeranjangItemRepo extends JpaRepository<KeranjangItem, Integer> {
    List<KeranjangItem> findByBuyerUserIdOrderByItemIdDesc(int buyerId);
    KeranjangItem findFirstByBuyerUserIdAndBarangBarangIdAndPenawaranIsNull(int buyerId, int barangId);
    void deleteByBarangBarangId(int barangId);
}
