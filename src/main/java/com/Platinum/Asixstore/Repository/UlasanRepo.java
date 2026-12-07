package com.Platinum.Asixstore.Repository;

import com.Platinum.Asixstore.Entity.Ulasan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import javax.transaction.Transactional;
import java.util.List;

@Repository
@Transactional
public interface UlasanRepo extends JpaRepository<Ulasan, Integer> {
    List<Ulasan> findByBarangIdOrderByUlasanIdDesc(int barangId);

    Ulasan findFirstByPesananItemId(int pesananItemId);

    List<Ulasan> findByPesananItemIdIn(List<Integer> pesananItemIds);

    void deleteByBarangId(int barangId);

    long countByBarangId(int barangId);

    @Query("select coalesce(avg(u.bintang), 0) from Ulasan u where u.barangId = ?1")
    double rataRata(int barangId);

    @Query("select coalesce(avg(u.bintang), 0) from Ulasan u where u.sellerId = ?1")
    double rataRataPenjual(int sellerId);

    long countBySellerId(int sellerId);
}
