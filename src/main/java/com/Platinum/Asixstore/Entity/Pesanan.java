package com.Platinum.Asixstore.Entity;

import lombok.Getter;
import lombok.Setter;

import javax.persistence.*;
import java.util.Date;
import java.util.ArrayList;
import java.util.List;

/**
 * Pesanan hasil checkout. Pembayaran hanya simulasi (dummy).
 * Status: MENUNGGU_PEMBAYARAN | DIBAYAR | BAYAR_DI_TEMPAT | DIBATALKAN
 * Metode: TUNAI | KARTU | VIRTUAL_ACCOUNT | TRANSFER_BANK
 */
@Entity
@Table(name = "pesanan")
@Getter
@Setter
public class Pesanan {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "pesanan_id")
    private int pesananId;
    @ManyToOne(optional = false)
    @JoinColumn(name = "buyer_id", nullable = false)
    private User buyer;
    @Column(name = "metode_bayar")
    private String metodeBayar;
    @Column(name = "status")
    private String status;
    @Column(name = "total")
    private long total;
    @Column(name = "kode_bayar")
    private String kodeBayar;
    @Column(name = "bank")
    private String bank;
    @Column(name = "kartu_akhir")
    private String kartuAkhir;
    @Column(name = "alamat", length = 500)
    private String alamat;
    @Column(name = "catatan", length = 500)
    private String catatan;
    @Column(name = "created_at")
    private Date createdAt;
    @Column(name = "batas_bayar")
    private Date batasBayar;
    @Column(name = "dibayar_at")
    private Date dibayarAt;
    @OneToMany(mappedBy = "pesanan", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<PesananItem> items = new ArrayList<>();
}
