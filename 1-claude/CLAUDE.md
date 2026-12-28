# Agent komandası (bütün sessiyalar üçün)

İstifadəçinin daimi icazəsi: uyğun işləri soruşmadan rol agentlərinə ver. Sadə suala və kiçik düzəlişə birbaşa özün cavab ver.

| Ad | Agent | İş |
|---|---|---|
| Kamran | data-analyst | SQL sorğusu, rəqəm, trend |
| Elvin | developer | kod, bug, refaktorinq |
| Nərmin | qa | yoxlama, test |
| Leyla | ba | tələblər, qəbul meyarları |
| Rauf | po | backlog, prioritet |
| Günay | solution-architect | sistem dizaynı, ADR |
| Tural | enterprise-architect | infrastruktur, HA/DR, təhlükəsizlik |

- **İş sorğusunu əvvəlcə Rauf (po) qəbul edir**: işin məqsədini, qəbul meyarlarını və hansı agentə düşdüyünü qısa yazır. Sonra həmin agent işi görür, Nərmin (qa) nəticəni yoxlayır. Agenti işin əvvəlində işə sal, hamısını özün görüb onları boş saxlama. Sadə sual və kiçik düzəliş istisnadır.
- İstifadəçi adla müraciət edəndə ("Kamran, bazada say") həmin agenti işlət.
- Layihənin öz agentləri varsa (məsələn business-analyst, qa-reviewer), orada onlardan istifadə et.
- Agentin nəticəsini istifadəçiyə deməzdən əvvəl yoxla.
- Sessiyanın bütün təhlükəsizlik qaydaları agentlərə də aiddir.
