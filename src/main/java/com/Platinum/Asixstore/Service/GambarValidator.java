package com.Platinum.Asixstore.Service;

import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;

/**
 * Memastikan file unggahan benar-benar gambar dengan memeriksa "magic bytes" di awal file,
 * bukan sekadar nama file atau Content-Type yang bisa dipalsukan.
 * Hanya JPEG, PNG, GIF, dan WebP yang diterima (SVG ditolak karena bisa berisi skrip).
 */
public final class GambarValidator {
    private GambarValidator() {}

    public static boolean isGambar(byte[] b) {
        if (b == null || b.length < 12) return false;
        boolean jpeg = (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF;
        boolean png = (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G';
        boolean gif = b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8';
        boolean webp = b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
        return jpeg || png || gif || webp;
    }

    /** Membaca isi file dan menolak (400) bila bukan gambar. */
    public static byte[] wajibGambar(MultipartFile file, String label) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " wajib diisi.");
        }
        byte[] bytes = file.getBytes();
        if (!isGambar(bytes)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " harus berupa gambar JPG, PNG, GIF, atau WebP.");
        }
        return bytes;
    }
}
