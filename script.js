// ===== TOKO ATK (login demo, bukan pengamanan nyata) =====

// ----- Data -----
const AKUN = { admin: 'admin123' };
const PRODUK_AWAL = [
  { nama: 'Buku Tulis Binder', harga: 35000, stok: 50 },
  { nama: 'Pulpen', harga: 5000, stok: 100 },
  { nama: 'Pensil', harga: 3000, stok: 80 },
  { nama: 'Penggaris', harga: 5000, stok: 30 },
  { nama: 'Kertas HVS 3 lembar', harga: 2000, stok: 20 },
  { nama: 'Penghapus', harga: 3000, stok: 40 },
  { nama: 'Spidol Snowman', harga: 10000, stok: 25 },
  { nama: 'Stapler', harga: 20000, stok: 15 },
  { nama: 'Gunting', harga: 8000, stok: 20 },
  { nama: 'Lem Kertas', harga: 30000, stok: 35 }
];

const halaman = document.body.dataset.page;
const role = sessionStorage.getItem('role');

// ----- Fungsi bantuan -----
const $ = (id) => document.getElementById(id);
const buat = (tag, isi = {}) => Object.assign(document.createElement(tag), isi);
const rupiah = (angka) => 'Rp' + angka.toLocaleString('id-ID');

let timerPesan;
const pesan = (teks) => {
  const el = $('pesan');
  if (!el) return;
  el.textContent = teks;
  clearTimeout(timerPesan);
  timerPesan = setTimeout(() => { el.textContent = ''; }, 4000);
};

const baca = (kunci, awal) => JSON.parse(localStorage.getItem(kunci)) ?? awal;
const simpan = (kunci, nilai) => localStorage.setItem(kunci, JSON.stringify(nilai));
const ambilProduk = () => {
  const data = baca('produk_v2', []);
  return data.length ? data : structuredClone(PRODUK_AWAL);
};
const ambilPenjualan = () => baca('penjualan', []);
const hitungTotal = (daftar) => daftar.reduce((total, item) => total + item.total, 0);

const tombolHapus = (aksi) =>
  buat('button', { textContent: 'Hapus', className: 'hapus', onclick: aksi });

function isiTabel(id, daftarBaris) {
  $(id).replaceChildren(...daftarBaris.map((kolom) => {
    const tr = buat('tr');
    kolom.forEach((nilai) => {
      const td = buat('td');
      td.append(nilai);
      tr.append(td);
    });
    return tr;
  }));
}

// ----- Keranjang -----
function tampilkanKeranjang(keranjang) {
  isiTabel('keranjang', keranjang.map((item, i) => [
    item.nama,
    item.jumlah,
    rupiah(item.total),
    tombolHapus(() => {
      keranjang.splice(i, 1);
      tampilkanKeranjang(keranjang);
    })
  ]));

  $('total').textContent = `Total: ${rupiah(hitungTotal(keranjang))}`;
}

function tambahKeranjang(keranjang, produk, tambahan) {
  const lama = keranjang.find((item) => item.nama === produk.nama);
  const jumlah = (lama ? lama.jumlah : 0) + tambahan;

  if (jumlah > produk.stok) return pesan('Stok tidak cukup.');

  const total = jumlah * produk.harga;

  if (lama) Object.assign(lama, { jumlah, total });
  else keranjang.push({ nama: produk.nama, jumlah, total });

  pesan(`${produk.nama} masuk keranjang.`);
  tampilkanKeranjang(keranjang);
}

function catatPenjualan(keranjang, pencatat) {
  const data = ambilProduk();

  const tersedia = keranjang.every((item) =>
    data.some((p) => p.nama === item.nama && p.stok >= item.jumlah));

  if (!keranjang.length || !tersedia) {
    pesan('Keranjang kosong atau stok sudah berubah.');
    return false;
  }

  keranjang.forEach((item) => {
    data.find((p) => p.nama === item.nama).stok -= item.jumlah;
  });

  simpan('produk_v2', data);

  simpan('penjualan', [...ambilPenjualan(), {
    waktu: new Date().toLocaleString('id-ID'),
    barang: keranjang.map((item) => `${item.nama} x${item.jumlah}`).join(', '),
    kasir: pencatat,
    total: hitungTotal(keranjang)
  }]);

  keranjang.length = 0;
  tampilkanKeranjang(keranjang);
  return true;
}

// ----- Login dan menu -----
function halamanLogin() {
  $('formLogin').onsubmit = (e) => {
    e.preventDefault();

    const nama = $('username').value.trim().toLowerCase();

    if (!Object.hasOwn(AKUN, nama) || AKUN[nama] !== $('password').value) {
      return pesan('Username atau password salah.');
    }

    sessionStorage.setItem('role', nama);
    location.href = 'index.html';
  };
}

function tampilkanMenu() {
  const menu = [
    ['index', 'Beranda'],
    ['kasir', 'Kasir'],
    ['produk', 'Produk'],
    ['laporan', 'Laporan']
  ];

  const nav = document.querySelector('nav');

  menu.forEach(([file, teks]) => nav.append(buat('a', {
    href: `${file}.html`,
    textContent: teks,
    className: file === halaman ? 'aktif' : ''
  })));

  nav.append(buat('button', {
    textContent: `Keluar (${role})`,
    onclick: () => {
      sessionStorage.removeItem('role');
      location.href = 'login.html';
    }
  }));
}

