package com.Platinum.Asixstore.Repository;

import com.Platinum.Asixstore.Entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import javax.transaction.Transactional;
import java.util.Collection;
import java.util.List;

@Repository
@Transactional
public interface WishlistRepo extends JpaRepository<Wishlist, Integer> {
    List<Wishlist> findByUserUserIdOrderByWishlistIdDesc(int userId);
    Wishlist findFirstByUserUserIdAndBarangBarangId(int userId, int barangId);
    void deleteByBarangBarangId(int barangId);
}
