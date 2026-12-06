/* Kurikulum GodotQuest — semua konten kursus ada di file ini. */
const COURSE = {
  title: 'GodotQuest',
  tagline: 'Belajar Godot dari nol sampai bisa membuat game.',
  modules: [
    {
      id: 'pemula',
      title: 'Mulai dari Sini',
      icon: '🚀',
      color: '#4da3ff',
      tagline: 'Kenalan dengan Godot, pasang editornya, dan pahami cara kerja node & scene.',
      lessons: [
        {
          id: 'apa-itu-godot',
          title: 'Apa Itu Godot?',
          summary: 'Kenali game engine yang akan kamu pakai dan tulis baris kode pertamamu.',
          minutes: 8,
          xp: 20,
          type: 'code',
          theory: `
            <p class="lead">Godot adalah game engine gratis dan open-source untuk membuat game 2D maupun 3D. Editor, fisika, animasi, audio, sampai proses export semuanya ada dalam satu aplikasi ringan.</p>
            <h3>Kenapa banyak developer memilih Godot?</h3>
            <ul>
              <li><b>Gratis tanpa royalti.</b> Game yang kamu buat sepenuhnya milikmu.</li>
              <li><b>Ringan.</b> Ukuran aplikasinya kecil dan bisa berjalan di laptop biasa.</li>
              <li><b>GDScript ramah pemula.</b> Sintaksnya mirip Python dan dibuat khusus untuk Godot.</li>
              <li><b>Satu editor untuk 2D dan 3D.</b> Konsep yang kamu pelajari di 2D tetap berguna di 3D.</li>
            </ul>
            <h3>Bagaimana kode dijalankan?</h3>
            <p>Setiap script biasanya menempel pada sebuah <b>node</b>. Node adalah objek dalam game—pemain, musuh, kamera, tombol UI. Script memberi node tersebut perilaku.</p>
            <pre class="snippet"><code>extends Node2D

func _ready():
    print("Game dimulai!")</code></pre>
            <p><code>extends Node2D</code> berarti script ini memperluas node bertipe Node2D. Fungsi <code>_ready()</code> dipanggil otomatis saat node siap digunakan. <code>print()</code> menampilkan teks ke panel Output.</p>
            <div class="callout"><b>Di kursus ini:</b> kamu menulis GDScript langsung di browser. Simulator kami menjalankan subset GDScript agar kamu bisa langsung melihat hasilnya tanpa menginstal apa pun.</div>
          `,
          task: {
            instructions: 'Gunakan <code>print()</code> untuk mencetak dua baris persis seperti target output di bawah. Huruf besar, tanda baca, dan spasinya harus sama.',
            starter: `# Cetak sapaan pertamamu.
# Baris 1: Halo, Godot!
# Baris 2: Saya siap membuat game!
`,
            expectedOutput: ['Halo, Godot!', 'Saya siap membuat game!'],
            hints: [
              'Satu baris output dibuat dengan satu panggilan print().',
              'Teks di dalam print() harus diapit tanda kutip, misalnya print("Halo").',
              'Kode solusinya terdiri dari dua baris: print("Halo, Godot!") lalu print("Saya siap membuat game!").'
            ],
            solution: `print("Halo, Godot!")
print("Saya siap membuat game!")`
          }
        },
        {
          id: 'instalasi-editor',
          title: 'Instalasi & Tur Editor',
          summary: 'Unduh Godot, buat project pertama, dan kenali panel-panel penting di editor.',
          minutes: 10,
          xp: 20,
          type: 'quiz',
          theory: `
            <p class="lead">Latihan di kursus ini berjalan di browser, tetapi untuk membuat game sungguhan kamu perlu memasang Godot di komputer. Prosesnya cepat dan tidak rumit.</p>
            <h3>1. Unduh Godot</h3>
            <p>Buka <b>godotengine.org/download</b> dan pilih versi Godot 4.x terbaru. Di Windows, pilih varian <b>Standard</b> (bukan .NET) jika kamu belum memakai C#. File-nya berupa ZIP portabel—cukup ekstrak dan jalankan, tanpa installer.</p>
            <h3>2. Buat project</h3>
            <p>Saat Godot dibuka, kamu akan melihat Project Manager. Klik <b>Create</b>, isi nama project dan lokasinya, lalu pilih renderer <b>Compatibility</b> untuk kompatibilitas perangkat yang lebih luas. Setelah itu klik <b>Create &amp; Edit</b>.</p>
            <h3>3. Kenali panel utamanya</h3>
            <ul>
              <li><b>Scene dock</b> (kiri atas): struktur node pada scene yang sedang dibuka.</li>
              <li><b>FileSystem</b> (kiri bawah): semua file project—scene, script, gambar.</li>
              <li><b>Inspector</b> (kanan): properti node yang sedang dipilih.</li>
              <li><b>Viewport</b> (tengah): tempat kamu menyusun scene secara visual.</li>
              <li><b>Output</b> (bawah): log, pesan error, dan hasil print().</li>
            </ul>
            <div class="callout"><b>Shortcut penting:</b> <code>Ctrl + S</code> menyimpan scene, <code>F5</code> menjalankan project, dan <code>F6</code> menjalankan scene yang sedang dibuka.</div>
            <p>Jangan takut bereksperimen. Kalau ada yang salah, kamu selalu bisa membuat project baru.</p>
          `,
          quiz: [
            {
              q: 'File apa yang menandakan bahwa sebuah folder adalah project Godot?',
              options: ['project.godot', 'main.gd', 'game.exe'],
              answer: 0,
              explain: 'project.godot menyimpan konfigurasi project dan ada di folder utama project.'
            },
            {
              q: 'Panel yang menampilkan struktur node dari scene yang sedang dibuka adalah...',
              options: ['Inspector', 'Scene dock', 'FileSystem'],
              answer: 1,
              explain: 'Scene dock menampilkan tree node. Inspector menampilkan properti node yang dipilih.'
            },
            {
              q: 'Renderer yang paling aman untuk kompatibilitas perangkat luas adalah...',
              options: ['Forward+', 'Compatibility', 'Mobile'],
              answer: 1,
              explain: 'Compatibility cocok untuk perangkat lama dan banyak target web. Forward+ untuk fitur grafis modern.'
            }
          ]
        },
        {
          id: 'node-dan-scene',
          title: 'Node & Scene',
          summary: 'Dua konsep inti Godot yang akan kamu pakai di setiap detik pembuatan game.',
          minutes: 10,
          xp: 20,
          type: 'quiz',
          theory: `
            <p class="lead">Di Godot, game disusun dari <b>node</b>. Kumpulan node yang saling terhubung membentuk <b>scene</b>. Memahami dua hal ini adalah kunci untuk semua yang akan kamu buat.</p>
            <h3>Node: balok bangunan game</h3>
            <p>Node adalah objek dengan fungsi spesifik. Ada node untuk menggambar gambar (Sprite2D), memutar suara (AudioStreamPlayer), mendeteksi tabrakan (Area2D), menampilkan teks (Label), dan masih banyak lagi.</p>
            <h3>Scene: kumpulan node yang bisa dipakai ulang</h3>
            <p>Scene adalah tree (pohon) node dengan satu <b>root node</b> di paling atas. Contoh scene Player:</p>
            <pre class="snippet"><code>Player (CharacterBody2D)
├── Sprite2D
├── CollisionShape2D
└── AnimationPlayer</code></pre>
            <p>Kamu bisa menyimpan scene ke file <code>.tscn</code> dan memakainya sebagai bagian dari scene lain. Jadi scene Player bisa dipakai di level 1, level 2, dan seterusnya tanpa menulis ulang.</p>
            <h3>Komposisi, bukan warisan</h3>
            <p>Godot mendorong pendekatan <b>komposisi</b>: susun perilaku dari node-node kecil yang jelas tugasnya. Butuh suara? Tambahkan AudioStreamPlayer. Butuh collision? Tambahkan CollisionShape2D. Ini membuat project lebih rapi dan mudah diubah.</p>
            <div class="callout"><b>Aturan praktis:</b> satu scene untuk satu objek yang bermakna—Player, Pendar, HUD, Level. Scene utama (Main) menyusun semuanya.</div>
          `,
          quiz: [
            {
              q: 'Unit paling dasar dalam Godot disebut...',
              options: ['Node', 'Scene', 'Script'],
              answer: 0,
              explain: 'Node adalah unit dasar. Scene adalah kumpulan node, sedangkan script memberi perilaku pada node.'
            },
            {
              q: 'Scene pada dasarnya adalah...',
              options: [
                'Kumpulan node yang tersusun sebagai tree dan dapat dipakai ulang',
                'File gambar untuk karakter',
                'Daftar tombol keyboard'
              ],
              answer: 0,
              explain: 'Scene adalah tree node dengan satu root, disimpan sebagai file .tscn dan bisa di-instance berulang kali.'
            },
            {
              q: 'Scene Godot disimpan dalam format file...',
              options: ['.gd', '.tscn', '.png'],
              answer: 1,
              explain: '.tscn adalah file scene teks. File .gd adalah script, .png adalah gambar.'
            }
          ]
        }
      ]
    },
    {
      id: 'gdscript',
      title: 'GDScript dari Nol',
      icon: '📜',
      color: '#8b7cff',
      tagline: 'Variabel, logika, perulangan, fungsi, array, dan string—fondasi semua game.',
      lessons: [
        {
          id: 'variabel-tipe-data',
          title: 'Variabel & Tipe Data',
          summary: 'Simpan nama pemain, level, skor, dan status dengan rapi.',
          minutes: 12,
          xp: 25,
          type: 'code',
          theory: `
            <p class="lead">Variabel adalah tempat menyimpan data di dalam game—misalnya nyawa pemain, skor, atau nama karakter. GDScript punya beberapa tipe data dasar yang akan sering kamu pakai.</p>
            <h3>Tipe data yang paling sering dipakai</h3>
            <ul>
              <li><code>int</code> — bilangan bulat: 10, 0, -5.</li>
              <li><code>float</code> — bilangan desimal: 2.5, 0.1, -3.75.</li>
              <li><code>String</code> — teks: "Raka", "Game Over".</li>
              <li><code>bool</code> — hanya <code>true</code> atau <code>false</code>.</li>
            </ul>
            <h3>Membuat variabel</h3>
            <pre class="snippet"><code>var nama = "Raka"          # tipe disimpulkan otomatis
var level: int = 7         # tipe ditulis eksplisit
var kecepatan := 200.0     # := juga menyimpulkan tipe
var hidup := true

const MAX_HP = 100         # nilainya tidak bisa diubah</code></pre>
            <p>Gunakan <code>snake_case</code> untuk nama variabel: <code>skor_pemain</code>, bukan <code>SkorPemain</code>. Nama yang jelas membuat kode mudah dibaca.</p>
            <h3>Menampilkan data</h3>
            <p>Fungsi <code>print()</code> bisa menerima beberapa argumen sekaligus. Argumen digabung tanpa pemisah otomatis, jadi spasi perlu ditulis sendiri:</p>
            <pre class="snippet"><code>print("Halo, ", nama)
print("Level kamu: ", level)</code></pre>
            <div class="callout"><b>Tips:</b> tulis tipe data saat nilainya penting—misalnya <code>var hp: int = 100</code>. Ini membantu editor menangkap kesalahan lebih awal.</div>
          `,
          task: {
            instructions: 'Buat empat variabel: <code>nama</code> berisi "Raka", <code>level</code> berisi 7, <code>skor</code> berisi 1250, dan <code>aktif</code> berisi <code>true</code>. Lalu cetak semuanya dengan format seperti target output. Perhatikan spasi setelah tanda titik dua.',
            starter: `# Buat variabel nama, level, skor, dan aktif di sini.


# Cetak dengan format:
# Nama: Raka
# Level: 7
# Skor: 1250
# Aktif: true
`,
            expectedOutput: ['Nama: Raka', 'Level: 7', 'Skor: 1250', 'Aktif: true'],
            hints: [
              'Contoh deklarasi: var nama: String = "Raka"',
              'Untuk tipe teks gunakan String, untuk bilangan bulat gunakan int, dan untuk true/false gunakan bool.',
              'Cetak dengan print("Nama: ", nama) dan seterusnya untuk setiap variabel.'
            ],
            solution: `var nama: String = "Raka"
var level: int = 7
var skor: int = 1250
var aktif: bool = true

print("Nama: ", nama)
print("Level: ", level)
print("Skor: ", skor)
print("Aktif: ", aktif)`
          }
        },
        {
          id: 'operator-ekspresi',
          title: 'Operator & Ekspresi',
          summary: 'Hitung damage, sisa HP, dan nilai lain dengan operator GDScript.',
          minutes: 12,
          xp: 25,
          type: 'code',
          theory: `
            <p class="lead">Game penuh perhitungan: damage, kecepatan, skor, sisa waktu. Operator adalah alat untuk mengolah angka dan nilai.</p>
            <h3>Operator aritmetika</h3>
            <pre class="snippet"><code>var a = 10
var b = 3

print(a + b)   # 13
print(a - b)   # 7
print(a * b)   # 30
print(a / b)   # 3  → pembagian integer dibulatkan ke bawah
print(a % b)   # 1  → sisa bagi (modulo)</code></pre>
            <p>Perhatikan: pembagian dua bilangan bulat menghasilkan bilangan bulat. Jika butuh hasil desimal, salah satu nilai harus float: <code>10.0 / 3</code> menghasilkan <code>3.333...</code>.</p>
            <h3>Operator perbandingan</h3>
            <p><code>==</code> sama dengan, <code>!=</code> tidak sama, <code>&lt;</code> kurang dari, <code>&gt;</code> lebih dari, <code>&lt;=</code> dan <code>&gt;=</code>. Hasilnya selalu <code>true</code> atau <code>false</code>.</p>
            <h3>Operator logika</h3>
            <p><code>and</code> bernilai true jika keduanya benar. <code>or</code> bernilai true jika salah satu benar. <code>not</code> membalik nilai boolean.</p>
            <pre class="snippet"><code>var hp = 100
hp -= 25          # sama dengan hp = hp - 25
var kritis = hp &lt; 50
print("Kritis: ", kritis)</code></pre>
            <div class="callout"><b>Tips:</b> gunakan tanda kurung jika urutan hitungan membingungkan. <code>2 + 3 * 4</code> bernilai 14, bukan 20.</div>
          `,
          task: {
            instructions: 'Lengkapi kode: serangan 25 ditambah bonus 10. Karena serangan kritikal bernilai true, kalikan totalnya dengan 2. HP awal 100, lalu hitung sisa HP. Cetak sesuai target.',
            starter: `var serangan = 25
var bonus = 10
var kritikal = true

# 1. Hitung total damage (serangan + bonus)
# 2. Jika kritikal, kalikan total dengan 2
# 3. Hitung sisa HP dari 100
# 4. Cetak "Damage: ..." dan "Sisa HP: ..."
`,
            expectedOutput: ['Damage: 70', 'Sisa HP: 30'],
            hints: [
              'Total dasar adalah serangan + bonus = 35.',
              'Gunakan if kritikal: lalu total = total * 2.',
              'Sisa HP dihitung dengan 100 - total.'
            ],
            solution: `var serangan = 25
var bonus = 10
var kritikal = true

var total = serangan + bonus
if kritikal:
    total = total * 2

var sisa_hp = 100 - total

print("Damage: ", total)
print("Sisa HP: ", sisa_hp)`
          }
        },
        {
          id: 'percabangan',
          title: 'Percabangan if / elif / else',
          summary: 'Buat game mengambil keputusan: lulus atau gagal, menang atau kalah.',
          minutes: 12,
          xp: 25,
          type: 'code',
          theory: `
            <p class="lead">Percabangan membuat program memilih jalur berbeda berdasarkan kondisi. Di game, ini dipakai untuk menentukan damage, dialog, status menang, dan banyak lagi.</p>
            <h3>Struktur dasar</h3>
            <pre class="snippet"><code>var hp = 30

if hp &lt;= 0:
    print("Game Over")
elif hp &lt; 20:
    print("HP kritis!")
else:
    print("Aman")</code></pre>
            <p>Godot memeriksa <code>if</code> lebih dulu. Jika salah, lanjut ke <code>elif</code>, lalu <code>else</code> jika semua kondisi sebelumnya salah. Kamu boleh punya banyak <code>elif</code>, tetapi hanya satu <code>else</code>.</p>
            <h3>Indentasi itu wajib</h3>
            <p>Blok kode di bawah <code>if</code> harus menjorok dengan Tab. Tanpa indentasi, Godot menganggap baris itu di luar blok dan program akan error. Tanda titik dua <code>:</code> di akhir kondisi juga wajib.</p>
            <pre class="snippet"><code>if skor &gt;= 100:
    print("Level naik!")
    skor = 0</code></pre>
            <h3>Kondisi gabungan</h3>
            <p>Gunakan <code>and</code>, <code>or</code>, dan <code>not</code> untuk kondisi yang lebih kompleks:</p>
            <pre class="snippet"><code>if hp &gt; 0 and punya_kunci:
    print("Pintu terbuka")</code></pre>
            <div class="callout"><b>Tips:</b> bandingkan angka dengan urutan yang masuk akal. Periksa nilai tertinggi lebih dulu saat memakai rentang, seperti grade di latihan berikut.</div>
          `,
          task: {
            instructions: 'Nilai ujian adalah 85. Buat percabangan: 90 ke atas mendapat "A", 80 ke atas "B", 70 ke atas "C", selain itu "D". Cetak grade tersebut, lalu cetak "Status: Lulus" jika nilai minimal 70, atau "Status: Tidak Lulus" jika di bawahnya.',
            starter: `var nilai = 85

# Tentukan grade dengan if / elif / else
# Lalu tentukan status kelulusan
`,
            expectedOutput: ['Grade: B', 'Status: Lulus'],
            hints: [
              'Simpan grade ke variabel, misalnya var grade = "D", lalu ubah di dalam if.',
              'Urutan pengecekan: nilai >= 90 dulu, baru >= 80, lalu >= 70.',
              'Status kelulusan cukup dicek dengan if nilai >= 70.'
            ],
            solution: `var nilai = 85
var grade = "D"

if nilai >= 90:
    grade = "A"
elif nilai >= 80:
    grade = "B"
elif nilai >= 70:
    grade = "C"

print("Grade: ", grade)

if nilai >= 70:
    print("Status: Lulus")
else:
    print("Status: Tidak Lulus")`
          }
        },
        {
          id: 'perulangan',
          title: 'Perulangan for & while',
          summary: 'Ulangi aksi dengan efisien—dari menjumlahkan skor sampai menghitung mundur.',
          minutes: 14,
          xp: 30,
          type: 'code',
          theory: `
            <p class="lead">Perulangan menjalankan blok kode berkali-kali. Kamu akan memakainya untuk mengisi musuh, menjumlahkan pendar, atau menunggu waktu habis.</p>
            <h3>for dengan range()</h3>
            <p><code>range()</code> menghasilkan deret angka. Angka akhir tidak ikut:</p>
            <pre class="snippet"><code>for i in range(5):
    print(i)        # 0 1 2 3 4

for i in range(1, 4):
    print(i)        # 1 2 3

for i in range(0, 10, 2):
    print(i)        # 0 2 4 6 8</code></pre>
            <h3>for pada array</h3>
            <pre class="snippet"><code>var pendar = [10, 25, 50]
var total = 0

for nilai in pendar:
    total += nilai

print(total)        # 85</code></pre>
            <h3>while</h3>
            <p><code>while</code> terus berjalan selama kondisinya benar. Pastikan ada sesuatu yang mengubah kondisi agar tidak terjadi infinite loop.</p>
            <pre class="snippet"><code>var hitung = 3
while hitung &gt; 0:
    print(hitung)
    hitung -= 1
print("Mulai!")</code></pre>
            <h3>break dan continue</h3>
            <p><code>break</code> menghentikan perulangan, <code>continue</code> melompat ke iterasi berikutnya.</p>
            <div class="callout"><b>Penting:</b> hampir semua game butuh pengulangan. Kuasai pola ini sebelum masuk ke node dan scene.</div>
          `,
          task: {
            instructions: 'Cetak total angka 1 sampai 10 menggunakan for dan range(). Setelah itu, gunakan while untuk mencetak hitung mundur 3, 2, 1, lalu akhiri dengan "Mulai!".',
            starter: `var total = 0

# 1. Jumlahkan 1 sampai 10 dengan for + range
# 2. Cetak "Total: ..."

# 3. Cetak hitung mundur 3, 2, 1 dengan while
# 4. Cetak "Mulai!"
`,
            expectedOutput: ['Total: 55', '3', '2', '1', 'Mulai!'],
            hints: [
              'range(1, 11) menghasilkan angka 1 sampai 10.',
              'Gunakan total += i di dalam perulangan.',
              'While membutuhkan variabel penghitung yang dikurangi setiap iterasi.'
            ],
            solution: `var total = 0

for i in range(1, 11):
    total += i

print("Total: ", total)

var hitung = 3
while hitung > 0:
    print(hitung)
    hitung -= 1

print("Mulai!")`
          }
        },
        {
          id: 'fungsi',
          title: 'Fungsi & Return',
          summary: 'Bungkus logika menjadi fungsi agar kode bisa dipakai berulang kali.',
          minutes: 14,
          xp: 30,
          type: 'code',
          theory: `
            <p class="lead">Fungsi adalah blok kode bernama yang bisa dipanggil kapan saja. Alih-alih menulis rumus damage berulang kali, kamu menulisnya sekali dalam fungsi.</p>
            <h3>Membuat dan memanggil fungsi</h3>
            <pre class="snippet"><code>func hitung_luas(panjang, lebar):
    return panjang * lebar

var luas = hitung_luas(4, 6)
print(luas)        # 24</code></pre>
            <p><code>func</code> mendefinisikan fungsi. Parameter adalah nilai yang diterima fungsi. <code>return</code> mengirim hasil kembali ke pemanggil.</p>
            <h3>Tipe parameter dan nilai kembali</h3>
            <pre class="snippet"><code>func tambah_hp(hp: int, jumlah: int) -&gt; int:
    return hp + jumlah</code></pre>
            <p>Anotasi tipe seperti <code>int</code> bersifat opsional, tetapi sangat membantu editor menemukan kesalahan.</p>
            <h3>Nilai default</h3>
            <pre class="snippet"><code>func serang(damage: int, kritikal: bool = false) -&gt; int:
    if kritikal:
        return damage * 2
    return damage

print(serang(10))           # 10
print(serang(10, true))     # 20</code></pre>
            <h3>Fungsi tanpa return</h3>
            <p>Fungsi yang hanya melakukan aksi—misalnya memutar suara—boleh tidak punya <code>return</code>. Fungsi tersebut otomatis mengembalikan <code>null</code>.</p>
            <div class="callout"><b>Tips:</b> beri nama fungsi dengan kata kerja: <code>hitung_damage</code>, <code>spawn_pendar</code>, <code>reset_game</code>.</div>
          `,
          task: {
            instructions: 'Buat fungsi <code>hitung_damage(serangan, kritikal)</code> yang mengembalikan serangan dikali 2 jika kritikal bernilai true, dan serangan biasa jika false. Cetak hasil untuk (20, false) dan (20, true) dengan format target.',
            starter: `# Buat fungsi hitung_damage di sini.


# Cetak hasilnya:
# Damage normal: 20
# Damage kritikal: 40
`,
            expectedOutput: ['Damage normal: 20', 'Damage kritikal: 40'],
            hints: [
              'Gunakan func hitung_damage(serangan, kritikal): untuk mendefinisikan fungsi.',
              'Di dalam fungsi, gunakan if kritikal: return serangan * 2 lalu return serangan.',
              'Panggil print("Damage normal: ", hitung_damage(20, false)) dan sejenisnya.'
            ],
            solution: `func hitung_damage(serangan, kritikal):
    if kritikal:
        return serangan * 2
    return serangan

print("Damage normal: ", hitung_damage(20, false))
print("Damage kritikal: ", hitung_damage(20, true))`
          }
        },
        {
          id: 'array-dictionary',
          title: 'Array & Dictionary',
          summary: 'Kelola daftar item dan data pemain dengan struktur data yang tepat.',
          minutes: 15,
          xp: 30,
          type: 'code',
          theory: `
            <p class="lead">Array menyimpan daftar nilai berurutan. Dictionary menyimpan pasangan kunci-nilai. Keduanya akan kamu pakai untuk inventory, daftar musuh, skor, dan data pemain.</p>
            <h3>Array</h3>
            <pre class="snippet"><code>var inventory = ["Pedang", "Perisai", "Potion"]

print(inventory[0])        # Pedang (indeks mulai dari 0)
print(inventory[-1])       # Potion (indeks negatif dari belakang)
print(inventory.size())    # 3

inventory.append("Peta")   # tambah item di akhir
print(inventory.has("Peta"))  # true</code></pre>
            <p>Gunakan <code>.size()</code> untuk jumlah item, <code>.append()</code> untuk menambah, dan <code>.has()</code> untuk mengecek keberadaan item.</p>
            <h3>Dictionary</h3>
            <pre class="snippet"><code>var player = {
    "nama": "Raka",
    "hp": 100,
    "level": 3
}

print(player["nama"])      # Raka
player["hp"] = 80          # ubah nilai
player["skor"] = 0         # tambah kunci baru
print(player.size())       # 4</code></pre>
            <p>Dictionary cocok untuk data yang punya label, sedangkan Array cocok untuk daftar yang urutannya penting.</p>
            <h3>Iterasi</h3>
            <pre class="snippet"><code>for item in inventory:
    print(item)

for kunci in player:
    print(kunci, ": ", player[kunci])</code></pre>
            <div class="callout"><b>Tips:</b> akses indeks atau kunci yang tidak ada akan menghasilkan error. Cek dulu dengan <code>has()</code> jika datanya belum pasti.</div>
          `,
          task: {
            instructions: 'Buat array inventory berisi "Pedang", "Perisai", dan "Potion". Tambahkan "Peta" dengan append(). Cetak jumlah item, item pertama, dan item terakhir. Lalu buat dictionary player dengan nama "Raka" dan hp 100, serta cetak HP-nya.',
            starter: `# Buat inventory dan tambahkan "Peta"


# Cetak jumlah item, item pertama, item terakhir

# Buat dictionary player dan cetak HP-nya
`,
            expectedOutput: ['Jumlah item: 4', 'Item pertama: Pedang', 'Item terakhir: Peta', 'HP: 100'],
            hints: [
              'Array ditulis dengan kurung siku: ["Pedang", "Perisai", "Potion"].',
              'Indeks -1 mengakses item terakhir setelah "Peta" ditambahkan.',
              'Akses dictionary dengan player["hp"].'
            ],
            solution: `var inventory = ["Pedang", "Perisai", "Potion"]
inventory.append("Peta")

print("Jumlah item: ", inventory.size())
print("Item pertama: ", inventory[0])
print("Item terakhir: ", inventory[-1])

var player = {
    "nama": "Raka",
    "hp": 100
}

print("HP: ", player["hp"])`
          }
        },
        {
          id: 'string-format',
          title: 'String & Format Teks',
          summary: 'Gabungkan teks dan angka untuk dialog, skor, dan UI yang rapi.',
          minutes: 10,
          xp: 25,
          type: 'code',
          theory: `
            <p class="lead">Hampir semua UI game adalah teks: skor, nyawa, dialog, nama level. Kamu perlu cara menggabungkan teks dengan angka secara rapi.</p>
            <h3>Menggabungkan string</h3>
            <pre class="snippet"><code>var nama = "Raka"
print("Halo, " + nama)      # Halo, Raka</code></pre>
            <p>Di GDScript, angka tidak bisa langsung ditambahkan ke string. Ubah dulu dengan <code>str()</code>:</p>
            <pre class="snippet"><code>var skor = 1500
print("Skor: " + str(skor))</code></pre>
            <p>Cara yang lebih nyaman adalah memakai <code>print()</code> dengan beberapa argumen:</p>
            <pre class="snippet"><code>print("Skor: ", skor)</code></pre>
            <h3>Format string dengan %</h3>
            <pre class="snippet"><code>var nama = "Raka"
var skor = 1500

print("Player %s mendapat %d poin" % [nama, skor])
print("Akurasi: %.2f%%" % 87.5)</code></pre>
            <p><code>%s</code> untuk string, <code>%d</code> untuk bilangan bulat, dan <code>%f</code> untuk desimal. Jika hanya satu nilai, tidak perlu memakai array.</p>
            <h3>Method string yang sering dipakai</h3>
            <pre class="snippet"><code>var teks = "Godot"
print(teks.to_upper())      # GODOT
print(teks.to_lower())      # godot
print(teks.length())        # 5</code></pre>
            <div class="callout"><b>Tips:</b> untuk UI game, format string membuat kode lebih mudah dibaca daripada merangkai banyak tanda +.</div>
          `,
          task: {
            instructions: 'Buat variabel nama = "Raka", skor = 1500, dan level = 3. Cetak tiga baris: gabungkan string untuk baris pertama, gunakan format %d untuk baris kedua, dan format %s (dengan str(level)) untuk baris ketiga.',
            starter: `var nama = "Raka"
var skor = 1500
var level = 3

# Cetak sesuai target output
`,
            expectedOutput: ['Player: Raka', 'Skor: 1500 poin', 'Level: 3'],
            hints: [
              'Baris pertama bisa memakai "Player: " + nama.',
              'Baris kedua memakai print("Skor: %d poin" % skor).',
              'Baris ketiga memakai print("Level: %s" % str(level)).'
            ],
            solution: `var nama = "Raka"
var skor = 1500
var level = 3

print("Player: " + nama)
print("Skor: %d poin" % skor)
print("Level: %s" % str(level))`
          }
        }
      ]
    },
    {
      id: 'scene',
      title: 'Node, Scene & Signal',
      icon: '🧩',
      color: '#3ddc97',
      tagline: 'Hubungkan node-node menjadi sistem game yang saling berkomunikasi.',
      lessons: [
        {
          id: 'scene-tree',
          title: 'Memahami Scene Tree',
          summary: 'Akses node lain dari script dan pahami siklus hidup node.',
          minutes: 10,
          xp: 20,
          type: 'quiz',
          theory: `
            <p class="lead">Scene tree adalah struktur hierarki semua node yang aktif. Memahami cara mengaksesnya membuat script bisa berkomunikasi dengan bagian game lain.</p>
            <h3>Parent dan child</h3>
            <pre class="snippet"><code>Main (Node2D)
├── Player (CharacterBody2D)
│   ├── Sprite2D
│   └── CollisionShape2D
├── PendarContainer (Node2D)
└── HUD (CanvasLayer)</code></pre>
            <p>Node yang lebih dalam disebut <b>child</b>. Node di atasnya disebut <b>parent</b>. Jika parent dihapus, semua child-nya ikut hilang.</p>
            <h3>Mengakses node dari script</h3>
            <pre class="snippet"><code>func _ready():
    $Player.position = Vector2(100, 100)
    $Player/Sprite2D.flip_h = true</code></pre>
            <p>Tanda <code>$</code> adalah singkatan dari <code>get_node()</code>. Path <code>$Player/Sprite2D</code> berarti: cari child bernama Player, lalu child bernama Sprite2D di dalamnya.</p>
            <h3>Siklus hidup node</h3>
            <ul>
              <li><code>_ready()</code> — dipanggil sekali saat node dan child-nya sudah masuk scene tree.</li>
              <li><code>_process(delta)</code> — dipanggil setiap frame; cocok untuk animasi dan input.</li>
              <li><code>_physics_process(delta)</code> — dipanggil dengan interval tetap; cocok untuk gerakan fisika.</li>
            </ul>
            <div class="callout"><b>Tips:</b> gunakan <code>@onready var sprite = $Sprite2D</code> untuk menyimpan referensi node sekali saja, lalu pakai <code>sprite</code> di fungsi lain.</div>
          `,
          quiz: [
            {
              q: 'Node paling atas dalam sebuah scene disebut...',
              options: ['Root node', 'Parent node', 'Master node'],
              answer: 0,
              explain: 'Setiap scene punya satu root node. Root adalah nenek moyang dari semua node lain di scene itu.'
            },
            {
              q: 'Cara paling ringkas mengakses child bernama Player dari script parent adalah...',
              options: ['$Player', '#Player', 'find.Player'],
              answer: 0,
              explain: '$Player adalah singkatan dari get_node("Player").'
            },
            {
              q: 'Kapan _ready() dipanggil?',
              options: [
                'Setiap frame',
                'Saat node dan seluruh child-nya sudah masuk scene tree',
                'Saat game ditutup'
              ],
              answer: 1,
              explain: '_ready() dipanggil sekali setelah node siap. Untuk per-frame, gunakan _process() atau _physics_process().'
            }
          ]
        },
        {
          id: 'signals',
          title: 'Signal: Komunikasi Antar Node',
          summary: 'Buat node saling memberi kabar tanpa saling terikat erat.',
          minutes: 12,
          xp: 25,
          type: 'quiz',
          theory: `
            <p class="lead">Signal adalah mekanisme Godot untuk memberi tahu node lain bahwa sesuatu terjadi: tombol diklik, pemain menabrak pendar, atau HP habis.</p>
            <h3>Kenapa memakai signal?</h3>
            <p>Tanpa signal, script HUD harus terus mengecek HP pemain setiap frame. Dengan signal, HUD cukup mendengarkan kabar "HP berubah". Node tetap mandiri dan mudah dipindah.</p>
            <h3>Signal bawaan</h3>
            <p>Banyak node sudah punya signal siap pakai, misalnya <code>Button.pressed</code> dan <code>Area2D.body_entered</code>. Hubungkan lewat panel Node &gt; tab Signals, atau dari kode:</p>
            <pre class="snippet"><code>func _ready():
    $Button.pressed.connect(_on_button_pressed)

func _on_button_pressed():
    print("Tombol diklik!")</code></pre>
            <h3>Signal kustom</h3>
            <pre class="snippet"><code>signal health_depleted

var hp = 100

func take_damage(amount: int):
    hp -= amount
    if hp &lt;= 0:
        health_depleted.emit()</code></pre>
            <p>Node lain bisa mendengarkan signal tersebut:</p>
            <pre class="snippet"><code>health_depleted.connect(_on_health_depleted)</code></pre>
            <div class="callout"><b>Pola pikir:</b> satu node mengirim kejadian, node lain bereaksi. Jangan membuat satu script mengatur seluruh game sendirian.</div>
          `,
          quiz: [
            {
              q: 'Tujuan utama signal di Godot adalah...',
              options: [
                'Memberi tahu node lain saat sesuatu terjadi',
                'Mengganti semua variabel',
                'Mempercepat rendering'
              ],
              answer: 0,
              explain: 'Signal adalah event notification. Penerima mendengarkan, pengirim tidak perlu tahu siapa penerimanya.'
            },
            {
              q: 'Cara memancarkan signal kustom di Godot 4 adalah...',
              options: ['player_died.emit()', 'signal.player_died()', 'emit player_died'],
              answer: 0,
              explain: 'Di Godot 4, signal dipancarkan dengan nama_signal.emit().'
            },
            {
              q: 'Signal bawaan dari Button saat diklik adalah...',
              options: ['pressed', 'clicked', 'changed'],
              answer: 0,
              explain: 'Button memiliki signal pressed. Hubungkan ke fungsi yang ingin dijalankan saat tombol diklik.'
            }
          ]
        },
        {
          id: 'instancing-scene',
          title: 'Instancing Scene',
          summary: 'Spawn pendar, musuh, dan efek dengan scene yang bisa dipakai ulang.',
          minutes: 12,
          xp: 25,
          type: 'quiz',
          theory: `
            <p class="lead">Instancing berarti membuat salinan sebuah scene di dalam scene lain. Inilah cara Godot membuat banyak objek serupa—pendar, peluru, musuh—tanpa menduplikasi file.</p>
            <h3>Tiga langkah instancing</h3>
            <ol>
              <li>Muat scene sebagai <code>PackedScene</code>.</li>
              <li>Panggil <code>instantiate()</code> untuk membuat node baru.</li>
              <li>Tambahkan ke scene tree dengan <code>add_child()</code>.</li>
            </ol>
            <pre class="snippet"><code>var pendar_scene = preload("res://scenes/pendar.tscn")

func spawn_pendar():
    var pendar = pendar_scene.instantiate()
    pendar.position = Vector2(100, 50)
    add_child(pendar)</code></pre>
            <h3>preload vs load</h3>
            <p><code>preload()</code> memuat resource saat script dikompilasi dan cocok untuk scene yang pasti dipakai. <code>load()</code> memuat saat baris itu dijalankan, cocok untuk resource opsional atau besar.</p>
            <h3>Kapan memakai instancing?</h3>
            <ul>
              <li>Pendar yang muncul di banyak posisi.</li>
              <li>Peluru yang ditembakkan berulang kali.</li>
              <li>Musuh yang dihasilkan gelombang demi gelombang.</li>
            </ul>
            <p>Scene hasil instance berperilaku sama seperti node biasa. Kamu bisa mengatur posisi, memberi nama, atau menghapusnya dengan <code>queue_free()</code>.</p>
            <div class="callout"><b>Tips:</b> atur scene pendar sebagai child dari container khusus (misalnya PendarContainer) agar mudah dihapus atau di-reset saat level dimulai ulang.</div>
          `,
          quiz: [
            {
              q: 'Resource scene yang sudah dimuat dan siap di-instance disebut...',
              options: ['PackedScene', 'NodeTree', 'SceneFile'],
              answer: 0,
              explain: 'preload() dan load() mengembalikan PackedScene yang bisa dipanggil instantiate().'
            },
            {
              q: 'Method untuk membuat instance dari PackedScene adalah...',
              options: ['instantiate()', 'create()', 'new()'],
              answer: 0,
              explain: 'PackedScene.instantiate() membuat node baru dari scene tersebut.'
            },
            {
              q: 'Method untuk menambahkan node hasil instance ke scene tree adalah...',
              options: ['add_child()', 'append_node()', 'mount()'],
              answer: 0,
              explain: 'add_child(node) memasukkan node sebagai child dari node pemanggil, sehingga node menjadi aktif.'
            }
          ]
        }
      ]
    },
    {
      id: '2d',
      title: 'Dunia Game 2D',
      icon: '🎮',
      color: '#ffb454',
      tagline: 'Sprite, input, collision, dan HUD—semua yang membentuk game 2D.',
      lessons: [
        {
          id: 'sprite-animasi',
          title: 'Sprite & Animasi',
          summary: 'Tampilkan karakter dan hidupkan animasinya.',
          minutes: 10,
          xp: 20,
          type: 'quiz',
          theory: `
            <p class="lead">Sprite adalah gambar yang tampil di layar. Dengan animasi, karakter terlihat berjalan, melompat, dan menyerang.</p>
            <h3>Sprite2D</h3>
            <p><code>Sprite2D</code> menampilkan satu tekstur. Pilih node Sprite2D, lalu seret gambar ke properti <b>Texture</b> di Inspector. Properti penting lainnya:</p>
            <ul>
              <li><code>position</code> — posisi relatif terhadap parent.</li>
              <li><code>scale</code> — ukuran gambar.</li>
              <li><code>flip_h</code> — membalik gambar secara horizontal.</li>
              <li><code>modulate</code> — warna/transparansi.</li>
            </ul>
            <h3>AnimatedSprite2D</h3>
            <p>Untuk animasi frame, gunakan <code>AnimatedSprite2D</code>. Buat SpriteFrames di Inspector, tambahkan frame untuk animasi seperti <code>idle</code> dan <code>run</code>, lalu jalankan dari kode:</p>
            <pre class="snippet"><code>extends AnimatedSprite2D

func _ready():
    play("idle")

func _on_mulai_lari():
    play("run")</code></pre>
            <h3>AnimationPlayer</h3>
            <p><code>AnimationPlayer</code> lebih fleksibel: ia bisa menganimasikan properti apa pun, bukan hanya frame—posisi, rotasi, warna, ukuran. Gunakan untuk cutscene, pintu terbuka, atau efek UI.</p>
            <div class="callout"><b>Pixel art:</b> atur texture filter ke Nearest di Project Settings agar gambar tetap tajam saat diperbesar.</div>
          `,
          quiz: [
            {
              q: 'Node untuk menampilkan satu tekstur 2D adalah...',
              options: ['Sprite2D', 'Label', 'Camera2D'],
              answer: 0,
              explain: 'Sprite2D menampilkan tekstur. Label untuk teks, Camera2D untuk kamera.'
            },
            {
              q: 'Node yang cocok untuk animasi frame sprite adalah...',
              options: ['AnimatedSprite2D', 'AudioStreamPlayer2D', 'StaticBody2D'],
              answer: 0,
              explain: 'AnimatedSprite2D memutar frame animasi yang disimpan di SpriteFrames.'
            },
            {
              q: 'Agar pixel art tetap tajam, texture filter sebaiknya diatur ke...',
              options: ['Nearest', 'Linear', 'Smooth'],
              answer: 0,
              explain: 'Nearest mencegah blur pada pixel art. Linear cocok untuk gambar resolusi tinggi.'
            }
          ]
        },
        {
          id: 'input-gerakan',
          title: 'Input & Gerakan Player',
          summary: 'Baca input keyboard dan hitung pergerakan yang halus dengan delta.',
          minutes: 14,
          xp: 30,
          type: 'code',
          theory: `
            <p class="lead">Game terasa hidup saat pemain bisa menggerakkan karakter. Di Godot, input dibaca lewat Input Map dan gerakan diperbarui setiap frame fisika.</p>
            <h3>Membuat action di Input Map</h3>
            <p>Buka <b>Project &gt; Project Settings &gt; Input Map</b>. Tambahkan action seperti <code>kiri</code>, <code>kanan</code>, dan <code>lompat</code>, lalu tempelkan tombol keyboard. Dengan begitu, kode tidak terikat pada tombol tertentu.</p>
            <h3>Membaca input</h3>
            <pre class="snippet"><code>var arah = Input.get_axis("kiri", "kanan")
# arah: -1 (kiri), 1 (kanan), 0 (diam)

if Input.is_action_just_pressed("lompat"):
    lompat()</code></pre>
            <h3>delta: membuat gerakan konsisten</h3>
            <p><code>delta</code> adalah waktu sejak frame sebelumnya, dalam detik. Kalikan kecepatan dengan delta agar gerakan sama cepat di komputer lambat maupun cepat:</p>
            <pre class="snippet"><code>extends CharacterBody2D

var kecepatan = 125.0

func _physics_process(delta):
    var arah = Input.get_axis("kiri", "kanan")
    velocity.x = arah * kecepatan
    move_and_slide()</code></pre>
            <p>Jika kecepatan 125 piksel/detik dan delta 0.5 detik, karakter bergerak 62.5 piksel dalam frame tersebut.</p>
            <div class="callout"><b>Tips:</b> simpan kecepatan sebagai float (<code>125.0</code>) agar hasil perkalian dengan delta tetap berupa desimal.</div>
          `,
          demo: {
            type: 'platformer',
            title: 'Coba kontrol player',
            text: 'Gunakan A/D atau panah untuk bergerak dan W/Space untuk melompat. Capai bendera di platform paling atas. Atur SPEED, JUMP_VELOCITY, dan GRAVITY untuk merasakan efeknya langsung.',
            note: 'Demo ini disimulasikan dengan canvas. Di Godot, logika serupa ada di _physics_process(delta) dan move_and_slide().'
          },
          task: {
            instructions: 'Posisi awal player 100, kecepatan 125, delta 0.5, dan arah 1. Hitung jarak yang ditempuh pada frame ini, lalu hitung posisi barunya. Cetak sesuai target.',
            starter: `var posisi_awal = 100
var kecepatan = 125
var delta = 0.5
var arah = 1

# Hitung jarak dan posisi baru
# Cetak "Jarak: ..." dan "Posisi baru: ..."
`,
            expectedOutput: ['Jarak: 62.5', 'Posisi baru: 162.5'],
            hints: [
              'Jarak = kecepatan * delta * arah.',
              'Posisi baru = posisi_awal + jarak.',
              'Gunakan print("Jarak: ", jarak) dan print("Posisi baru: ", posisi_baru).'
            ],
            solution: `var posisi_awal = 100
var kecepatan = 125
var delta = 0.5
var arah = 1

var jarak = kecepatan * delta * arah
var posisi_baru = posisi_awal + jarak

print("Jarak: ", jarak)
print("Posisi baru: ", posisi_baru)`
          }
        },
        {
          id: 'collision-physics',
          title: 'Collision & Fisika',
          summary: 'Deteksi tabrakan dan buat dunia game terasa nyata.',
          minutes: 12,
          xp: 25,
          type: 'quiz',
          theory: `
            <p class="lead">Collision membuat objek bisa bertabrakan, memicu skor, atau menghentikan gerakan. Godot menyediakan beberapa jenis body untuk kebutuhan berbeda.</p>
            <h3>Jenis body 2D</h3>
            <ul>
              <li><b>CharacterBody2D</b> — untuk karakter yang digerakkan kode, seperti player dan musuh.</li>
              <li><b>RigidBody2D</b> — untuk objek yang dikendalikan fisika, seperti orb dan kotak.</li>
              <li><b>StaticBody2D</b> — untuk objek diam: lantai, dinding, platform.</li>
              <li><b>Area2D</b> — untuk mendeteksi masuk/keluar tanpa menabrak secara fisik, seperti pendar.</li>
            </ul>
            <h3>CollisionShape2D</h3>
            <p>Setiap body membutuhkan <code>CollisionShape2D</code> sebagai child untuk menentukan bentuk tabrakannya. Pilih bentuk seperti RectangleShape2D atau CircleShape2D di Inspector.</p>
            <h3>Mendeteksi tabrakan</h3>
            <pre class="snippet"><code>func _on_body_entered(body):
    if body.is_in_group("player"):
        print("Pendar diambil!")
        queue_free()</code></pre>
            <p>Hubungkan signal <code>body_entered</code> dari Area2D ke fungsi tersebut. <code>queue_free()</code> menghapus node pendar dengan aman di akhir frame.</p>
            <h3>Collision layers</h3>
            <p>Layer dan mask mengatur siapa yang bertabrakan dengan siapa. Gunakan layer terpisah untuk player, musuh, dan environment agar deteksi tidak saling mengganggu.</p>
            <div class="callout"><b>Tips:</b> saat collision tidak bekerja, periksa tiga hal: CollisionShape2D ada, posisinya benar, dan layer/mask cocok.</div>
          `,
          demo: {
            type: 'gravity',
            title: 'Ruang Gravitasi: orb & tumbukan',
            text: 'Atur GRAVITY, material.bounce, dan RADIUS orb baru, lalu perhatikan bagaimana orb memantul di dinding, lantai, dan sesama orb di ruang gelap. Aktifkan vektor untuk melihat arah gerak.',
            note: 'Dalam Godot, orb seperti ini biasanya memakai RigidBody2D dengan PhysicsMaterial (bounce) dan CollisionShape2D.'
          },
          quiz: [
            {
              q: 'Node yang cocok untuk karakter yang digerakkan dengan move_and_slide() adalah...',
              options: ['CharacterBody2D', 'RigidBody2D', 'StaticBody2D'],
              answer: 0,
              explain: 'CharacterBody2D dirancang untuk gerakan yang dikendalikan kode, bukan simulasi fisika penuh.'
            },
            {
              q: 'Node yang menyimpan bentuk collision adalah...',
              options: ['CollisionShape2D', 'Sprite2D', 'Camera2D'],
              answer: 0,
              explain: 'CollisionShape2D menjadi child dari body dan menentukan bentuk area tabrakan.'
            },
            {
              q: 'Signal Area2D saat body lain masuk ke areanya adalah...',
              options: ['body_entered', 'pressed', 'timeout'],
              answer: 0,
              explain: 'body_entered memberi tahu saat PhysicsBody2D masuk. pressed milik Button, timeout milik Timer.'
            }
          ]
        },
        {
          id: 'ui-hud',
          title: 'UI & HUD',
          summary: 'Tampilkan skor, nyawa, dan tombol dengan rapi di layar.',
          minutes: 12,
          xp: 25,
          type: 'quiz',
          theory: `
            <p class="lead">HUD (Heads-Up Display) menampilkan informasi penting tanpa mengganggu permainan: skor, HP, waktu, dan tombol.</p>
            <h3>CanvasLayer</h3>
            <p>UI biasanya diletakkan di bawah <code>CanvasLayer</code> agar tidak ikut bergerak saat kamera mengikuti player. CanvasLayer punya properti <code>layer</code> untuk mengatur urutan tampil.</p>
            <pre class="snippet"><code>HUD (CanvasLayer)
└── MarginContainer
    ├── HPLabel (Label)
    ├── HPBar (ProgressBar)
    └── SkorLabel (Label)</code></pre>
            <h3>Control node</h3>
            <ul>
              <li><b>Label</b> — menampilkan teks.</li>
              <li><b>Button</b> — tombol dengan signal pressed.</li>
              <li><b>ProgressBar</b> — bar nilai, cocok untuk HP.</li>
              <li><b>TextureRect</b> — menampilkan ikon atau gambar.</li>
            </ul>
            <h3>Anchor &amp; container</h3>
            <p>Anchor menentukan posisi relatif terhadap layar. Container seperti MarginContainer, VBoxContainer, dan HBoxContainer mengatur posisi child secara otomatis, sehingga UI tetap rapi di berbagai resolusi.</p>
            <h3>Memperbarui HUD</h3>
            <pre class="snippet"><code>func update_hp(value):
    $HUD/HPBar.value = value
    $HUD/HPLabel.text = str(value) + " / 100"</code></pre>
            <p>Panggil fungsi ini saat HP berubah, atau hubungkan lewat signal agar HUD tidak perlu mengecek terus-menerus.</p>
            <div class="callout"><b>Tips:</b> uji UI di resolusi berbeda. Gunakan container dan anchor, bukan posisi manual, agar layout tidak berantakan.</div>
          `,
          quiz: [
            {
              q: 'Agar UI tidak ikut bergerak bersama kamera, letakkan di bawah node...',
              options: ['CanvasLayer', 'Sprite2D', 'Area2D'],
              answer: 0,
              explain: 'CanvasLayer membuat UI berada di lapisan layar yang independen dari dunia game.'
            },
            {
              q: 'Node untuk menampilkan teks di Godot 4 adalah...',
              options: ['Label', 'TextEdit', 'Sprite2D'],
              answer: 0,
              explain: 'Label menampilkan teks untuk UI. TextEdit untuk input teks.'
            },
            {
              q: 'Node yang cocok untuk bar HP adalah...',
              options: ['ProgressBar', 'Button', 'ColorRect'],
              answer: 0,
              explain: 'ProgressBar menampilkan nilai min/max sebagai bar. Cocok untuk HP, stamina, atau XP.'
            }
          ]
        }
      ]
    },
    {
      id: 'proyek',
      title: 'Proyek: Pendar Rimba',
      icon: '🌿',
      color: '#4ade80',
      tagline: 'Rangkai semua yang dipelajari menjadi game 2D lengkap.',
      lessons: [
        {
          id: 'proyek-setup',
          title: 'Menyiapkan Proyek Pendar Rimba',
          summary: 'Rencanakan scene, folder, dan input sebelum mulai menulis kode.',
          minutes: 10,
          xp: 20,
          type: 'quiz',
          theory: `
            <p class="lead">Kita akan membuat Pendar Rimba: player bergerak, mengumpulkan pendar, skor bertambah, dan game berakhir saat waktu atau HP habis. Mulailah dengan struktur yang rapi.</p>
            <h3>Rencana scene</h3>
            <pre class="snippet"><code>Main (Node2D)
├── Player (CharacterBody2D)
├── PendarContainer (Node2D)
├── HUD (CanvasLayer)
└── GameOver (CanvasLayer)</code></pre>
            <p>Setiap bagian dibuat sebagai scene terpisah: <code>main.tscn</code>, <code>player.tscn</code>, <code>pendar.tscn</code>, dan <code>hud.tscn</code>. Main menyusun semuanya.</p>
            <h3>Struktur folder</h3>
            <pre class="snippet"><code>res://
├── scenes/
│   ├── main.tscn
│   ├── player.tscn
│   ├── pendar.tscn
│   └── hud.tscn
├── scripts/
├── assets/
└── project.godot</code></pre>
            <h3>Checklist sebelum coding</h3>
            <ul>
              <li>Buat project baru dengan renderer Compatibility.</li>
              <li>Tambahkan action input <code>kiri</code>, <code>kanan</code>, dan <code>lompat</code>.</li>
              <li>Siapkan sprite player dan pendar (bisa dari aset gratis seperti Kenney).</li>
              <li>Atur <b>Main Scene</b> di Project Settings &gt; Application &gt; Run.</li>
            </ul>
            <div class="callout"><b>Kebiasaan baik:</b> simpan file dengan nama yang jelas dan konsisten. Project kecil pun akan lebih mudah dirawat.</div>
          `,
          demo: {
            type: 'pendar',
            title: 'Preview: Pendar Rimba',
            text: 'Ini gambaran game yang akan kamu bangun: gerakkan player, kumpulkan pendar, dan kejar skor sebelum waktu habis. Coba atur SPEED dan nilai pendar += di panel.',
            note: 'Skor dan timer di demo meniru HUD yang akan kamu buat dengan Label, ProgressBar, dan Timer.',
            options: { timeLimit: 30 }
          },
          quiz: [
            {
              q: 'Folder yang tepat untuk menyimpan file scene (.tscn) adalah...',
              options: ['scenes/', 'assets/', 'scripts/'],
              answer: 0,
              explain: 'Pisahkan scene, script, dan aset ke folder masing-masing agar project rapi.'
            },
            {
              q: 'Main scene diatur di...',
              options: [
                'Project Settings > Application > Run',
                'Inspector > Texture',
                'Input Map'
              ],
              answer: 0,
              explain: 'Project Settings > Application > Run > Main Scene menentukan scene pertama yang dijalankan.'
            },
            {
              q: 'Node root yang cocok untuk level 2D adalah...',
              options: ['Node2D', 'Node3D', 'Control'],
              answer: 0,
              explain: 'Node2D cocok sebagai akar level 2D. Control untuk UI, Node3D untuk dunia 3D.'
            }
          ]
        },
        {
          id: 'proyek-movement',
          title: 'Player Movement & Animasi',
          summary: 'Gerakkan player per frame dan gunakan fungsi agar kode rapi.',
          minutes: 14,
          xp: 30,
          type: 'code',
          theory: `
            <p class="lead">Sekarang kita hitung pergerakan player. Pola yang sama dipakai di game sungguhan: kecepatan dikali delta, lalu ditambahkan ke posisi.</p>
            <h3>Script player di Godot</h3>
            <pre class="snippet"><code>extends CharacterBody2D

var kecepatan = 80.0

func _physics_process(delta):
    var arah = Input.get_axis("kiri", "kanan")
    velocity.x = arah * kecepatan
    move_and_slide()

    if arah != 0:
        $AnimatedSprite2D.flip_h = arah &lt; 0
        $AnimatedSprite2D.play("run")
    else:
        $AnimatedSprite2D.play("idle")</code></pre>
            <h3>Memisahkan logika ke fungsi</h3>
            <p>Fungsi membuat kode lebih mudah diuji. Kita bisa membuat fungsi <code>hitung_posisi</code> yang menerima posisi, kecepatan, dan delta:</p>
            <pre class="snippet"><code>func hitung_posisi(posisi, kecepatan, delta):
    return posisi + kecepatan * delta</code></pre>
            <p>Pada latihan, kita memanggil fungsi itu di dalam perulangan untuk mensimulasikan tiga frame gerakan.</p>
            <div class="callout"><b>Tips:</b> gunakan <code>_physics_process</code> untuk gerakan player, bukan <code>_process</code>, agar fisikanya konsisten.</div>
          `,
          demo: {
            type: 'platformer',
            title: 'Preview gerakan player',
            text: 'Coba kendalikan player dan capai bendera. Ubah SPEED, JUMP_VELOCITY, dan GRAVITY untuk melihat cara input, fisika, dan platform bekerja bersama.',
            note: 'Di project asli, nilai delta dan move_and_slide() mengatur gerakan ini setiap frame fisika.'
          },
          task: {
            instructions: 'Buat fungsi <code>hitung_posisi(posisi, kecepatan, delta)</code> yang mengembalikan posisi + kecepatan dikali delta. Mulai dari posisi 0, lakukan 3 kali gerakan dengan kecepatan 80 dan delta 0.5. Cetak posisi setelah setiap frame dengan format target.',
            starter: `# Buat fungsi hitung_posisi di sini.


var posisi = 0

# Lakukan 3 frame pergerakan dengan kecepatan 80 dan delta 0.5
# Cetak "Frame 1: ...", "Frame 2: ...", "Frame 3: ..."
`,
            expectedOutput: ['Frame 1: 40', 'Frame 2: 80', 'Frame 3: 120'],
            hints: [
              'Fungsi cukup berisi satu baris: return posisi + kecepatan * delta.',
              'Gunakan for frame in range(3): lalu panggil fungsi dan simpan hasilnya ke posisi.',
              'Nomor frame untuk print adalah frame + 1.'
            ],
            solution: `func hitung_posisi(posisi, kecepatan, delta):
    return posisi + kecepatan * delta

var posisi = 0

for frame in range(3):
    posisi = hitung_posisi(posisi, 80, 0.5)
    print("Frame ", frame + 1, ": ", posisi)`
          }
        },
        {
          id: 'proyek-pendar',
          title: 'Spawn & Kumpulkan Pendar',
          summary: 'Hitung skor dari pendar yang dikumpulkan.',
          minutes: 14,
          xp: 30,
          type: 'code',
          theory: `
            <p class="lead">Pendar adalah tujuan utama permainan. Saat player menyentuh pendar, pendar menghilang dan skor bertambah.</p>
            <h3>Scene pendar</h3>
            <pre class="snippet"><code>Pendar (Area2D)
├── Sprite2D
└── CollisionShape2D</code></pre>
            <p>Pendar memakai Area2D karena hanya perlu mendeteksi sentuhan, tidak perlu menabrak secara fisik.</p>
            <h3>Script pendar</h3>
            <pre class="snippet"><code>extends Area2D

var nilai = 10
var skor_global = 0

func _on_body_entered(body):
    if body.is_in_group("player"):
        skor_global += nilai
        queue_free()</code></pre>
            <p>Pada project sungguhan, skor biasanya disimpan di Main atau sebuah autoload agar bisa diakses HUD. Untuk latihan ini, kita fokus pada logika penjumlahan skor.</p>
            <h3>Menghitung skor dari daftar pendar</h3>
            <p>Array sangat cocok untuk menyimpan nilai pendar, lalu jumlahkan dengan perulangan:</p>
            <pre class="snippet"><code>var pendar = [10, 25, 50, 10]
var skor = 0

for nilai in pendar:
    skor += nilai</code></pre>
            <p>Jumlah pendar dan total skor itulah yang akan ditampilkan di HUD.</p>
            <div class="callout"><b>Tips:</b> gunakan <code>queue_free()</code>, bukan <code>free()</code>, agar node dihapus dengan aman setelah frame selesai.</div>
          `,
          demo: {
            type: 'pendar',
            title: 'Coba kumpulkan pendar',
            text: 'Kumpulkan pendar sebelum waktu habis. Nilai awal pendar 10 poin—atur SPEED dan pendar += di panel, lalu lihat skor dan timer diperbarui di HUD.',
            note: 'Di Godot, pendar adalah Area2D dengan signal body_entered yang menambah skor lalu memanggil queue_free().',
            options: { timeLimit: 30 }
          },
          task: {
            instructions: 'Diberikan array pendar berisi [10, 25, 50, 10]. Jumlahkan seluruh nilainya dengan perulangan, lalu cetak jumlah pendar dan total skor sesuai target.',
            starter: `var pendar = [10, 25, 50, 10]
var skor = 0

# Jumlahkan nilai pendar dengan for
# Cetak "Pendar: ..." dan "Skor: ..."
`,
            expectedOutput: ['Pendar: 4', 'Skor: 95'],
            hints: [
              'Jumlah pendar bisa didapat dari pendar.size().',
              'Gunakan for nilai in pendar: lalu skor += nilai.',
              'Cetak skor setelah perulangan selesai.'
            ],
            solution: `var pendar = [10, 25, 50, 10]
var skor = 0

for nilai in pendar:
    skor += nilai

print("Pendar: ", pendar.size())
print("Skor: ", skor)`
          }
        },
        {
          id: 'proyek-gameover',
          title: 'Game Over & Restart',
          summary: 'Akhiri permainan dengan rapi dan beri pemain cara untuk mencoba lagi.',
          minutes: 14,
          xp: 30,
          type: 'code',
          theory: `
            <p class="lead">Game yang baik punya akhir yang jelas. Saat HP habis atau waktu tamat, tampilkan layar Game Over dan biarkan pemain mengulang.</p>
            <h3>Mengurangi HP</h3>
            <pre class="snippet"><code>var hp = 100

func _on_timer_timeout():
    hp -= 25
    if hp &lt;= 0:
        game_over()</code></pre>
            <h3>Menampilkan layar Game Over</h3>
            <pre class="snippet"><code>func game_over():
    get_tree().paused = true
    $GameOver.visible = true</code></pre>
            <p>Menghentikan tree membuat semua proses berhenti. Pastikan node UI Game Over memakai process mode <b>When Paused</b> agar tombolnya tetap bisa diklik.</p>
            <h3>Restart</h3>
            <pre class="snippet"><code>func _on_restart_pressed():
    get_tree().paused = false
    get_tree().reload_current_scene()</code></pre>
            <p><code>reload_current_scene()</code> memuat ulang scene utama dari awal—skor, posisi, dan pendar kembali ke kondisi semula.</p>
            <div class="callout"><b>Tips:</b> uji restart berkali-kali. Bug paling umum adalah paused tidak di-reset atau data skor tidak dikosongkan.</div>
          `,
          demo: {
            type: 'pendar',
            title: 'Uji kondisi Game Over',
            text: 'Waktu hanya 20 detik. Setelah timer habis, layar Game Over muncul. Tekan Ulangi untuk memulai lagi seperti reload_current_scene().',
            note: 'Perhatikan alurnya: timer habis, permainan berhenti, lalu pemain bisa restart. Pola ini sama dengan layar Game Over di project Godot-mu.',
            options: { timeLimit: 20 }
          },
          task: {
            instructions: 'HP player 100. Setiap detik berkurang 25 selama 4 detik. Kurangi HP dengan perulangan atau perkalian, lalu jika HP kurang dari atau sama dengan 0 cetak "Game Over" dan "Tekan R untuk restart".',
            starter: `var hp = 100
var damage_per_detik = 25
var waktu = 4

# Hitung HP akhir
# Jika hp <= 0, cetak pesan game over
`,
            expectedOutput: ['Game Over', 'Tekan R untuk restart'],
            hints: [
              'Total damage adalah damage_per_detik * waktu = 100.',
              'Gunakan if hp <= 0: untuk memeriksa kondisi game over.',
              'Kedua pesan dicetak di dalam blok if tersebut.'
            ],
            solution: `var hp = 100
var damage_per_detik = 25
var waktu = 4

hp = hp - damage_per_detik * waktu

if hp <= 0:
    print("Game Over")
    print("Tekan R untuk restart")`
          }
        },
        {
          id: 'proyek-export',
          title: 'Export Game',
          summary: 'Bawa game keluar dari editor dan bagikan ke dunia.',
          minutes: 12,
          xp: 25,
          type: 'quiz',
          theory: `
            <p class="lead">Setelah game berjalan di editor, langkah terakhir adalah export—mengemasnya menjadi aplikasi yang bisa dimainkan orang lain.</p>
            <h3>1. Unduh export template</h3>
            <p>Buka <b>Editor &gt; Manage Export Templates</b>, lalu unduh template yang sesuai versi Godot. Template berisi mesin yang dibutuhkan untuk build.</p>
            <h3>2. Buat preset export</h3>
            <p>Buka <b>Project &gt; Export</b>, klik <b>Add</b>, lalu pilih platform:</p>
            <ul>
              <li><b>Windows Desktop</b> — file .exe yang bisa dijalankan langsung.</li>
              <li><b>Web</b> — file HTML5 yang bisa diunggah ke itch.io atau server statis.</li>
              <li><b>Linux</b>, <b>macOS</b>, <b>Android</b> — sesuai targetmu.</li>
            </ul>
            <h3>3. Export dan uji</h3>
            <p>Klik <b>Export Project</b>, pilih folder tujuan, lalu jalankan hasilnya di perangkat lain. Uji dari awal sampai game over—jangan hanya scene tertentu.</p>
            <h3>4. Bagikan</h3>
            <p>Untuk web, kompres folder build menjadi ZIP lalu unggah ke itch.io sebagai HTML game. Untuk desktop, bagikan ZIP berisi .exe dan folder data.</p>
            <div class="callout"><b>Tips:</b> build web butuh server (tidak bisa dibuka lewat file://). itch.io adalah cara termudah untuk mencobanya.</div>
          `,
          quiz: [
            {
              q: 'Export template diunduh melalui...',
              options: [
                'Editor > Manage Export Templates',
                'Project Settings > Input Map',
                'Asset Library > Plugins'
              ],
              answer: 0,
              explain: 'Template export berisi runtime platform target dan harus sesuai versi Godot.'
            },
            {
              q: 'Target export yang biasanya diunggah ke itch.io adalah...',
              options: ['Web', 'Android', 'Windows Desktop'],
              answer: 0,
              explain: 'Build Web (HTML5) bisa dimainkan langsung di browser dan diunggah ke itch.io.'
            },
            {
              q: 'Sebelum membagikan build, sebaiknya...',
              options: [
                'Mengujinya dari awal sampai akhir di perangkat target',
                'Menghapus semua script',
                'Mengganti nama project menjadi lebih panjang'
              ],
              answer: 0,
              explain: 'Uji build nyata di target—banyak masalah hanya muncul di luar editor.'
            }
          ]
        }
      ]
    },
    {
      id: 'lanjut',
      title: 'Melangkah Lebih Jauh',
      icon: '🌌',
      color: '#ff7ab8',
      tagline: 'Dari game pertama menuju perjalanan game developer yang panjang.',
      lessons: [
        {
          id: 'pengenalan-3d',
          title: 'Mengenal Dunia 3D',
          summary: 'Pindahkan konsep 2D ke ruang tiga dimensi.',
          minutes: 10,
          xp: 20,
          type: 'quiz',
          theory: `
            <p class="lead">Godot bukan hanya untuk 2D. Konsep node, scene, signal, dan script yang sudah kamu pelajari tetap berlaku di 3D—hanya saja objeknya punya tiga sumbu: X, Y, dan Z.</p>
            <h3>Node penting di 3D</h3>
            <ul>
              <li><code>Node3D</code> — node dasar dengan transformasi 3D.</li>
              <li><code>MeshInstance3D</code> — menampilkan model 3D.</li>
              <li><code>Camera3D</code> — kamera pandangan pemain.</li>
              <li><code>DirectionalLight3D</code> — cahaya matahari.</li>
              <li><code>CharacterBody3D</code> — karakter yang digerakkan kode.</li>
              <li><code>StaticBody3D</code> — lantai dan dinding.</li>
            </ul>
            <h3>Contoh scene 3D sederhana</h3>
            <pre class="snippet"><code>World (Node3D)
├── DirectionalLight3D
├── Camera3D
├── Ground (StaticBody3D)
│   ├── MeshInstance3D
│   └── CollisionShape3D
└── Player (CharacterBody3D)
    ├── MeshInstance3D
    └── CollisionShape3D</code></pre>
            <h3>Script gerak 3D</h3>
            <pre class="snippet"><code>extends CharacterBody3D

var kecepatan = 5.0

func _physics_process(delta):
    var input = Input.get_vector("kiri", "kanan", "maju", "mundur")
    var arah = (transform.basis * Vector3(input.x, 0, input.y)).normalized()
    velocity.x = arah.x * kecepatan
    velocity.z = arah.z * kecepatan
    move_and_slide()</code></pre>
            <p>Perhatikan bahwa pola kecepatan × delta dan move_and_slide() tetap sama. Itulah kekuatan memahami fondasi.</p>
            <div class="callout"><b>Tips:</b> mulai 3D dengan scene kosong, satu cahaya, satu kamera, dan satu kotak. Tambahkan satu hal setiap kali.</div>
          `,
          quiz: [
            {
              q: 'Node dasar untuk objek 3D di Godot adalah...',
              options: ['Node3D', 'Node2D', 'Spatial2D'],
              answer: 0,
              explain: 'Node3D menyimpan posisi, rotasi, dan skala dalam ruang 3D.'
            },
            {
              q: 'Node kamera 3D adalah...',
              options: ['Camera3D', 'Camera2D', 'Viewport3D'],
              answer: 0,
              explain: 'Camera3D menentukan sudut pandang di dunia 3D.'
            },
            {
              q: 'Karakter 3D yang digerakkan dengan fisika memakai node...',
              options: ['CharacterBody3D', 'RigidBody2D', 'Area3D'],
              answer: 0,
              explain: 'CharacterBody3D adalah pasangan 3D dari CharacterBody2D.'
            }
          ]
        },
        {
          id: 'langkah-selanjutnya',
          title: 'Roadmap & Sumber Belajar',
          summary: 'Rencana 90 hari setelah kursus dan kebiasaan yang membuatmu terus maju.',
          minutes: 10,
          xp: 25,
          type: 'quiz',
          theory: `
            <p class="lead">Selamat! Kamu sudah melewati fondasi Godot dan menyelesaikan proyek pertama. Sekarang saatnya menjaga momentum.</p>
            <h3>Rencana 90 hari</h3>
            <ul>
              <li><b>Minggu 1–2:</b> ulangi Pendar Rimba tanpa melihat tutorial, lalu tambahkan satu fitur baru.</li>
              <li><b>Minggu 3–4:</b> buat game kecil kedua dengan mekanik berbeda—misalnya endless runner.</li>
              <li><b>Bulan 2:</b> pelajari topik lanjutan: autoload, resource kustom, save/load, Tween.</li>
              <li><b>Bulan 3:</b> ikut game jam atau publikasikan satu game kecil di itch.io.</li>
            </ul>
            <h3>Kebiasaan yang paling berpengaruh</h3>
            <ul>
              <li><b>Selesaikan, jangan sempurnakan.</b> Game kecil yang rilis lebih berharga daripada project besar yang mangkrak.</li>
              <li><b>Baca dokumentasi resmi.</b> docs.godotengine.org adalah sumber paling akurat.</li>
              <li><b>Bedah project orang lain.</b> Pelajari struktur scene dan script yang rapi.</li>
              <li><b>Simpan versi cadangan.</b> Gunakan Git dan commit secara rutin.</li>
            </ul>
            <h3>Sumber yang layak diikuti</h3>
            <p>Dokumentasi Godot, kanal YouTube GDQuest dan HeartBeast, komunitas Godot di Discord/Reddit, serta halaman game jam di itch.io. Jangan terjebak menonton tutorial tanpa membuat sesuatu.</p>
            <div class="callout"><b>Tantangan terakhir:</b> buka editor Godot hari ini dan buat perubahan kecil pada Pendar Rimba. Langkah kecil yang konsisten mengalahkan semangat sesaat.</div>
          `,
          quiz: [
            {
              q: 'Sumber dokumentasi paling akurat untuk Godot adalah...',
              options: ['docs.godotengine.org', 'Wikipedia', 'forum game lain'],
              answer: 0,
              explain: 'Dokumentasi resmi selalu mengikuti versi terbaru dan menjelaskan API secara lengkap.'
            },
            {
              q: 'Cara paling efektif meningkatkan kemampuan membuat game adalah...',
              options: [
                'Menyelesaikan proyek kecil sampai selesai',
                'Menonton tutorial sebanyak mungkin tanpa praktik',
                'Menunggu ide yang sempurna'
              ],
              answer: 0,
              explain: 'Proyek kecil yang selesai mengajarkan seluruh siklus: desain, implementasi, uji, dan rilis.'
            },
            {
              q: 'Apa langkah berikutnya yang disarankan setelah kursus ini?',
              options: [
                'Membuat game kecil sendiri dan mempublikasikannya',
                'Berhenti belajar karena sudah selesai',
                'Langsung membuat MMO dengan tim besar'
              ],
              answer: 0,
              explain: 'Game kecil yang selesai adalah cara terbaik membangun portofolio dan kepercayaan diri.'
            }
          ]
        }
      ]
    }
  ]
};

let lessonCounter = 0;
COURSE.modules.forEach((module, moduleIndex) => {
  module.index = moduleIndex;
  module.lessons.forEach((lesson) => {
    lessonCounter += 1;
    lesson.number = lessonCounter;
    lesson.moduleId = module.id;
    lesson.moduleTitle = module.title;
    lesson.moduleIcon = module.icon;
    lesson.moduleColor = module.color;
  });
});

COURSE.totalLessons = lessonCounter;
const ALL_LESSONS = COURSE.modules.flatMap((module) => module.lessons);

function findLesson(id) {
  return ALL_LESSONS.find((lesson) => lesson.id === id) || null;
}

function findModule(id) {
  return COURSE.modules.find((module) => module.id === id) || null;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { COURSE, ALL_LESSONS, findLesson, findModule };
}
