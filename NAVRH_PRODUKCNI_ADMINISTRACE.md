# Mr. Keramika: plnohodnotná administrace na /admin

**Samostatný návrh, 6. 12. 2026.** Doplňuje [návod k nasazení](PRODUKCNI_NASAZENI.md). V otázce administrace má přednost tento návrh: ostrá verze má správu obsahu zachovat, ale mimo návštěvnickou část. Zatím jde o návrh, ne o zavedenou změnu.

## Jak bude skrytá

- **Bez `/admin`:** na hlavní adrese ani v anglické verzi se nezobrazí tlačítko Admin, záložka ani přihlašovací formulář. Veřejný web nenačítá kód administrace jako součást stránky. Odkaz nebude v menu, zápatí ani v mapě webu pro vyhledávače.
- **S `/admin`:** Roman zadá adresu ručně nebo ji otevře ze záložky. Bez přihlášení uvidí jen přihlašovací obrazovku. Po přihlášení oprávněného správce se otevře plná administrace. Odkazy `/admin` a `/admin/` mají vést na stejnou stránku.
- **Skrytí a ochrana nejsou totéž.** Adresu může kdokoli uhodnout. Přístup k neveřejným datům a změnám proto odmítá backend, i kdyby někdo obešel obrazovku přihlášení. Na administraci přidáme také pokyn, aby se neindexovala. Ten sám o sobě nikoho nezastaví.
- Pokud nemá cizí návštěvník vidět **ani přihlašovací stránku**, je to jiná varianta: vstup na celou cestu by musela chránit přístupová brána ještě před načtením stránky. Pro tento web navrhuji oddělené přihlášení na `/admin` a skutečnou kontrolu oprávnění k datům. Tajná adresa není potřeba.

**Příklad:** Zákazník otevře web a vidí Romanovu práci a poptávku. Roman otevře stejnou doménu s `/admin`, přihlásí se, přidá fotku do konceptu a až tlačítkem **Zveřejnit** ji ukáže zákazníkům.

## Jak to poskládat

| Část | Návrh |
| --- | --- |
| Veřejný web na Netlify | Výstup `dist/index.html` pro hlavní jazyk a `dist/en/index.html` pro angličtinu. Obsahuje pouze návštěvnickou část. |
| Administrace na Netlify | Samostatný vstup `dist/admin/index.html` s vlastním přihlašováním. Ověřit přímé otevření i obnovení stránky. Široké pravidlo přesměrování nesmí pohltit cestu `/admin`. Přidat `noindex` jen sem, ne na veřejný web. |
| Supabase: přihlášení | Samostatný projekt pro Mr. Keramika. Vytvořit správce řízeně, vypnout veřejnou registraci a při obnově hesla povolit jen skutečné návratové adresy. V produkci používat HTTPS; zapnout vícefaktorové přihlášení, pokud je připravené včetně obnovy přístupu. |
| Supabase: obsah a fotky | Databáze uchová texty, pořadí služeb, firemní údaje, viditelnost sekcí, galerii a stav konceptu. Úložiště uchová soubory. Čtení a zápis řídí pravidla na straně Supabase. Nepřebírat společné účty ani databázi z JendaWebu. |
| Tally | Samostatně vyřizuje poptávky. Nezapisuje do správy obsahu; Roman má e-mail a přehled poptávek v Tally. Zákaznické přílohy nepatří do veřejné galerie. |

## Co zachovat a co překopat

