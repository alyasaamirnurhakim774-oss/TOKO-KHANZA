const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ===============================
// DATABASE SQLITE
// ===============================

const db = new sqlite3.Database(
    path.join(__dirname, "toko.db"),
    (err) => {
        if (err) {
            console.error("Gagal membuka database:", err.message);
            process.exit(1);
        }

        console.log("Database SQLite berhasil terhubung.");

        // Buat tabel setelah database berhasil dibuka
        db.serialize(() => {

            db.run(`
                CREATE TABLE IF NOT EXISTS barang (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    kode TEXT UNIQUE NOT NULL,
                    nama TEXT NOT NULL,
                    kategori TEXT NOT NULL,
                    harga_beli INTEGER NOT NULL,
                    harga_jual INTEGER NOT NULL,
                    stok INTEGER NOT NULL,
                    satuan TEXT NOT NULL
                )
            `, (err) => {
                if (err) {
                    console.error("Gagal membuat tabel barang:", err.message);
                }
            });

            db.run(`
                CREATE TABLE IF NOT EXISTS penjualan (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    tanggal DATETIME DEFAULT CURRENT_TIMESTAMP,
                    total INTEGER NOT NULL,
                    bayar INTEGER NOT NULL,
                    kembalian INTEGER NOT NULL
                )
            `, (err) => {
                if (err) {
                    console.error("Gagal membuat tabel penjualan:", err.message);
                }
            });

            db.run(`
                CREATE TABLE IF NOT EXISTS detail_penjualan (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    penjualan_id INTEGER NOT NULL,
                    barang_id INTEGER NOT NULL,
                    jumlah INTEGER NOT NULL,
                    harga INTEGER NOT NULL,
                    subtotal INTEGER NOT NULL,
                    FOREIGN KEY (penjualan_id) REFERENCES penjualan(id),
                    FOREIGN KEY (barang_id) REFERENCES barang(id)
                )
            `, (err) => {
                if (err) {
                    console.error(
                        "Gagal membuat tabel detail_penjualan:",
                        err.message
                    );
                }
            });

        });
    }
);


// ===============================
// DATA BARANG
// ===============================

// Ambil semua barang
app.get("/api/barang", (req, res) => {

    db.all(
        "SELECT * FROM barang ORDER BY id DESC",
        [],
        (err, rows) => {

            if (err) {
                console.error("Error mengambil barang:", err.message);

                return res.status(500).json({
                    error: err.message
                });
            }

            res.json(rows);
        }
    );

});


