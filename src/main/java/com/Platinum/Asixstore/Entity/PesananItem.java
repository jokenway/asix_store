package com.Platinum.Asixstore.Entity;

import lombok.Getter;
import lombok.Setter;

import javax.persistence.*;
import java.util.Date;

/** Salinan data barang saat checkout, supaya riwayat tetap utuh walau barang diubah/dihapus. */
@Entity
@Table(name = "pesanan_item")
@Getter
@Setter
public class PesananItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "pesanan_item_id")
    private int pesananItemId;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pesanan_id", nullable = false)
    private Pesanan pesanan;
    @Column(name = "barang_id")
    private int barangId;
    @Column(name = "seller_id")
    private int sellerId;
    @Column(name = "nama_seller")
    private String namaSeller;
    @Column(name = "nama_barang")
    private String namaBarang;
    @Lob
    @Column(name = "img")
    private byte[] img;
    @Column(name = "harga_satuan")
    private long hargaSatuan;
    @Column(name = "jumlah")
    private int jumlah;
    @Column(name = "dari_tawaran")
    private boolean dariTawaran;
}
