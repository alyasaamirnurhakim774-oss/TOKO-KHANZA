let daftarBarang = [];
let keranjang = [];


// ============================
// FORMAT RUPIAH
// ============================

function rupiah(angka) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(angka);
}


// ============================
// PINDAH HALAMAN
// ============================

function showPage(page) {

    document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById(page).classList.remove("hidden");

    if (page === "barang") {
        loadBarang();
    }

    if (page === "penjualan") {
        loadBarang();
    }

    if (page === "rekap") {
        loadRekap();
    }

    loadDashboard();
}


// ============================
// LOAD BARANG
// ============================

async function loadBarang() {

    const response = await fetch("/api/barang");

    daftarBarang = await response.json();

    tampilkanBarang();

    isiPilihanBarang();

    loadDashboard();
}


// ============================
// TAMPILKAN BARANG
// ============================

function tampilkanBarang() {

    const tabel = document.getElementById("tabelBarang");

    tabel.innerHTML = "";

    daftarBarang.forEach((barang, index) => {

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${barang.kode}</td>
            <td>${barang.nama}</td>
            <td>${barang.kategori}</td>
            <td>${rupiah(barang.harga_jual)}</td>
            <td>${barang.stok}</td>
            <td>${barang.satuan}</td>

            <td>
                <button onclick="editBarang(${barang.id})">
                    Edit
                </button>

                <button onclick="hapusBarang(${barang.id})">
                    Hapus
                </button>
            </td>
        `;

        tabel.appendChild(row);
    });
}


// ============================
// TAMBAH BARANG
// ============================

document.getElementById("formBarang").addEventListener("submit", async function(e) {

    e.preventDefault();

    const data = {

        kode: document.getElementById("kode").value,

        nama: document.getElementById("nama").value,

        kategori: document.getElementById("kategori").value,

        harga_beli: Number(
            document.getElementById("hargaBeli").value
        ),

        harga_jual: Number(
            document.getElementById("hargaJual").value
        ),

        stok: Number(
            document.getElementById("stok").value
        ),

        satuan: document.getElementById("satuan").value

    };

    const response = await fetch("/api/barang", {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(data)

    });

    const result = await response.json();

    if (!response.ok) {

        alert(result.error);

        return;
    }

    alert("Barang berhasil ditambahkan!");

    this.reset();

    loadBarang();

});


// ============================
// EDIT BARANG
// ============================

async function editBarang(id) {

    const barang = daftarBarang.find(
        item => item.id === id
    );

    if (!barang) return;

    const nama = prompt(
        "Nama barang:",
        barang.nama
    );

    if (nama === null) return;

    const hargaJual = prompt(
        "Harga jual:",
        barang.harga_jual
    );

    if (hargaJual === null) return;

    const stok = prompt(
        "Stok:",
        barang.stok
    );

    if (stok === null) return;

    const data = {

        kode: barang.kode,

        nama: nama,

        kategori: barang.kategori,

        harga_beli: barang.harga_beli,

        harga_jual: Number(hargaJual),

        stok: Number(stok),

        satuan: barang.satuan

    };

    const response = await fetch(
        `/api/barang/${id}`,
        {

            method: "PUT",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(data)

        }
    );

    const result = await response.json();

    alert(result.message);

    loadBarang();
}


// ============================
// HAPUS BARANG
// ============================

async function hapusBarang(id) {

    const yakin = confirm(
        "Yakin ingin menghapus barang ini?"
    );

    if (!yakin) return;

    const response = await fetch(
        `/api/barang/${id}`,
        {
            method: "DELETE"
        }
    );

    const result = await response.json();

    alert(result.message);

    loadBarang();
}


// ============================
// PILIH BARANG
// ============================

function isiPilihanBarang() {

    const select =
        document.getElementById("pilihBarang");

    select.innerHTML = "";

    daftarBarang
        .filter(barang => barang.stok > 0)
        .forEach(barang => {

            const option =
                document.createElement("option");

            option.value = barang.id;

            option.textContent =
                `${barang.nama} - ${rupiah(barang.harga_jual)} (Stok: ${barang.stok})`;

            select.appendChild(option);

        });
}


// ============================
// TAMBAH KE KERANJANG
// ============================

function tambahKeKeranjang() {

    const id =
        Number(document.getElementById("pilihBarang").value);

    const jumlah =
        Number(document.getElementById("jumlahJual").value);

    const barang =
        daftarBarang.find(item => item.id === id);

    if (!barang) {

        alert("Pilih barang terlebih dahulu.");

        return;
    }

    if (jumlah <= 0) {

        alert("Jumlah harus lebih dari 0.");

        return;
    }

    if (jumlah > barang.stok) {

        alert("Jumlah melebihi stok.");

        return;
    }


    const itemLama =
        keranjang.find(item => item.barang_id === id);

    if (itemLama) {

        if (itemLama.jumlah + jumlah > barang.stok) {

            alert("Jumlah melebihi stok.");

            return;
        }

        itemLama.jumlah += jumlah;

    } else {

        keranjang.push({

            barang_id: id,

            nama: barang.nama,

            harga: barang.harga_jual,

            jumlah: jumlah

        });

    }

    tampilkanKeranjang();

}


// ============================
// TAMPILKAN KERANJANG
// ============================

function tampilkanKeranjang() {

    const tabel =
        document.getElementById("keranjang");

    tabel.innerHTML = "";

    let total = 0;

    keranjang.forEach((item, index) => {

        const subtotal =
            item.harga * item.jumlah;

        total += subtotal;

        const row =
            document.createElement("tr");

        row.innerHTML = `

            <td>${index + 1}</td>

            <td>${item.nama}</td>

            <td>${rupiah(item.harga)}</td>

            <td>${item.jumlah}</td>

            <td>${rupiah(subtotal)}</td>

            <td>
                <button onclick="hapusKeranjang(${index})">
                    Hapus
                </button>
            </td>

        `;

        tabel.appendChild(row);

    });

    document.getElementById(
        "totalBelanja"
    ).textContent = rupiah(total);

}


// ============================
// HAPUS KERANJANG
// ============================

function hapusKeranjang(index) {

    keranjang.splice(index, 1);

    tampilkanKeranjang();

}


// ============================
// HITUNG KEMBALIAN
// ============================

function hitungKembalian() {

    let total = keranjang.reduce(
        (sum, item) =>
            sum + (item.harga * item.jumlah),
        0
    );

    const bayar =
        Number(
            document.getElementById("uangBayar").value
        );

    const kembalian =
        bayar - total;

    document.getElementById(
        "kembalian"
    ).textContent =
        rupiah(
            kembalian > 0 ? kembalian : 0
        );

}


// ============================
// PROSES PENJUALAN
// ============================

async function prosesPenjualan() {

    if (keranjang.length === 0) {

        alert("Keranjang masih kosong.");

        return;
    }

    const bayar =
        Number(
            document.getElementById("uangBayar").value
        );

    const total =
        keranjang.reduce(
            (sum, item) =>
                sum + item.harga * item.jumlah,
            0
        );

    if (bayar < total) {

        alert("Uang pembayaran kurang.");

        return;
    }


    const items =
        keranjang.map(item => ({

            barang_id: item.barang_id,

            jumlah: item.jumlah

        }));


    const response =
        await fetch("/api/penjualan", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                items: items,

                bayar: bayar

            })

        });


    const result =
        await response.json();


    if (!response.ok) {

        alert(result.error);

        return;
    }


    alert(
        `Transaksi berhasil!\n\n` +
        `Total: ${rupiah(result.total)}\n` +
        `Bayar: ${rupiah(result.bayar)}\n` +
        `Kembalian: ${rupiah(result.kembalian)}`
    );


    keranjang = [];

    document.getElementById(
        "uangBayar"
    ).value = "";

    document.getElementById(
        "kembalian"
    ).textContent = "Rp0";


    tampilkanKeranjang();

    loadBarang();

    loadRekap();

}


// ============================
// REKAP PENJUALAN
// ============================

async function loadRekap() {

    const response =
        await fetch("/api/penjualan");

    const data =
        await response.json();

    const tabel =
        document.getElementById("tabelRekap");

    tabel.innerHTML = "";

    data.forEach((transaksi, index) => {

        const row =
            document.createElement("tr");

        row.innerHTML = `

            <td>${index + 1}</td>

            <td>
                ${new Date(
                    transaksi.tanggal
                ).toLocaleString("id-ID")}
            </td>

            <td>${transaksi.barang}</td>

            <td>${rupiah(transaksi.total)}</td>

            <td>${rupiah(transaksi.bayar)}</td>

            <td>${rupiah(transaksi.kembalian)}</td>

        `;

        tabel.appendChild(row);

    });

}


// ============================
// DASHBOARD
// ============================

async function loadDashboard() {

    const barangResponse =
        await fetch("/api/barang");

    const barang =
        await barangResponse.json();


    const transaksiResponse =
        await fetch("/api/penjualan");

    const transaksi =
        await transaksiResponse.json();


    const totalBarang =
        barang.length;


    const totalStok =
        barang.reduce(
            (total, item) =>
                total + item.stok,
            0
        );


    const totalPendapatan =
        transaksi.reduce(
            (total, item) =>
                total + item.total,
            0
        );


    document.getElementById(
        "totalBarang"
    ).textContent = totalBarang;


    document.getElementById(
        "totalStok"
    ).textContent = totalStok;


    document.getElementById(
        "totalTransaksi"
    ).textContent = transaksi.length;


    document.getElementById(
        "totalPendapatan"
    ).textContent =
        rupiah(totalPendapatan);

}


// ============================
// DATA AWAL
// ============================

loadBarang();

loadDashboard();