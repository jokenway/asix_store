package com.Platinum.Asixstore.Dto;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

/** Body JSON untuk endpoint fitur keranjang, tawar, dan pesanan. */
public class MarketRequest {

    @Getter
    @Setter
    public static class Tawar {
        private Integer jumlah;
        private Long hargaTawar;
    }

    @Getter
    @Setter
    public static class Balas {
        private Long hargaBalik;
    }

    @Getter
    @Setter
    public static class Keranjang {
        private Integer barangId;
        private Integer jumlah;
    }

    @Getter
    @Setter
    public static class Checkout {
        private List<Integer> itemIds;
        /** TUNAI | KARTU | VIRTUAL_ACCOUNT | TRANSFER_BANK */
        private String metodeBayar;
        /** BCA | BNI | BRI | MANDIRI (untuk VA dan transfer) */
        private String bank;
        /** Hanya 4 digit terakhir kartu; nomor kartu lengkap tidak pernah dikirim ke server. */
        private String kartuAkhir;
        private String alamat;
        private String catatan;
    }

    @Getter
    @Setter
    public static class Kirim {
        private String kurir;
        private String resi;
    }

    @Getter
    @Setter
    public static class Batal {
        private String alasan;
    }

    @Getter
    @Setter
    public static class Ulas {
        private Integer bintang;
        private String komentar;
    }
}
