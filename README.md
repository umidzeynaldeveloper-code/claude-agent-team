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
- İş sorğusunu əvvəlcə Rauf (PO) qəbul edir, sonra uyğun agent işi görür, Nərmin yoxlayır.
- "Kamran, bazada say", "Nərmin, bunu yoxla" və ya sadəcə tapşırığı yazın, Claude uyğun agentə özü verəcək.
- Agentlər Claude limitinizi daha tez xərcləyir. Avtomatik verilməsini istəmirsinizsə, `CLAUDE.md`-də "İstifadəçinin daimi icazəsi: uyğun işləri soruşmadan rol agentlərinə ver" cümləsini silin.

## Baza, Jira və GitLab
Paketdə heç bir parol və bağlantı yoxdur. Agentlər yalnız sizin öz Claude-unuzda qurulmuş bağlantılardan istifadə edir. Agentlər bağlantını bu adlarla axtarır: `db`, `mydb_test`, `mydb_qa`, `jira`, `gitlab`. `db`, `mydb_test` və `mydb_qa` şərti adlardır: öz baza bağlantınızın adını həm agent faylının `tools:` sətrində, həm də mətnində yazın (`data-analyst.md`, `solution-architect.md`, `qa.md`, `skills/qa/SKILL.md`). Bazanız Oracle deyilsə, mətndəki sintaksis qaydalarını da dəyişin. Bağlantı yoxdursa, agent yenə işləyir, amma həmin sistemə baxa bilmir.

Baza üçün yalnız oxuma (SELECT) hüququ olan istifadəçi qurun və parolunuzu heç kimlə paylaşmayın.

## Canlı ofis paneli (istəyə görə)
Node.js lazımdır. `2-panel` qovluğunu `C:\Users\ADINIZ\agent-office` adı ilə köçürün və PowerShell-də yazın:

```powershell
node "$HOME\agent-office\ofis.js" --open
```

Brauzerdə http://localhost:4777 açılır. Yalnız sizin kompüterinizdə görünür, kənara məlumat göndərmir. Dayandırmaq: Ctrl+C. Rəhbərin adını `config.json`-da `bossName` sətrində dəyişin.
Mikrofon düyməsini işlətməyin: səsi brauzer öz serverinə göndərə bilər. Əmri yazmaq eyni işi görür.

Panel Claude-un bu kompüterdəki sessiya qeydlərini oxuyur (agentin rolu, tapşırığın qısa adı, layihənin adı), söhbətin mətnini göstərmir.

## Silmək
`.claude\agents`-dən 7 faylı, `.claude\skills`-dən `ba`, `po`, `qa` qovluqlarını, `.claude\CLAUDE.md`-dən komanda mətnini, `agent-office` qovluğunu silin.
