# Mr. Keramika: z prototypu do produkce

**Aktuální rozhodnutí:** Vývoj i první nasazení poběží z repozitáře `Roman-web` pod **Romanovým účtem GitHub**. Netlify Free zůstává pro veřejný web, Tally Free pro poptávky a Romanův Supabase pro přihlášení do `/admin`, obsah a fotky galerie. Doména zůstává u svého registrátora.

**Co už je hotové:** Roman má založený účet na GitHubu i Supabase. Založený účet Supabase ještě neznamená, že je připravený projekt, připojená databáze nebo funkční `/admin`. Tento návod není potvrzení, že byl repozitář převedený nebo web nasazený.

## Nejdřív: kdo co udělá

**Ty, pokud web nasazuješ:** Jan ti předá přesný odkaz na připravenou verzi v Romanově repozitáři. Roman zajistí přístup k vlastnímu projektu Netlify a k nastavení domény nebo potřebné kroky potvrdí sám. Tvým úkolem je web nahrát, otevřít zkušební adresu, vyzkoušet poptávku a po ověření připojit doménu. Nemusíš měnit kód, nastavovat oprávnění v databázi ani znát Romanovo heslo. Pokud místo hotového webu vidíš jen ukázku nebo formulář nikam nedoručuje, zastav se před změnou domény a ozvi se Janovi.

**Jan nebo osoba, která upravuje kód:** Pracuje ve větvi Romanova repozitáře ze svého vlastního účtu GitHub, jako spolupracovník pozvaný Romanem, bez sdílení hesel. Připraví ostrý web a oddělené přihlášení. Zajistí, že se editor otevře jen správci a že se změny po zveřejnění projeví i návštěvníkům. Připraví účet správce a předá mu postup přihlášení bezpečně, ne heslem ve sdíleném dokumentu či chatu.

**Roman nebo jiný určený správce:** Až bude správa připravená, otevře svoji doménu a na konec adresy připíše `/admin`, například `https://moje-domena.si/admin`. Nejdřív uvidí přihlášení. Po přihlášení svým účtem správce může měnit texty, služby a fotky v editoru. Poptávky zákazníků dál chodí do e-mailu a do Tally; administrace webu je nesbírá.

**Co můžeš po nasazení zkontrolovat sama:** Na běžné adrese není v menu ani v zápatí odkaz na správu. Na adrese s `/admin` v anonymním okně vidíš jen přihlášení, nikdy editor. Roman pak ve svém účtu ověří, že může uložit a zveřejnit zkušební změnu. Zkontrolujte ji i v jiném prohlížeči a zkušební změnu vraťte. Pokud se editor otevře bez přihlášení, administraci nezveřejňujte. Pokud má veřejný web výslovně odstartovat dřív než správa, `/admin` dočasně vůbec nenasazujte.

## 1. Co se spustí

Veřejný web zachová vzhled, mobilní rozložení, slovinštinu a angličtinu, služby, galerii a kontakty. Návštěvník vyplní poptávku přímo na webu a může přiložit více fotek. Roman dostane e-mail a poptávku najde také v přehledu Tally. Bez měsíčního paušálu za hosting nebo formulář, pokud použití zůstane v podmínkách bezplatných tarifů. Stávající náklady na doménu tím nezanikají.

| Součást | Řešení | Co hlídat |
| --- | --- | --- |
| Web | Romanův GitHub → Romanův projekt Netlify Free → vlastní doména s HTTPS | Bezplatný tarif je použitelný komerčně, ale při vyčerpání kreditů může Netlify web pozastavit. Zapnout upozornění na využití a po spuštění ověřit čerpání. |
| Formulář | Tally Free, vložený přímo do příslušné jazykové stránky | Více souborů bez registrace návštěvníka, do 10 MB **na soubor**, ne na celou poptávku. Platí pravidla přiměřeného využití. Na Free zůstává značka Tally. |
| Doručení | E-mailová upozornění na Romanův účet + přehled Submissions | Přílohy přicházejí jako odkazy, nikoli soubory v e-mailu. Před spuštěním vyzkoušet přístup k odkazům z Romanova účtu. |
| Administrace | `/admin`; samostatný projekt pod Romanovým účtem Supabase | Do veřejného menu nepatří. Ostrou správu obsahu je třeba nejdřív připravit a ověřit podle [samostatného návrhu](NAVRH_PRODUKCNI_ADMINISTRACE.md). |

