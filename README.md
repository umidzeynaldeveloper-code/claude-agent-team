# Agent komandası: quraşdırma

8 agent: Kamran (data analitik), Elvin (Oracle / PL/SQL developer), Orxan (tətbiq developeri), Nərmin (QA), Leyla (biznes analitik), Rauf (product owner), Günay (solution arxitekt), Tural (enterprise arxitekt).

Lazımdır: Claude Code (Claude proqramının Code bölməsi və ya terminal). Administrator hüququ lazım deyil.

## Yol 1: Claude qursun (ən asan)
1. Bu səhifədə yaşıl **Code** düyməsi → **Download ZIP**, sonra zip-i açın (və ya `git clone`).
2. Claude-da Code bölməsində yeni sessiya açın, qovluq kimi açdığınız qovluğu seçin.
3. Bunu yazın:

> README.md faylını oxu və Yol 2-yə uyğun qur. Məndə eyni adlı fayl varsa, üstündən yazma, əvvəl mənə göstər.

## Yol 2: Əl ilə
`.claude` qovluğunuzda artıq `agents` və ya `skills` varsa, əvvəlcə onların ehtiyat nüsxəsini götürün.

`1-claude` qovluğunun içindəkiləri istifadəçi qovluğunuzdakı `.claude` qovluğuna köçürün (`C:\Users\ADINIZ\.claude`):