// Tambah barang
app.post("/api/barang", (req, res) => {

    const {
        kode,
        nama,
        kategori,
        harga_beli,
        harga_jual,
        stok,
        satuan
    } = req.body;

    if (
        !kode ||
        !nama ||
        !kategori ||
        harga_beli === undefined ||
        harga_jual === undefined ||
        stok === undefined ||
        !satuan
    ) {
        return res.status(400).json({
            error: "Semua data barang harus diisi."
        });
    }

    const sql = `
        INSERT INTO barang
        (kode, nama, kategori, harga_beli, harga_jual, stok, satuan)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(
        sql,
        [
            kode,
            nama,
            kategori,
            harga_beli,
            harga_jual,
            stok,
            satuan
        ],
        function (err) {

            if (err) {

                console.error(
                    "Gagal menambah barang:",
                    err.message
                );

                return res.status(400).json({
                    error: err.message
                });

            }

            res.json({
                message: "Barang berhasil ditambahkan.",
                id: this.lastID
            });

        }
    );

});


// Edit barang
app.put("/api/barang/:id", (req, res) => {

    const { id } = req.params;

    const {
        kode,
        nama,
        kategori,
        harga_beli,
        harga_jual,
        stok,
        satuan
    } = req.body;

    const sql = `
        UPDATE barang
        SET
            kode = ?,
            nama = ?,
            kategori = ?,
            harga_beli = ?,
            harga_jual = ?,
            stok = ?,
            satuan = ?
        WHERE id = ?
    `;

    db.run(
        sql,
        [
            kode,
            nama,
            kategori,
            harga_beli,
            harga_jual,
            stok,
            satuan,
            id
        ],
        function (err) {

            if (err) {

                return res.status(500).json({
                    error: err.message
                });

            }

            res.json({
                message: "Barang berhasil diperbarui."
            });

        }
    );

});


// Hapus barang
app.delete("/api/barang/:id", (req, res) => {

    const { id } = req.params;

    db.run(
        "DELETE FROM barang WHERE id = ?",
        [id],
        function (err) {

            if (err) {

                return res.status(500).json({
                    error: err.message
                });

            }

            res.json({
                message: "Barang berhasil dihapus."
            });

        }
    );

});


// ===============================
// PENJUALAN
// ===============================

app.post("/api/penjualan", (req, res) => {

    const { items, bayar } = req.body;

    if (!items || items.length === 0) {

        return res.status(400).json({
            error: "Belum ada barang yang dipilih."
        });

    }

    let total = 0;

    db.serialize(() => {

        let selesai = 0;

        items.forEach(item => {

            db.get(
                "SELECT * FROM barang WHERE id = ?",
                [item.barang_id],
                (err, barang) => {

                    if (err || !barang) {

                        return res.status(400).json({
                            error: "Barang tidak ditemukan."
                        });

                    }

                    if (barang.stok < item.jumlah) {

                        return res.status(400).json({
                            error:
                                `Stok ${barang.nama} tidak mencukupi.`
                        });

                    }

                    total +=
                        barang.harga_jual * item.jumlah;

                    selesai++;

                    if (selesai === items.length) {

                        if (bayar < total) {

                            return res.status(400).json({
                                error:
                                    "Uang pembayaran kurang."
                            });

                        }

                        const kembalian =
                            bayar - total;

                        db.run(
                            `
                            INSERT INTO penjualan
                            (total, bayar, kembalian)
                            VALUES (?, ?, ?)
                            `,
                            [
                                total,
                                bayar,
                                kembalian
                            ],
                            function (err) {

                                if (err) {

                                    return res.status(500).json({
                                        error: err.message
                                    });

                                }

                                const penjualanId =
                                    this.lastID;

                                let processed = 0;

                                items.forEach(item => {

                                    db.get(
                                        "SELECT * FROM barang WHERE id = ?",
                                        [item.barang_id],
                                        (err, barang) => {

                                            if (err || !barang) {
                                                return;
                                            }

                                            const subtotal =
                                                barang.harga_jual *
                                                item.jumlah;

                                            db.run(
                                                `
                                                INSERT INTO detail_penjualan
                                                (penjualan_id, barang_id, jumlah, harga, subtotal)
                                                VALUES (?, ?, ?, ?, ?)
                                                `,
                                                [
                                                    penjualanId,
                                                    item.barang_id,
                                                    item.jumlah,
                                                    barang.harga_jual,
                                                    subtotal
                                                ]
                                            );

                                            db.run(
                                                `
                                                UPDATE barang
                                                SET stok = stok - ?
                                                WHERE id = ?
                                                `,
                                                [
                                                    item.jumlah,
                                                    item.barang_id
                                                ]
                                            );

                                            processed++;

                                            if (
                                                processed ===
                                                items.length
                                            ) {

                                                res.json({
                                                    message:
                                                        "Transaksi berhasil.",
                                                    total:
                                                        total,
                                                    bayar:
                                                        bayar,
                                                    kembalian:
                                                        kembalian
                                                });

                                            }

                                        }
                                    );

                                });

                            }
                        );

                    }

                }
            );

        });

    });

});


// ===============================
// REKAP PENJUALAN
// ===============================

app.get("/api/penjualan", (req, res) => {

    const sql = `
        SELECT
            penjualan.id,
            penjualan.tanggal,
            penjualan.total,
            penjualan.bayar,
            penjualan.kembalian,
            GROUP_CONCAT(
                barang.nama || ' x' || detail_penjualan.jumlah,
                ', '
            ) AS barang

        FROM penjualan

        JOIN detail_penjualan
            ON penjualan.id =
               detail_penjualan.penjualan_id

        JOIN barang
            ON detail_penjualan.barang_id =
               barang.id

        GROUP BY penjualan.id

        ORDER BY penjualan.id DESC
    `;

    db.all(sql, [], (err, rows) => {

        if (err) {

            return res.status(500).json({
                error: err.message
            });

        }

        res.json(rows);

    });

});


// ===============================
// JALANKAN SERVER
// ===============================

app.listen(PORT, () => {

    console.log(`
====================================
     TOKO KHANZA
     SMPN 90 JAKARTA
====================================

Server berjalan di:
http://localhost:${PORT}

====================================
    `);

});