1. **Zachovat současné obrazovky.** Vycházet z `src/admin.html` a `src/web.html`: úpravy textů v obou jazycích, kontaktů, vzhledu, sekcí, služeb a galerie. Zachovat koncepty a oddělit **Uložit** od **Zveřejnit**. Převzaté kontroly a zálohy zapojit až do portu, který je bezpečně zvládá.
2. **Oddělit vstupy.** Dnešní `src/preview.html` přepíná web a Admin ve společném ukázkovém obalu. Pro produkci z něj nevznikne veřejný přepínač. `tools/build_demo.py` a lokální ukázka můžou zůstat k předvádění; přidat samostatný produkční export. V produkci se nesmí objevit testovací přihlášení ani zkušební server.
3. **Vyměnit místní ukládání za společné.** Stav konceptu i publikovaného obsahu ukládat centrálně. Veřejný web bere jen publikovanou verzi. V editoru zobrazit, jestli se uložení opravdu podařilo; při chybě nehlásit úspěch a rozepsané změny nesmazat.
4. **Chránit data, ne jen tlačítka.** Databázové zásady Supabase (RLS) a pravidla úložiště mají vynucovat, že nepřihlášený návštěvník smí číst jen publikovaný obsah. Přihlášený účet bez role správce také nesmí měnit data. Správce povolit podle členství ověřovaného backendem, nikoli podle hodnoty, kterou si může uživatel přepsat v prohlížeči. Do webu patří pouze veřejný klíč určený pro web; tajný servisní klíč nikdy nepatří do stránky ani veřejného repozitáře.
5. **Koncepty fotek neukládat na veřejná místa.** Nezveřejněné snímky v soukromém úložišti zobrazovat pouze oprávněnému správci. Veřejná verze dostane jen schválené kopie nebo odkazy. Při stažení fotky z webu ověřit i to, zda dál nepřežívá trvale veřejný odkaz; krátkodobá cache je samostatná věc. U zákaznických nebo soukromých fotek nespoléhat na to, že odkaz nikdo nezná.
6. **Přenést schválený obsah jednou.** Z prohlížeče, kde je připravená aktuální ukázka, vyexportovat zálohu po uložení změn. Před importem udělat výběr obsahu: záloha může obsahovat i neveřejné položky galerie. Import otestovat na kopii, koncepty nepublikovat automaticky. Záloha s údaji nebo soukromými fotkami nepatří na GitHub.

## Pořadí práce

1. Postavit veřejný a administrační vstup na testovací adrese, bez změny domény.
2. Připojit testovací Supabase a ověřit účty, oprávnění a úložiště. Přenést zkušební a následně schválený obsah.
3. Projít níže uvedené zkoušky na dvou různých prohlížečích nebo zařízeních. Současně ověřit obě varianty Tally.
4. Teprve potom připojit ostrou doménu a předat Romanovi přístup, postup při obnově hesla a návod na zálohování. Na bezplatném tarifu ověřit aktuální kvóty, dostupnost projektu při neaktivitě a způsob obnovy; hosting stránky a dostupnost databáze jsou dvě různé věci. Pro výpadek databáze připravit alespoň veřejné kontakty bez závislosti na ní.
5. Pokud se veřejný web spustí dřív než ochrana administrace, dočasně použít poslední schválený export a `/admin` zatím vůbec nenasazovat. Není to finální stav, jen bezpečné pořadí spuštění.

## Předávací kontrola

- [ ] Na veřejném webu, v obou jazycích, není odkaz ani přepínač Admin.
- [ ] Ruční otevření `/admin` bez přihlášení ukáže jen přihlášení. Po odhlášení se nelze vrátit k úpravám tlačítkem Zpět.
- [ ] Správce může změnit text i fotku. Po zveřejnění je vidí návštěvník v soukromém okně nebo na jiném zařízení. Koncept tam vidět není.
- [ ] Nepřihlášený i běžný nepovolený účet mají zápis a přístup ke konceptům odmítnutý přímo službou, ne jen skrytým tlačítkem.
- [ ] Schválené fotky se zobrazí veřejně; neveřejné zůstanou nepřístupné. Záloha a obnova jsou vyzkoušené bez ostrých osobních údajů.
- [ ] Poptávky v obou jazycích dorazí přes Tally nezávisle na tom, zda je Roman přihlášený k administraci.

### Odkazy

- Netlify: [směrování statických stránek](https://docs.netlify.com/manage/routing/overview/) · [vlastní hlavičky](https://docs.netlify.com/manage/routing/headers/)
- Supabase: [přístupová pravidla databáze](https://supabase.com/docs/guides/database/postgres/row-level-security) · [veřejné a tajné klíče](https://supabase.com/docs/guides/getting-started/api-keys) · [přístup k souborům](https://supabase.com/docs/guides/storage/security/access-control) · [aktuální tarify](https://supabase.com/pricing)
- [Stávající ukázková administrace](src/admin.html) · [návod k nasazení](PRODUKCNI_NASAZENI.md)
