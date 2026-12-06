// Validasi kartu hanya di browser (pembayaran simulasi). Nomor lengkap tidak pernah dikirim ke server.

/** Algoritma Luhn: memeriksa digit cek nomor kartu. */
export function luhn(num) {
  const digits = String(num).replace(/\D/g, '')
  if (digits.length < 13 || digits.length > 19) return false
  let sum = 0
  let dbl = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i])
    if (dbl) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
    dbl = !dbl
  }
  return sum % 10 === 0
}

/** "MM/YY" belum lewat dibanding tanggal `now`. */
export function masaBerlakuValid(exp, now = new Date()) {
  const m = /^(\d{2})\/(\d{2})$/.exec(String(exp))
  if (!m) return false
  const mm = Number(m[1])
  const yy = 2000 + Number(m[2])
  if (mm < 1 || mm > 12) return false
  return yy > now.getFullYear() || (yy === now.getFullYear() && mm >= now.getMonth() + 1)
}
