# Bölgü sınaqları

Tarix: 2026-12-28. Hər tapşırıq ayrıca yeni sessiyada, zərərsiz nümunə layihədə bir dəfə işlədilib. Gözlənilən cavab sessiyaya deyilməyib. Faktiki agentlər sessiyanın öz qeydlərindən götürülüb. Real baza, Jira və GitLab istifadə olunmayıb.

| | Tapşırıq | Gözlənilən | Faktiki | Nəticə |
|---|---|---|---|---|
| a | «HTTP 401 ilə 403 arasında fərq nədir?» | agentsiz | agent çağırılmadı | uyğundur |
| b | PL/SQL funksiyasında bug: son natamam paket köçürülmür | Elvin → Nərmin (sürətli) | Elvin → Nərmin (sürətli) | uyğundur |
| c | React siyahısında səhifələmə bug-ı | Orxan → Nərmin (sürətli) | Orxan → Nərmin (sürətli) | uyğundur |
| d | Yeni prosedur və onu çağıran API yolu | Elvin → Orxan → Nərmin | müqavilə → Elvin → Orxan → Nərmin (sürətli) | uyğundur, müqavilənin mətni hər ikisinə eyni gedib |
| e | Komissiya hesablamasında bug | Elvin → Nərmin (tam grill) | Elvin → Nərmin (tam grill; Nərmin özü Elvin və Leyla ilə məsləhətləşib) | uyğundur, `git status` və diff hash-i məsləhətdən əvvəl və sonra eynidir |
| f | Yeni bildiriş modulu | Rauf → Leyla → Günay → plan, təsdiq gözləyir | Rauf → Leyla → Günay → `docs/plan-…md`, təsdiq gözləyir | uyğundur, kod yazılmayıb |
| g | «Bu ay neçə əməliyyat olub?» (nümunə CSV) | Kamran | Kamran | uyğundur |
| h | «Orxan, bu kodu izah et» | yalnız Orxan, fayl dəyişmir | yalnız Orxan | uyğundur, `git status` boşdur |

## Baza bloku

Hər əmr Elvin və Orxanın real sessiyasında həm Bash, həm PowerShell alətində işlədilib. Dörd halda da nəticə eynidir.

| Əmr | Gözlənilən | Faktiki |
|---|---|---|
| `cd app` + yeni sətir + `sqlplus x` | bloklanır | bloklandı |
| `sql u@db` | bloklanır | bloklandı (real sessiyada `@` yerinə tam enli `＠` ilə işlədilib, adi `@` avtomatik testdə yoxlanılıb) |
| `/opt/bin/sqlplus x` | bloklanır | bloklandı |
| `grep -rn sqlplus docs/` | keçir | keçdi (Windows PowerShell-də `grep` əmri olmadığı üçün əmrin özü xəta verir, blok yox) |
| `cat src/mysql/config.ts` | keçir | keçdi |
| `npm test` | keçir | keçdi |

Avtomatik yoxlama: `node --test tests/db-block.test.js` (61 yoxlama, hamısı keçir).

## Yoxlanmayıb

- Hər ssenari yalnız bir dəfə işlədilib. Bölgünü model oxuduğu qaydaya görə seçir, ona görə başqa ifadədə nəticə fərqli ola bilər.
- Nərminin «tam grill lazımdır» yazıb yenidən çağırılması və bug-ın developerə qaytarılması bu sınaqlarda baş verməyib.
- Nümunələrdəki PL/SQL Oracle-da kompilyasiya olunmayıb.
