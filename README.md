# Sadə CRM

Azərbaycan və ingilis dillərində sadə CRM: müştərilər, satış, xərclər və mənfəət.
Səhifələr GitHub Pages-də işləyir, məlumatlar isə **Supabase** verilənlər bazasında saxlanılır.
Kənar kitabxana istifadə olunmur.

## Fayllar

| Fayl | Nə üçündür |
|---|---|
| `index.html` | CRM-in özü (Dashboard, Müştərilər, Satış, Maliyyə) |
| `login.html` | Giriş, qeydiyyat, şifrəni unutdum, yeni şifrə |
| `api.js` | Supabase ilə əlaqə — **ayarlar buraya yazılır** |
| `database/schema.sql` | Verilənlər bazasının strukturu və giriş qaydaları |

## Quraşdırma (təxminən 15 dəqiqə)

### 1. Supabase layihəsi yaradın
1. https://supabase.com saytında **jmehdiyevj@gmail.com** ilə qeydiyyatdan keçin (pulsuz plan kifayətdir).
2. **New project** → ad verin (məs. `simple-crm`), verilənlər bazası şifrəsi təyin edin, region olaraq Avropanı seçin (məs. Frankfurt).
3. Layihə hazır olana qədər 1–2 dəqiqə gözləyin.

### 2. Bazanın strukturunu yaradın
1. Sol menyuda **SQL Editor** → **New query**.
2. `database/schema.sql` faylının bütün məzmununu yapışdırın → **Run**.
3. **Table Editor**-da `profiles`, `customers`, `expenses`, `admin_emails` cədvəlləri görünməlidir.

### 3. Saytı bazaya qoşun
1. **Project Settings → API** (və ya **Data API**) bölməsindən iki dəyəri kopyalayın:
   - **Project URL** (məs. `https://abcdefgh.supabase.co`)
   - **anon public** açarı (uzun mətn; yeni layihələrdə "publishable key" adlanır)
2. `api.js` faylının yuxarısındakı iki sətri dəyişin:
   ```js
   const SUPABASE_URL = "https://abcdefgh.supabase.co";
   const SUPABASE_ANON_KEY = "sizin-anon-açarınız";
   ```
   Bu açar brauzer üçündür və paylaşmaq təhlükəsizdir — məlumatları `schema.sql`-dəki giriş qaydaları qoruyur.
   **`service_role` (secret) açarını heç vaxt bu fayla yazmayın.**

### 4. E-poçt linklərinin ünvanını yazın
**Authentication → URL Configuration**:
- **Site URL**: saytınızın giriş səhifəsi, məs. `https://istifadeci-adi.github.io/simple-crm/login.html`
- **Redirect URLs**: eyni ünvanı əlavə edin.

Bu olmasa, təsdiq və şifrə bərpası linkləri səhv ünvana aparacaq.

### 5. Faylları GitHub-a yükləyin
`index.html`, `login.html`, `api.js` (və istəsəniz `database/` qovluğu) reponun əsas qovluğuna yüklənməlidir.
GitHub Pages bir-iki dəqiqəyə yenilənir.

### 6. Admin hesabını yaradın
1. Saytın giriş səhifəsində **Qeydiyyatdan keçin** → **jmehdiyevj@gmail.com** ilə şifrənizi təyin edin.
2. Poçtunuza gələn təsdiq linkinə basın → CRM açılır, yuxarıda **Admin** nişanı görünür.
3. Baza boşdursa, **Nümunə məlumatları əlavə et** düyməsi ilə başlaya bilərsiniz.

## Kim nəyi görür

- **Admin** (`admin_emails` cədvəlindəki e-poçt, hazırda jmehdiyevj@gmail.com): müştəri və xərc əlavə edir, dəyişir, silir; müştəri statusunu, xərcin kateqoriyasını və məbləğini cədvəldə birbaşa dəyişə bilir.
- **Qeydiyyatdan keçən digər istifadəçilər**: bütün göstəricilərə, müştərilərə və xərclərə **yalnız baxa** bilər — əlavə, dəyişiklik və silmə mümkün deyil. Yuxarıda "Yalnız baxış" nişanı görünür.
- Daxil olmamış ziyarətçi heç nə görə bilməz.
- Bu qaydalar brauzerdə yox, **verilənlər bazasının özündə** (Row Level Security) yoxlanılır — bax `database/002_viewers_read_only.sql`.
- Yeni admin əlavə etmək üçün SQL Editor-da:
  ```sql
  insert into admin_emails (email) values ('yeni-admin@example.com');
  update profiles set role = 'admin' where email = 'yeni-admin@example.com';
  ```

## Vacib: e-poçt göndərmə məhdudiyyəti

Supabase-in daxili poçt xidməti yalnız sınaq üçündür: **saatda çox az məktub** göndərir və
**yalnız Supabase layihənizin komanda üzvlərinə** (yəni sizə) məktub çatdırır.
Başqa istifadəçilər qeydiyyat təsdiqi və şifrə bərpası məktubu almayacaq.

Başqa insanlar da istifadə edəcəksə, iki yol var:
- **Tövsiyə olunan:** öz SMTP xidmətinizi qoşun — **Authentication → Emails → SMTP Settings**
  (məs. Brevo, Resend, Mailtrap; çoxunun pulsuz planı var).