// ----- Beranda -----
function halamanBeranda() {
  const jual = ambilPenjualan();

  [
    ['Jumlah produk', ambilProduk().length],
    ['Stok menipis', ambilProduk().filter((p) => p.stok < 10).length],
    ['Transaksi', jual.length],
    ['Omzet', rupiah(hitungTotal(jual))]
  ].forEach(([judul, nilai]) => {
    const kartu = buat('section');
    kartu.append(judul, buat('h2', { textContent: nilai }));
    $('ringkasan').append(kartu);
  });
}

// ----- Kasir -----
function halamanKasir() {
  const keranjang = [];

  const pilihan = () => $('pilih').replaceChildren(...ambilProduk().map((p) =>
    new Option(`${p.nama} - ${rupiah(p.harga)} (stok ${p.stok})`, p.nama)));

  $('formKasir').onsubmit = (e) => {
    e.preventDefault();

    const produk = ambilProduk().find((p) => p.nama === $('pilih').value);

    if (produk) tambahKeranjang(keranjang, produk, Number($('jumlah').value));
  };

  $('tombolBayar').onclick = () => {
    const uang = Number($('bayar').value);
    const total = hitungTotal(keranjang);

    if (uang < total) return pesan('Uang kurang.');
    if (!catatPenjualan(keranjang, role)) return;

    pesan(`Berhasil. Kembalian: ${rupiah(uang - total)}`);
    $('bayar').value = '';
    pilihan();
  };

  pilihan();
  tampilkanKeranjang(keranjang);
}

// ----- Produk (dengan fitur Edit) -----
function halamanProduk() {
  const form = $('formProduk');
  const inputNama = form.elements['nama'];
  const inputHarga = form.elements['harga'];
  const inputStok = form.elements['stok'];
  const tombolSimpan = form.querySelector('button');
  let indexEdit = -1; // -1 = mode tambah, selain itu = sedang edit

  const modeTambah = () => {
    indexEdit = -1;
    form.reset();
    if (tombolSimpan) tombolSimpan.textContent = 'Simpan';
  };

  const mulaiEdit = (i) => {
    const p = ambilProduk()[i];
    inputNama.value = p.nama;
    inputHarga.value = p.harga;
    inputStok.value = p.stok;
    indexEdit = i;
    if (tombolSimpan) tombolSimpan.textContent = 'Update';
    inputNama.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const kolomAksi = (i) => {
    const tombolEdit = buat('button', {
      textContent: 'Edit',
      className: 'edit',
      type: 'button',
      onclick: () => mulaiEdit(i)
    });

    const kotak = buat('div', { className: 'aksi' });
    kotak.append(
      tombolEdit,
      tombolHapus(() => {
        if (!confirm('Hapus produk ini?')) return;

        const data = ambilProduk();
        data.splice(i, 1);
        simpan('produk_v2', data);
        modeTambah();
        tampilkan();
      })
    );
    return kotak;
  };

  function tampilkan() {
    isiTabel('tabelProduk',
      ambilProduk().map((p, i) => [p.nama, rupiah(p.harga), p.stok, kolomAksi(i)]));
  }

  form.onsubmit = (e) => {
    e.preventDefault();

    const baru = {
      nama: inputNama.value.trim(),
      harga: Number(inputHarga.value),
      stok: Number(inputStok.value)
    };

    const data = ambilProduk();
    const kembar = data.findIndex((p) => p.nama.toLowerCase() === baru.nama.toLowerCase());

    if (indexEdit >= 0) {
      if (kembar >= 0 && kembar !== indexEdit) {
        alert('Nama produk sudah dipakai produk lain.');
        return;
      }
      data[indexEdit] = baru;
    } else if (kembar >= 0) {
      data[kembar] = baru; // nama sama = ubah harga/stok (perilaku lama)
    } else {
      data.push(baru);
    }

    simpan('produk_v2', data);
    modeTambah();
    tampilkan();
  };

  tampilkan();
}

// ----- Laporan -----
function halamanLaporan() {
  const tampilkan = () => {
    const jual = ambilPenjualan();

    isiTabel('tabelLaporan', jual.map((x, i) => [
      x.waktu,
      x.barang,
      x.kasir,
      rupiah(x.total),
      tombolHapus(() => {
        if (!confirm('Yakin ingin menghapus laporan ini?')) return;

        const data = ambilPenjualan();
        data.splice(i, 1);
        simpan('penjualan', data);
        tampilkan();
      })
    ]));

    $('omzet').textContent = `Total omzet: ${rupiah(hitungTotal(jual))}`;
  };

  tampilkan();
}

// ----- Jalankan -----
const HALAMAN = {
  index: halamanBeranda,
  kasir: halamanKasir,
  produk: halamanProduk,
  laporan: halamanLaporan
};

if (halaman === 'login') halamanLogin();
else if (role !== 'admin') location.replace('login.html');
else {
  tampilkanMenu();
  HALAMAN[halaman]();
}