| Paketdə | Hara |
|---|---|
| `1-claude\agents\*.md` (8 fayl: `app-developer`, `ba`, `data-analyst`, `developer`, `enterprise-architect`, `po`, `qa`, `solution-architect`) | `.claude\agents\` |
| `1-claude\skills\ba`, `plsql`, `po`, `qa` | `.claude\skills\` |
| `1-claude\CLAUDE.md` | `.claude\CLAUDE.md` |

- `.claude\CLAUDE.md` sizdə artıq varsa, üstündən yazmayın: paketdəki mətni sonuna əlavə edin.
- `ba`, `plsql`, `po`, `qa` skill-lərini mütləq köçürün: Leyla, Elvin, Rauf və Nərmin onlara əsaslanır.
- Köhnə versiyadan keçirsinizsə, `developer.md`, `qa.md`, `skills\qa` və `CLAUDE.md` də yenilənməlidir. Öz baza adlarınızı `tools:` sətrində saxlayın.

Sonra Claude-da **yeni sessiya** açın. Yoxlamaq üçün yazın: `Kamran və Nərmin kimdir?`

## İstifadə
Sadəcə tapşırığı yazın, Claude işin ölçüsünə görə özü bölür:

| Tapşırıq | Kim işləyir |
|---|---|
| Sual, 1-2 sətirlik mətn və ya ayar | heç bir agent, Claude özü |
| Bug, mövcud funksiyaya əlavə: baza (PL/SQL, SQL, miqrasiya) | Elvin → Nərmin (sürətli yoxlama) |
| Bug, mövcud funksiyaya əlavə: qalan bütün kod | Orxan → Nərmin (sürətli yoxlama) |
| Həm baza, həm tətbiq (prosedur və onu çağıran API) | aralarındakı müqavilə → Elvin → Orxan → Nərmin |
| Pul, AML və ya icazə məntiqində bug | Elvin və ya Orxan → Nərmin (tam grill) |
| Yeni modul, inteqrasiya, pul və ya AML məntiqi | Rauf → Leyla → Günay → plan → **sizin təsdiqiniz** → Elvin və / və ya Orxan → Nərmin (tam grill) |
| Məlumat sualı (rəqəm, say, hesabat) | Kamran |
| Server, HA/DR, təhlükəsizlik | Tural |
| "Kamran, bazada say", "Nərmin, bunu yoxla" | birbaşa adını çəkdiyiniz agent |

- Ümumi qaydalar yalnız `CLAUDE.md`-dədir, agent fayllarında rolun öz standartı qalır. Ona görə `CLAUDE.md`-ni köçürmədən agentlər natamam işləyir.
- Yeni agent və skill yalnız yeni sessiyada görünür.

### Təşkilatın öz PL/SQL qaydaları
`plsql` skill-i ümumi Oracle qaydalarıdır. Öz ad standartınızı, xəta kodlarınızı və sxem qaydalarınızı `.claude\skills\plsql\yerli.md` faylına yazın: Elvin onu işdən əvvəl oxuyur. Bu fayl yalnız sizin kompüterinizdə qalır, `.gitignore`-dadır, repoya qoymayın.

### Komandanın öyrənməsi
Hər tapşırığın sonunda əsas sessiya yeni, yoxlanmış dərsləri özü yazır: baza qaydalarını `yerli.md`-yə, agentlərin dərslərini `.claude\dersler.md`-yə. Agentlər işdən əvvəl bu faylları oxuyur. İkisi də yalnız sizin kompüterinizdə qalır. Hamıya faydalı ümumi qaydanı Claude agentin MD faylına təklif edir və yalnız siz təsdiqləyəndən sonra yazır. `dersler.md` yoxdursa, ilk dərslə birlikdə yaranır.

### Baza bloku
Elvin və Orxanda baza aləti yoxdur, `sqlplus`, `sql`, `psql` kimi klientləri də əmrdən başlada bilmirlər.

**Bu blok tam qoruma deyil.** Python, Java, tətbiqin özü və ya başqa skript vasitəsilə qoşulmanı tutmur. **Əsas qoruma bazada yalnız SELECT hüququ olan istifadəçidir**: agentlərin çata biləcəyi yerdə başqa hüquqlu istifadəçinin parolunu saxlamayın. Blok Windows-da Git Bash tələb edir. Mətndə `|` və ya `;` işarəsindən dərhal sonra klient adı gəlsə (`grep -E "a|sqlplus"`), zərərsiz əmr də bloklana bilər.

Yoxlamaq: `node --test tests/db-block.test.js`. Bölgünün sınaq nəticələri: `tests/routing.md`.
- Agentlər Claude limitinizi daha tez xərcləyir. Avtomatik verilməsini istəmirsinizsə, `CLAUDE.md`-də "İstifadəçinin daimi icazəsi var: agentləri soruşmadan işə sal." cümləsini silin.

## Baza, Jira və GitLab
Paketdə heç bir parol və bağlantı yoxdur. Agentlər yalnız sizin öz Claude-unuzda qurulmuş bağlantılardan istifadə edir. Agentlər bağlantını bu adlarla axtarır: `db`, `mydb_test`, `mydb_qa`, `jira`, `gitlab`. `db`, `mydb_test` və `mydb_qa` şərti adlardır: öz baza bağlantınızın adını agent faylının `tools:` sətrində yazın (`data-analyst.md`, `solution-architect.md`, `qa.md`). Bazanız Oracle deyilsə, mətndəki sintaksis qaydalarını da dəyişin. Bağlantı yoxdursa, agent yenə işləyir, amma həmin sistemə baxa bilmir.

Baza üçün yalnız oxuma (SELECT) hüququ olan istifadəçi qurun və parolunuzu heç kimlə paylaşmayın.

## Canlı ofis paneli (istəyə görə)
Node.js lazımdır. `2-panel` qovluğunu `C:\Users\ADINIZ\agent-office` adı ilə köçürün və PowerShell-də yazın:

```powershell
node "$HOME\agent-office\ofis.js" --open
```

Brauzerdə http://localhost:4777 açılır. Yalnız sizin kompüterinizdə görünür, kənara məlumat göndərmir. Dayandırmaq: Ctrl+C. Rəhbərin adını `config.json`-da `bossName` sətrində dəyişin.
Mikrofon düyməsini işlətməyin: səsi brauzer öz serverinə göndərə bilər. Əmri yazmaq eyni işi görür.

Komanda boş vaxt masasında oturur, arada həmkarının yanına gedir. Claude-a istənilən tapşırığı yazan kimi hərəkətə keçir. Agentin həqiqətən işləyib-işləmədiyi səhnədə görünür:
- **agent işləyir**: Claude-un həqiqətən işə saldığı agent. Altında yaşıl işıq yanır, böyük yaşıl lövhəsində «İŞLƏYİR» və işə başlayandan keçən vaxt yazılır;
- **Claude edir** (tünd, kəsik konturlu lövhə): işi agent yox, əsas Claude özü görür, fiqur yalnız rolu göstərir. Rauf (PO) tapşırığı rəhbərdən alır, ona əmrdə adını çəkdiyiniz agentlər və Claude-un indiki addımına uyğun rol qoşulur (axtarış: Kamran, SQL faylı: Elvin, başqa kod: Orxan, yoxlama: Nərmin);
- **hazırdır** (tünd, kontursuz lövhə): masasında oturub tapşırıq gözləyən.

Səhnənin üstündəki iri sətir də bunu yazır: «İşləyir: Elvin, Kamran», «İndi agent işləmir, Claude özü işləyir» və ya «Hamı tapşırıq gözləyir». Fiquru olmayan agent (məsələn, axtarış üçün) işləyəndə «Köməkçi agent işləyir» görünür. Kartdakı «İşdə» vaxtına yalnız agentlərin işi düşür.

İş bitəndə Rauf rəhbərə hesabata gedir, qalanlar masasında növbəti tapşırığı gözləyir.

Böyük iş başlayanda (Rauf işə düşəndə və ya ən azı 3 agent qoşulanda, iki developer bir sayılır) hamı bir dəfə iclas otağına yığışır, rəhbər iki cümlə deyir və hər kəs masasına qayıdır. Bu yalnız görüntüdür: agent işə salmır, token xərcləmir.

Fiqurlar öz aralarında yalnız real addımlardan danışır ("server.js faylını dəyişdim"). Addımı Claude özü edibsə, söz «Claude: » ilə başlayır. Real addım yoxdursa, susurlar. Zarafatlar yalnız stolüstü futbolda, tək dayananda və rəhbər çağıranda qalır (`dialogs.json`).

Panel Claude-un bu kompüterdəki sessiya qeydlərini oxuyur (agentin rolu, tapşırığın qısa adı, layihənin adı, əmrin vaxtı, əmrdə çəkilən agent adları, faylın adı, işlədilən əmrin qısa izahı və plan addımı). Yazdığınız mesajların və cavabların mətnini göstərmir. Ekranı başqasına göstərəndə nəzərə alın ki, fayl və tapşırıq adları görünür.

## Silmək
`.claude\agents`-dən yuxarıdakı 8 faylı, `.claude\skills`-dən `ba`, `plsql`, `po`, `qa` qovluqlarını (`plsql\yerli.md`-də öz qaydalarınız varsa, əvvəl saxlayın), `.claude\CLAUDE.md`-dən komanda mətnini, `agent-office` qovluğunu silin.
