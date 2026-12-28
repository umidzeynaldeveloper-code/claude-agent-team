# Agent komandası: quraşdırma

7 agent: Kamran (data analitik), Elvin (developer), Nərmin (QA), Leyla (biznes analitik), Rauf (product owner), Günay (solution arxitekt), Tural (enterprise arxitekt).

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
| `1-claude\agents\*.md` (7 fayl) | `.claude\agents\` |
| `1-claude\skills\ba`, `po`, `qa` | `.claude\skills\` |
| `1-claude\CLAUDE.md` | `.claude\CLAUDE.md` |

- `.claude\CLAUDE.md` sizdə artıq varsa, üstündən yazmayın: paketdəki mətni sonuna əlavə edin.
- `ba`, `po`, `qa` skill-lərini mütləq köçürün, həmin üç agent onlara əsaslanır.

Sonra Claude-da **yeni sessiya** açın. Yoxlamaq üçün yazın: `Kamran və Nərmin kimdir?`

## İstifadə
Sadəcə tapşırığı yazın, Claude işin ölçüsünə görə özü bölür:

| Tapşırıq | Kim işləyir |
|---|---|
| Sual, 1-2 sətirlik mətn və ya ayar | heç bir agent, Claude özü |
| Bug, mövcud funksiyaya əlavə | Elvin → Nərmin (sürətli yoxlama) |
| Yeni modul, inteqrasiya, pul və ya AML məntiqi | Rauf → Leyla → Günay → plan → **sizin təsdiqiniz** → Elvin → Nərmin (tam grill) |
| Məlumat sualı | Kamran |
| Server, HA/DR, təhlükəsizlik | Tural |
| "Kamran, bazada say", "Nərmin, bunu yoxla" | birbaşa adını çəkdiyiniz agent |

- Ümumi qaydalar yalnız `CLAUDE.md`-dədir, agent fayllarında rolun öz standartı qalır. Ona görə `CLAUDE.md`-ni köçürmədən agentlər natamam işləyir.
- Elvin baza alətlərinə malik deyil, `sqlplus`, `psql` kimi baza klientləri də onun üçün bloklanıb. Bu, tam zəmanət deyil: əsas qoruma bazada yalnız oxuma hüququdur. Blok Windows-da Git Bash tələb edir.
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

Komanda boş vaxt masasında oturur, arada həmkarının yanına gedir. Claude-a istənilən tapşırığı yazan kimi hərəkətə keçir:
- **icrada**: Rauf (PO) tapşırığı rəhbərdən alır, ona əmrdə adını çəkdiyiniz agentlər və Claude-un indiki addımına uyğun rol qoşulur (axtarış: Kamran, kod: Elvin, yoxlama: Nərmin). Bu işi əsas Claude görür, panel onu rol kimi göstərir;
- **işləyir**: Claude-un həqiqətən işə saldığı agent;
- **hazırdır**: masasında oturub tapşırıq gözləyən.

İş bitəndə Rauf rəhbərə hesabata gedir, qalanlar masasında növbəti tapşırığı gözləyir.

Böyük iş başlayanda (Rauf işə düşəndə və ya ən azı 3 agent qoşulanda) hamı bir dəfə iclas otağına yığışır, rəhbər iki cümlə deyir və hər kəs masasına qayıdır. Bu yalnız görüntüdür: agent işə salmır, token xərcləmir.

Fiqurlar öz aralarında yalnız real addımlardan danışır ("server.js faylını dəyişdim"). Real addım yoxdursa, susurlar. Zarafatlar yalnız stolüstü futbolda, tək dayananda və rəhbər çağıranda qalır (`dialogs.json`).

Panel Claude-un bu kompüterdəki sessiya qeydlərini oxuyur (agentin rolu, tapşırığın qısa adı, layihənin adı, əmrin vaxtı, əmrdə çəkilən agent adları, faylın adı, işlədilən əmrin qısa izahı və plan addımı). Yazdığınız mesajların və cavabların mətnini göstərmir. Ekranı başqasına göstərəndə nəzərə alın ki, fayl və tapşırıq adları görünür.

## Silmək
`.claude\agents`-dən 7 faylı, `.claude\skills`-dən `ba`, `po`, `qa` qovluqlarını, `.claude\CLAUDE.md`-dən komanda mətnini, `agent-office` qovluğunu silin.
