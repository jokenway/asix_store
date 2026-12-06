package com.Platinum.Asixstore.Entity;

import lombok.Getter;
import lombok.Setter;

import javax.persistence.*;
import java.util.Date;

@Entity
@Table(name = "keranjang_item")
@Getter
@Setter
public class KeranjangItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "item_id")
    private int itemId;
    @ManyToOne(optional = false)
    @JoinColumn(name = "buyer_id", nullable = false)
    private User buyer;
    @ManyToOne(optional = false)
    @JoinColumn(name = "barang_id", nullable = false)
    private Barang barang;
    @Column(name = "jumlah")
    private int jumlah;
    /** Harga hasil tawar (per unit). Null berarti memakai harga barang saat ini. */
    @Column(name = "harga_deal")
    private Long hargaDeal;
    @ManyToOne
    @JoinColumn(name = "penawaran_id")
    private Penawaran penawaran;
    @Column(name = "created_at")
    private Date createdAt;
}