### Proč ne ostatní varianty

- **Vercel:** JendaWeb používá Vercel pro web a Formspree pro textový kontakt. Stejná architektura dává smysl, ale Romanův veřejný web nabízí placené služby. Vercel Hobby je určen pro osobní nekomerční použití. Pro stojí 20 USD měsíčně bez daně podle ceníku a nepřekoná limit 4,5 MB běžné funkce. Větší soubory by potřebovaly přímé nahrávání do úložiště.
- **Netlify Forms:** nejjednodušší řešení v jedné službě, ale limit 8 MB platí pro celou poptávku. Na více fotek v původní kvalitě je to málo.
- **Cloudflare Pages:** dobrá záloha, pokud začnou vadit kredity Netlify. Statické soubory mají zdarma neomezené požadavky; formulář Tally by mohl zůstat. U kořenové domény ověřit požadavky na DNS, zejména změnu nameserverů, než se k migraci přistoupí.

## 2. Příprava formuláře v Tally

1. **Vlastníkem bude Roman.** Použít jeho firemní účet a ověřit, že do něj má přístup. Bezplatná upozornění míří výchozím nastavením na e-mail vlastníka, proto nezakládat ostrý formulář pod cizím účtem.
2. **Připravit dva formuláře**, slovinský a anglický, pod stejným účtem. Pole: jméno, e-mail, volitelný telefon, popis zakázky a volitelné fotky/PDF. Povinné údaje označit a po odeslání zobrazit potvrzení v příslušném jazyce. Poptávky z obou variant mají chodit stejnému příjemci.
3. **Zapnout vícenásobné nahrávání.** Povolit JPG, JPEG, PNG a PDF, maximálně 10 MB na soubor. Pokud editor dovolí, nastavit nejvýš osm souborů jako v ukázce. Původních 15 MB dohromady bylo omezení prototypu. U nového formuláře ho nepřepisovat jako skutečný limit, pokud není vynucený. Ověřit chování nad nastaveným počtem a velikostí.
4. **Zapnout Self email notifications** v obou formulářích. Ověřit, že zpráva skutečně přijde Romanovi a že se poptávka uloží do `Submissions`. Roman nemá přeposílat odkazy na klientské fotky mimo oprávněný okruh.
5. **Přidat odkaz na informace o soukromí**, vysvětlit účel příloh a požádat návštěvníka, ať neposílá zbytečné osobní údaje. S Romanem určit, jak dlouho poptávky a fotky potřebuje a kdo je bude mazat. Na Free se s automatickým mazáním nepočítá. Ověřit smluvní podmínky zpracování u služeb před spuštěním. Při spamu zvážit ochranu, kterou Tally nabízí, a ověřit její chování na mobilu.

## 3. Připravit Romanův repozitář a Supabase

