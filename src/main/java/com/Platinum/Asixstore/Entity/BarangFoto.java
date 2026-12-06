package com.Platinum.Asixstore.Entity;

import lombok.Getter;
import lombok.Setter;

import javax.persistence.*;
import java.util.Date;

/** Foto tambahan untuk satu barang (foto utama tetap di barang_table.barang_img). */
@Entity
@Table(name = "barang_foto")
@Getter
@Setter
public class BarangFoto {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "foto_id")
    private int fotoId;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "barang_id", nullable = false)
    private Barang barang;
    @Lob
    @Column(name = "img")
    private byte[] img;
    @Column(name = "created_at")
    private Date createdAt;
}