- **Müvəqqəti:** **Authentication → Sign In / Providers → Email** bölməsində **Confirm email**-i söndürün.
  Onda qeydiyyatdan sonra dərhal daxil olmaq olur, amma şifrə bərpası məktubu yenə yalnız SMTP ilə işləyəcək.
  Bu halda `admin_emails`-dəki ünvanla başqası sizdən əvvəl qeydiyyatdan keçə bilər — ona görə admin hesabını **əvvəlcə özünüz** yaradın.

### Hazırkı poçt ayarları (Brevo)

Supabase → **Authentication → Emails → SMTP Settings**-də Brevo qoşulub:
host `smtp-relay.brevo.com`, port `587`, istifadəçi adı `c79f83001@smtp-brevo.com`,
göndərən `jmehdiyevj@gmail.com` (ad: BizFlow). SMTP açarı (şifrə) yalnız Supabase-də saxlanılır, bu repoda yoxdur.

Brevo → **Security → Authorized IPs**-də **SMTP keys** üçün IP bloklama **söndürülüb**:
Supabase məktubları dəyişən serverlərdən göndərir, bloklama açıq olanda qeydiyyat
"Error sending confirmation email" xətası verir (logda: `525 5.7.1 Unauthorized IP address`).

Hesab təhlükəsizliyi: Google, GitHub, Vercel və Brevo hesablarında iki addımlı doğrulama (2FA) açıq saxlayın.

## Problemlər

| Görünən | Səbəb |
|---|---|
| "Verilənlər bazası qoşulmayıb" | `api.js`-də URL və açar yazılmayıb |
| "E-poçt və ya şifrə yanlışdır" | şifrə səhvdir və ya hesab yoxdur |
| "E-poçtunuz hələ təsdiqlənməyib" | poçtdakı təsdiq linkinə basın (spam qovluğuna da baxın) |
| "Çox sayda cəhd edildi" | e-poçt limitinə çatılıb — bir az gözləyin və ya SMTP qoşun |
| "Error sending confirmation email" | Supabase → Logs → Auth-da xətaya baxın; `Unauthorized IP address` görünsə, Brevo-da SMTP IP bloklamasını söndürün |
| Link "vaxtı bitib" deyir | linki yenidən istəyin; 4-cü addımdakı ünvanları yoxlayın |

## Yeniləmə

Sayt **https://crmproject1.vercel.app** ünvanında işləyir və bu repoya bağlıdır:
`main` branch-ə edilən hər dəyişiklik Vercel-də avtomatik yayımlanır (adətən 1 dəqiqə ərzində).
Müştəri və xərc məlumatları Supabase bazasında saxlanılır — fayl dəyişiklikləri onlara toxunmur.

## Dəyişikliklər tarixçəsi

### 12 dekabr 2026

- **Hesabatlar** bölməsi (5-ci simvol): dövr seçimi, aylar üzrə satış/xərc/mənfəət qrafiki, aylıq cədvəl, xərclərin kateqoriya bölgüsü; **Excel (.xlsx)** və **PDF / Çap** ixracı.
- **Xoş gəlmə pəncərəsi** — CRM-də hər yeni sessiyada istifadəçinin adı ilə; giriş səhifəsində isə saytı bu cihazda ilk dəfə açan yeni istifadəçiyə, daxil olmazdan əvvəl (AZ/RU/EN).
- Domen: variantlar yoxlanıldı (bizflowcrm.app, bizflowaz.com və s.), alış təxirə salındı.

### 10 dekabr 2026

**Kod (bu repoda, crmproject1.vercel.app-da canlı):**
- Giriş səhifəsi sadələşdi, bayraqlı dil seçimi əlavə olundu (Azərbaycan / Rus / İngilis), bütün mətnlər rus dilinə tərcümə olundu (`lang.js`).
- Yeni logo — "B-ox": sol menyu, giriş səhifəsi, brauzer tabı (`favicon.svg`), məktublar üçün `logo-email.png`.
- Admin xərcin məbləğini cədvəldə birbaşa dəyişə bilir.
- Qeydiyyat: "Təsdiq məktubunu yenidən göndər" düyməsi, e-poçtun təkrar yazılması, domen səhvlərinin yoxlanması (gmial.com → gmail.com), Spam qovluğu xatırlatması.
- Telefon görünüşü: açılan sol menyu, iki sətirli yuxarı panel, 2 sütunlu kartlar, aşağıdan açılan pəncərələr; ana ekrana əlavə etmək üçün ikonlar (`manifest.json`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`).
- Yuxarı paneldə səhifə adının yerinə dörd bölmə simvolu (açıq olan dolu mavi).

**Xidmətlərdəki ayarlar (kodda deyil):**
- Brevo: Security → Authorized IPs → SMTP keys üçün IP bloklama söndürüldü (təsdiq məktubu xətasının həlli); 2FA açıldı.
- Supabase: Authentication → Emails → "Confirm sign up" şablonu üçdilli BizFlow mətni ilə əvəz olundu (surəti: `database/email-confirm-signup.html`). Səhv yazılmış `ayniraagazada@gmail.com` hesabı silindi.
- Vercel və GitHub: 2FA açıldı.