1. Pokud repozitář ještě není pod Romanem, převeďte stávající repozitář včetně historie a rozpracovaných větví. Roman přijme převod. Pokud už Roman repozitář má, ověřte, že obsahuje aktuální produkční práci, ne starší kopii. Jan si ověří přístup jako spolupracovník a bude dál upravovat tento repozitář. Nepřipojujte do Netlify starý zdroj pod Jendou. [Převod repozitáře na GitHubu](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository)
2. V Romanově Supabase ověřte, že existuje samostatný projekt pro Roman Web; případně ho Roman založí. Pokud Jan potřebuje přístup, Roman ho pozve na jeho účet a zvolí jen potřebná oprávnění. Nepoužívejte databázi JendaWebu ani Romanovy přihlašovací údaje. [Oprávnění Supabase](https://supabase.com/docs/guides/platform/access-control)
3. Jan připojí přihlášení, úložiště fotek a obsah podle [návrhu administrace](NAVRH_PRODUKCNI_ADMINISTRACE.md). Účet do služby Supabase není totéž co účet správce webu na `/admin`. Nejdřív na testovací adrese ověří, že návštěvník nevidí koncepty a nemůže nic uložit, zatímco správce může zveřejnit změnu a ta se projeví na jiném zařízení. Tajné klíče nepatří do webu ani na GitHub. Tally dál řeší poptávky samostatně.

### Produkční export

Pracovat mimo `main`, dokud není produkční verze ověřená. Prototyp a jeho soubory ponechat. Dnes jsou hlavní podklady v `src/`, náhledy vyrábí `tools/build_demo.py` a lokální `contact_server.py` pouze ověřuje data. Nic nedoručuje a nemá se nasazovat jako produkční server. Také samotný soubor `Mr Keramika - web.html` je ještě demo.

- Založit samostatný produkční výstup, například `dist/`. Jeho `index.html` otevře slovinskou verzi; `/en/` anglickou. Pokud budou jazykové stránky dostupné pod vlastními URL, doplnit odpovídající `lang`, přepínač jazyků, kanonické URL a `hreflang`. Na obou zkontrolovat sekce a funkčnost kontaktů.
- Převzít veřejnou verzi bez Adminu v menu. Plnou správu vydat mimo návštěvnickou část, jen na samostatné adrese `/admin` s ověřeným přihlášením. V produkčním exportu odstranit demo formulář a místo něj vložit příslušný Tally formulář. Zachovat telefon a e-mail jako záložní cestu. Pro případ, že vložený formulář nepůjde zobrazit, přidat viditelný odkaz **Otevřít formulář** v příslušném jazyce.
- Ponechat galerii a schválené fotografie; ověřit, že jde o skutečné podklady a Roman souhlasí s jejich zveřejněním. Doplnit a ověřit obchodní údaje, kontakty a odkaz na soukromí. Nepublikovat zkušební poptávky, neveřejné fotky ani exporty administrace.
- V produkci nahradit popis ukázky skutečným popisem firmy. Odstranit `noindex` v produkčním výstupu, ne v prototypu. Aktuální generátor dává `noindex,nofollow` do obalu a šablona `src/web.html` jej obsahuje také: zkontrolovat oba výskyty i případnou HTTP hlavičku. Náhled před spuštěním neindexovat.
- Formulář vyzkoušet v reálně servírované HTTPS stránce. Pokud web používá vlastní pravidla zabezpečení obsahu, povolit jen potřebné zdroje Tally podle jeho instrukcí. Nepřidávat do GitHubu hesla, přihlašovací údaje ani data zákazníků.

## 4. Netlify, testovací adresa a vlastní doména

1. V Romanově projektu Netlify použít **Import an existing project** a vybrat `Roman-web` **pod Romanovým uživatelským jménem**. Pokud repozitář není vidět, Roman v GitHubu povolí aplikaci Netlify přístup k němu. Jako produkční větev vyberte tu, kterou po kontrole potvrdí Jan (typicky `main` až po schválení), ne automaticky rozpracovanou. Připravený `netlify.toml` sestavuje do `dist`; nezveřejňujte celý repozitář. Před sestavením nastavte `SITE_ORIGIN` (finální adresa včetně `https://`) a `TALLY_FORM_SL` a `TALLY_FORM_EN` (ID obou skutečných formulářů). Pokud už existuje projekt Netlify napojený na Jendův GitHub, v **Manage repository → Link to a different repository** přepojte repozitář v tomtéž projektu, bez změny DNS kvůli přepojení. [Propojení repozitáře v Netlify](https://docs.netlify.com/build/git-workflows/repo-permissions-linking/)
2. Nejprve ověřit náhled sestavení na adrese od Netlify. Zkušební poptávku poslat s výslovně fiktivními daty; zkontrolovat doručení, přehled Tally a otevření souborů. Pak zkušební záznam smazat.
3. Až po úspěšné zkoušce přidat existující doménu v **Domain management → Production domains**. U současného správce DNS upravit pouze webové záznamy pro hlavní doménu a `www` podle hodnot, které zobrazuje konkrétní projekt v Netlify pod **Pending DNS verification**. Nekopírovat DNS z JendaWebu, hodnoty se mohou lišit.
4. Před úpravou uložit původní DNS hodnoty. **Neměnit MX ani související TXT záznamy pro e-mail** (SPF, DKIM, DMARC). Na Netlify zvolit hlavní variantu domény, druhou na ni přesměrovat a počkat na ověření DNS a HTTPS. Doba změny DNS není garantovaná.
5. Zopakovat test přímo na finální doméně. Starý web, pokud nějaký běží, nemaž, dokud nový neprojde ověřením. Pro návrat použít předchozí funkční deploy v Netlify; při problému s přesměrováním domény obnovit dřívější webové DNS záznamy.

## 5. Kontrola před předáním

- [ ] Hlavní doména i `www` vedou na správný web přes HTTPS; původní e-mail funguje.
- [ ] Slovinská i anglická verze fungují na telefonu i počítači, včetně galerie, telefonu a e-mailu.
- [ ] Z obou jazykových verzí přišla testovací poptávka do Romanova e-mailu i do Tally.
- [ ] Z mobilu šlo přidat několik fotek, dohromady víc než 8 MB při dodržení limitu na soubor. Roman je opravdu otevřel. Jedna příliš velká nebo nepovolená příloha vyvolá srozumitelnou chybu.
- [ ] Potvrzení se zobrazí jen po úspěšném odeslání; při výpadku zůstane možnost zavolat nebo napsat.
- [ ] Na veřejném webu není odkaz na správu ani demo formulář. Administrace je na `/admin` a bez přihlášení není vidět editor. Pokud se správa zatím nenasazuje, `/admin` žádný editor nenabízí. Indexace je povolená jen tam, kde má být.
- [ ] Roman má vlastní přístup k repozitáři, projektu Netlify, doméně a projektu Supabase. Netlify nasazuje z Romanova GitHubu a jeho schválené větve.
- [ ] Roman má přístup k formulářům, ví, kde obnovit poptávku bez e-mailu a jak smazat staré či testovací záznamy.
- [ ] Jan a Roman vědí, kdo sleduje kredity Netlify a kdo udržuje doménu, obsah a formulář.

**Dokončeno je až po potvrzení doručení na ostré doméně, ne po úspěšném nahrání souborů.**

## Zdroje

- Netlify: [komerční použití Free](https://www.netlify.com/blog/introducing-netlify-free-plan/) · [tarify](https://www.netlify.com/pricing/) · [připojení existující domény](https://docs.netlify.com/manage/domains/configure-domains/configure-external-dns/) · [chování po vyčerpání kreditů](https://docs.netlify.com/manage/accounts-and-billing/billing/resume-paused-projects/) · [limit Netlify Forms](https://docs.netlify.com/manage/forms/setup/)
- Tally: [přílohy](https://tally.so/help/file-uploads) · [vložení formuláře](https://tally.so/help/embed-your-form) · [upozornění e-mailem](https://tally.so/help/self-email-notifications) · [práce s poptávkami](https://tally.so/help/form-submissions) · [zpracování údajů](https://tally.so/help/data-processing-agreement)
- Vercel: [pravidla Hobby](https://vercel.com/docs/limits/fair-use-guidelines#commercial-usage) · [ceny](https://vercel.com/pricing) · [limity funkcí](https://vercel.com/docs/functions/limitations)
- Cloudflare: [statické požadavky](https://developers.cloudflare.com/pages/functions/pricing/) · [vlastní domény](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- JendaWeb: [Vercel konfigurace](https://github.com/JendaNDT/JendaWeb/blob/main/vercel.json) · [dokumentace kontaktního formuláře](https://github.com/JendaNDT/JendaWeb/blob/main/SUPABASE_BACKEND.md)
