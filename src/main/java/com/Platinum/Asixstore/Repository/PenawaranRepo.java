package com.Platinum.Asixstore.Repository;

import com.Platinum.Asixstore.Entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import javax.transaction.Transactional;
import java.util.Collection;
import java.util.List;

@Repository
@Transactional
public interface PenawaranRepo extends JpaRepository<Penawaran, Integer> {
    List<Penawaran> findByBarangUserUserIdOrderByUpdatedAtDesc(int sellerId);
    List<Penawaran> findByBuyerUserIdOrderByUpdatedAtDesc(int buyerId);
    List<Penawaran> findByBarangBarangIdAndBuyerUserIdAndStatusIn(int barangId, int buyerId, Collection<String> status);
    long countByBarangUserUserIdAndStatus(int sellerId, String status);
    List<Penawaran> findByBarangBarangIdAndStatusIn(int barangId, Collection<String> status);
    void deleteByBarangBarangId(int barangId);
}
