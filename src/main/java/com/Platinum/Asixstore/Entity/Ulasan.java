package com.Platinum.Asixstore.Entity;

import lombok.Getter;
import lombok.Setter;

import javax.persistence.*;
import java.util.Date;

/**
 * Ulasan pembeli untuk satu barang yang sudah diterimanya.
 * Terikat ke pesanan_item, jadi hanya bisa ditulis oleh orang yang benar-benar
 * membeli barang itu, dan hanya satu kali per pembelian.
 */
@Entity
@Table(name = "ulasan", uniqueConstraints = @UniqueConstraint(columnNames = {"pesanan_item_id"}))
@Getter
@Setter
public class Ulasan {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ulasan_id")
    private int ulasanId;
    /** Satu ulasan untuk satu baris pembelian. */
    @Column(name = "pesanan_item_id", nullable = false)
    private int pesananItemId;
    @Column(name = "barang_id", nullable = false)
    private int barangId;
    @Column(name = "seller_id", nullable = false)
    private int sellerId;
    @ManyToOne(optional = false)
    @JoinColumn(name = "buyer_id", nullable = false)
    private User buyer;
    /** 1 sampai 5. */
    @Column(name = "bintang", nullable = false)
    private int bintang;
    @Column(name = "komentar", length = 1000)
    private String komentar;
    @Column(name = "created_at")
    private Date createdAt;
}
