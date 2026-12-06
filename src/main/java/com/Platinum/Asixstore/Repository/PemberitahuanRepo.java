package com.Platinum.Asixstore.Repository;

import com.Platinum.Asixstore.Entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import javax.transaction.Transactional;
import java.util.Collection;
import java.util.List;

@Repository
@Transactional
public interface PemberitahuanRepo extends JpaRepository<Pemberitahuan, Integer> {
    List<Pemberitahuan> findTop50ByUserUserIdOrderByPemberitahuanIdDesc(int userId);
    List<Pemberitahuan> findByUserUserIdAndDibacaFalse(int userId);
    long countByUserUserIdAndDibacaFalse(int userId);
}
