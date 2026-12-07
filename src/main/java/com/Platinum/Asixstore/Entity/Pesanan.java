package com.Platinum.Asixstore.Entity;

import lombok.Getter;
import lombok.Setter;

import javax.persistence.*;
import java.util.Date;
import java.util.ArrayList;
import java.util.List;

/**
 * Pesanan hasil checkout. Pembayaran hanya simulasi (dummy).
 * Satu pesanan selalu berisi barang dari SATU penjual; checkout dengan beberapa
 * penjual dipecah menjadi beberapa pesanan yang berbagi satu kode grup.
 * Status: MENUNGGU_PEMBAYARAN | DIBAYAR | BAYAR_DI_TEMPAT
 *       | DIKONFIRMASI | DISIAPKAN | DIKIRIM | SELESAI | DIBATALKAN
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
    /** Penjual pemilik semua barang di pesanan ini. */
    @Column(name = "seller_id")
    private int sellerId;
    @Column(name = "nama_seller")
    private String namaSeller;
    /** Menandai pesanan-pesanan yang lahir dari satu checkout yang sama. */
    @Column(name = "grup")
    private String grup;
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
    @Column(name = "kurir")
    private String kurir;
    @Column(name = "resi")
    private String resi;
    @Column(name = "alasan_batal", length = 300)
    private String alasanBatal;
    @Column(name = "dikonfirmasi_at")
    private Date dikonfirmasiAt;
    @Column(name = "disiapkan_at")
    private Date disiapkanAt;
    @Column(name = "dikirim_at")
    private Date dikirimAt;
    @Column(name = "selesai_at")
    private Date selesaiAt;
    @OneToMany(mappedBy = "pesanan", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<PesananItem> items = new ArrayList<>();
}
