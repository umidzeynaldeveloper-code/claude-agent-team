---
name: plsql
description: Oracle PL/SQL və SQL yazmaq, yoxlamaq və optimallaşdırmaq qaydaları (bulk əməliyyat, exception və tranzaksiya, bind dəyişən, icra planı, kilidlənmə). Paket, prosedur, trigger, miqrasiya və ya yavaş sorğu üzərində işləyəndə istifadə et.
---

# Oracle PL/SQL qaydaları

Ümumi qaydalardır. Təşkilatın öz qaydaları (ad standartı, xəta kodları, sxemlər) yalnız lokal faylda saxlanır: `~/.claude/skills/plsql/yerli.md`. İşə başlamazdan əvvəl onu oxu. Fayl varsa, ziddiyyətdə o üstündür, yoxdursa, davam et. Onun məzmununu repoya, commit-ə və kənar sistemə köçürmə.

Layihənin mövcud üslubu bu faylın üslub tövsiyələrindən üstündür. Düzgünlük və təhlükəsizlik qaydaları həmişə qalır.

## Bulk əməliyyat
- Bir SQL ilə həll olunursa, dövr qurma: `INSERT ... SELECT`, `UPDATE`, `MERGE`.
- Dövr lazımdırsa: `BULK COLLECT ... LIMIT` (adətən 100-1000) və `FORALL`. `LIMIT`-siz `BULK COLLECT` böyük cədvəldə yaddaşı doldurur.
- `LIMIT` ilə çıxış şərti kolleksiyanın boş olmasıdır (`EXIT WHEN l_rows.COUNT = 0`). `%NOTFOUND` emaldan əvvəl yoxlansa, son natamam hissə itir.
- `FORALL ... SAVE EXCEPTIONS` işlədirsənsə, `SQL%BULK_EXCEPTIONS`-u oxu və yaz, səssiz buraxma.
- Seyrək kolleksiyada `1 .. COUNT` yox, `INDICES OF` və ya `VALUES OF`.

## Exception
- `WHEN OTHERS THEN NULL` yoxdur. `WHEN OTHERS` yalnız loglayıb `RAISE` edirsə məqbuldur.
- Gözlənilən halı adı ilə tut: `NO_DATA_FOUND`, `TOO_MANY_ROWS`, `DUP_VAL_ON_INDEX`. `SELECT INTO`-nun hər ikisini düşün.
- Biznes xətası: `RAISE_APPLICATION_ERROR(-20000 .. -20999, ...)`, kodlar bir yerdə sənədləşir. Çağıran kod mətnə yox, koda baxır.
- Logda `SQLERRM` ilə birgə `DBMS_UTILITY.FORMAT_ERROR_BACKTRACE` saxla.
- Funksiya bütün yollarda dəyər qaytarır, `OUT` parametri xətada təyin olunmamış qala bilər.

## Tranzaksiya
- `COMMIT` və `ROLLBACK`-i çağıran tərəf edir. Prosedurun içində commit yalnız layihədə qəbul olunmuş qaydadırsa.
- `PRAGMA AUTONOMOUS_TRANSACTION` yalnız log və audit üçündür. Əsas tranzaksiyanın commit olunmamış dəyişikliyini görmür və sətir kilidi ilə deadlock yarada bilər.
- Dövrdə hər sətirdən sonra commit etmə: yarımçıq nəticə və `ORA-01555` riski. Hissə-hissə commit lazımdırsa, yenidən başlama nöqtəsi olsun.
- DDL gizli commit edir.
- Triggerdə tranzaksiya idarəsi və ağır məntiq olmasın, mutating table (`ORA-04091`) halını yoxla.

## Bind və dinamik SQL
- Dəyəri sətrə birləşdirmə: statik SQL və ya `EXECUTE IMMEDIATE ... USING`.
- Cədvəl və ya sütun adı dinamikdirsə, ağ siyahı və `DBMS_ASSERT`.
- Dəyişən adı sütun adı ilə eyni olmasın: `WHERE id = id` həmişə doğrudur. Prefiks (`p_`, `l_`) və ya paket adı işlət.
- Tip uyğunluğu: sütunun tipi ilə eyni tip (`%TYPE`), gizli çevrilmə indeksi söndürür.

## NULL, tarix, məbləğ
- `NULL` ilə müqayisə nə doğru, nə yanlışdır. Alt sorğuda NULL ola bilərsə, `NOT IN` yox, `NOT EXISTS`. Oracle-da boş sətir NULL-dur.
- `DATE` vaxtı da saxlayır. Gün üçün: `>= :gun AND < :gun + 1`, sütuna `TRUNC` tətbiq etmə (funksional indeks yoxdursa).
- Tarixi sətirdən açıq formatla çevir, NLS ayarına güvənmə.
- Məbləğ `NUMBER`, `BINARY_DOUBLE` yox. Yuvarlaqlaşdırma sonda, bir dəfə. Faiz və dərəcə bölənini (100, 365 / 360) mütləq yoxla.

## İcra planı
- Optimallaşdırmadan əvvəl və sonra ölç. `EXPLAIN PLAN` təxmindir, faktiki plan `DBMS_XPLAN.DISPLAY_CURSOR(format => 'ALLSTATS LAST')`. Bazaya çıxışın yoxdursa, istifadəçinin işlədəcəyi sorğunu hazırla və planı ondan istə.
- Təxmini və faktiki sətir sayı kəskin fərqlidirsə, əvvəl statistikaya, histoqrama və bind peeking-ə bax. Hint son çarədir, səbəbi şərhdə yazılır.
- İndeks təklif edəndə yazma əməliyyatına təsirini və mövcud indekslərlə təkrarı yoxla. Böyük cədvəldə `ONLINE`.
- SQL-dən çağırılan PL/SQL funksiyası hər sətirdə kontekst dəyişir: SQL-ə köçür və ya `RESULT_CACHE` / `PRAGMA UDF` düşün.

## Kilidlənmə
- Oxu-sonra-yaz: `SELECT ... FOR UPDATE` (`NOWAIT` və ya `WAIT n`) və ya versiya sütunu ilə optimist kilid. Əks halda itmiş yeniləmə olur.
- Bir neçə sətir və cədvəl həmişə eyni ardıcıllıqla kilidlənir, `ORA-00060` belə qarşılanır.
- Xarici açar sütununda indeks olmayanda valideyn cədvəldə silmə və açar dəyişikliyi uşaq cədvəli kilidləyir.
- Növbə emalı üçün `FOR UPDATE SKIP LOCKED`.
- İşlək cədvəldə DDL: `DDL_LOCK_TIMEOUT`, mümkündürsə `DBMS_REDEFINITION` və ya `ONLINE`.

## Miqrasiya
- Təkrar işlədiləndə pozulmur, geri qaytarma skripti var, dəyişən obyektlərin asılıları yenidən kompilyasiya olunur.
- Böyük data dəyişikliyi hissə-hissə və qaldığı yerdən davam edə bilən olmalıdır. İşlətmə müddəti və kilid riski yazılır.

## Təhvil verməzdən əvvəl
- [ ] Spec və body uyğundur, çağıran yerlər yoxlanıb
- [ ] NULL, sıfır, boş nəticə, təkrar çağırış, iki paralel sessiya düşünülüb
- [ ] `WHEN OTHERS` xətanı udmur, commit çağıran tərəfdədir
- [ ] Bazada kompilyasiya olunmayıbsa, bu açıq yazılıb
