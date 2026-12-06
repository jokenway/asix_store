package com.Platinum.Asixstore.Entity;

import lombok.Getter;
import lombok.Setter;

import javax.persistence.*;
import java.util.Date;

/** Notifikasi untuk pembeli maupun penjual. "tautan" adalah rute di frontend. */
@Entity
@Table(name = "pemberitahuan")
@Getter
@Setter
public class Pemberitahuan {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "pemberitahuan_id")
    private int pemberitahuanId;
    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
    @Column(name = "tipe")
    private String tipe;
    @Column(name = "judul")
    private String judul;
    @Column(name = "pesan", length = 500)
    private String pesan;
    @Column(name = "tautan")
    private String tautan;
    @Column(name = "dibaca")
    private boolean dibaca;
    @Column(name = "created_at")
    private Date createdAt;
}
