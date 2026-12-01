# İçerik

- `modules.json`: 4 hak modülü, her modülde sade Türkçe bilgi kartları ve "Haklarımı biliyorum" quiz soruları.
- `hotlines.json`: destek hatları.

**Durum: TASLAK.** Hukuki içerik, öğretmen/uzman onayından geçmeden yayına girmez.
Her modülde `onay` alanı vardır; `null` ise onaylanmamıştır. Onaylayan kişi ve tarih oraya yazılır.

Kartlar hem arayüzde "Hak kartları" olarak gösterilir hem de modele bilgi tabanı olarak verilir
(`api/lib/knowledge.js` bu dosyayı okuyup sistem talimatına ekler). Model kart dışı hukuki bilgi uydurmamalıdır.

ÇHDS madde numaraları BM Çocuk Haklarına Dair Sözleşme'nin resmi Türkçe metnine göre kontrol edilmelidir.
