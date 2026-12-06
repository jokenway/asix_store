package com.Platinum.Asixstore.Entity;

import lombok.Getter;
import lombok.Setter;

import javax.persistence.*;
import java.util.Date;

/**
 * Tawar-menawar antara satu pembeli dan penjual untuk satu barang.
 * Status: MENUNGGU_PENJUAL → (DITERIMA | DITOLAK | MENUNGGU_PEMBELI)
 *         MENUNGGU_PEMBELI → (DITERIMA | DITOLAK)
 *         DITERIMA → SELESAI (setelah checkout) | DIBATALKAN (dihapus dari keranjang)
 *         MENUNGGU_PENJUAL → DIBATALKAN (pembeli menarik tawaran)
 * Semua harga adalah harga per unit.
 */
@Entity
@Table(name = "penawaran")
@Getter
@Setter
public class Penawaran {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "penawaran_id")
    private int penawaranId;
    @ManyToOne(optional = false)
    @JoinColumn(name = "barang_id", nullable = false)
    private Barang barang;
    @ManyToOne(optional = false)
    @JoinColumn(name = "buyer_id", nullable = false)
    private User buyer;
    @Column(name = "jumlah")
    private int jumlah;
    @Column(name = "harga_awal")
    private long hargaAwal;
    @Column(name = "harga_tawar")
    private long hargaTawar;
    @Column(name = "harga_balik")
    private Long hargaBalik;
    @Column(name = "harga_deal")
    private Long hargaDeal;
    @Column(name = "status")
    private String status;
    @Column(name = "created_at")
    private Date createdAt;
    @Column(name = "updated_at")
    private Date updatedAt;
}
