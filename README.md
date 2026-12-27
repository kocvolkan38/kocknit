# 🧶 KocKnit - Profesyonel Örgü Deseni Tasarım ve Canlı Önizleme Sistemi

Tablet ve kalem (Apple Pencil, S-Pen vb.) odaklı, Chrome tarayıcısı üzerinden çalışan profesyonel örgü deseni (knitting chart) tasarım ve gerçek zamanlı render uygulaması.

---

## 🚀 Erişim ve Port Bilgileri

Sunucu arka planda sürekli olarak çalışmaktadır:
* **Yerel Ağ (Tablet Chrome Erişimi):** `http://<sunucu-ip-adresiniz>:5050`
* **Sunucu Yerel (Localhost):** `http://localhost:5050`

---

## ✨ Özellikler

### 1. Piksel Piksel Örgü Şeması Çizim Alanı
* **0.75 İlmek Oranı (Knitting Gauge 4:3):** Gerçek örgü ilmekleri kare değildir, yatayda daha geniştir. `KocKnit`, Knithub kaynaklarında tespit edilen `21/28` (0.75) oranını kullanarak örüldüğünde desenin nasıl görüneceğini tam doğrulukla simüle eder (istenirse 1:1 kare moda geçilebilir).
* **Numaralandırılmış İlmek & Satır Şebekesi:** Örgü standartlarına uygun olarak alt satırdan yukarıya doğru satır numaraları ve 5'li kılavuz çizgileri.
* **Satır Takipçisi (Knitting Row Stepper):** Örgü örerken hangi satırda olduğunuzu gösteren aktif satır vurgusu, klavye yukarı/aşağı okları veya arayüz butonları ile tek adımda ilerleme.

### 2. Tablet Kalem Önceliği & El Ayası Koruması (Palm Rejection)
* **Kalem Önceliği (Stylus-Only Mode):** Apple Pencil / S-Pen gibi kalemlerle çizim yapılırken el ayanızın (avuç içi) ekrana temas etmesi yanlış çizim oluşturmaz.
* **İki Parmakla Kaydırma & Yakınlaştırma (Pinch-to-Zoom & Pan):** Çizim alanında 2 parmakla serbestçe gezinebilir ve büyütüp küçültebilirsiniz.

### 3. Çift Modlu Canlı Önizleme (Real-Time Live Preview)
* **Bölünmüş Ekran Ayarı (Split Divider):** Çizim tuvali ile önizleme arasındaki ayıraç dikey olarak serbestçe sürüklenebilir (veya 50/50, 70/30, 30/70 hazır butonlar kullanılabilir).
* **Mod 1: Gerçekçi Örgü Kumaşı (Swatch):**
  * Prosedürel 3D V-ilmeği gölgelendirmesi, bükümlü yün lifleri ve tüylenme efekti.
  * 3 İplik Türü: **Pamuk (Crisp Cotton)**, **Yün (Soft Wool)**, **Tiftik (Mohair / Fuzzy)**.
* **Mod 2: Kıyafet Giydirme (Garment Mockup):**
  * Tasarlanan deseni anında gerçek ürünlere giydirir: **Bere (Beanie)**, **Kazak (Sweater)**, **Eldiven (Mittens)**, **Çorap (Socks)**.
  * Kol açısı dönüş matrisleri, gölgelendirme (shading multiply) ve lastik maskeleri Knithub motoruyla birebir uyumludur.

### 4. Gizlenebilir Üst Araç Çubuğu (Collapsible Toolbar)
* Üstteki `Gizle` butonuna basıldığında araç çubuğu tamamen yukarı katlanır; tablette çizim için tüm ekran kullanılabilir hale gelir.
* Sol üstteki yüzen butona basılarak araç çubuğu anında tekrar açılabilir.

### 5. Sunucuda Veri Saklama & Yönetim
* Tüm desenler `/DATA/AppData/kocknit/projects/` dizininde JSON formatında güvenle saklanır.
* Projeler menüsünden kayıtlı desenler listelenebilir, açılabilir, kopyalanabilir ve dışa aktarılabilir (Yüksek çözünürlüklü Şema PNG, Kumaş PNG veya Mockup PNG).

---

## 🛠️ Sunucuyu Başlatma / Durdurma Komutları

```bash
# Servisi başlatma:
cd /DATA/AppData/kocknit
node server.js &

# Portu kontrol etme:
curl http://localhost:5050/api/projects
```
