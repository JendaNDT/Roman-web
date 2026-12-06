# Roman Web: nasazení z Jendova GitHubu a předání Romanovi

**Teď:** kód zůstane na Jendově GitHubu, ale web poběží v Romanově projektu na Netlify. **Později:** Roman převezme repozitář a ve stejném projektu na Netlify se přepne zdroj kódu. Kvůli samotnému přepojení se nemění adresa webu ani záznamy domény (DNS).

## 1. První nasazení

1. **Roman** založí projekt Netlify pod svým účtem. Doménu a účet Tally si nechá pod vlastní správou. Hesla se nesdílejí. Pokud Netlify při propojení požádá o přístup k Jendovu repozitáři, Jenda jej autorizuje ze svého GitHubu podle výzvy; pokud je na propojení potřeba součinnost, udělejte ho společně.
2. **Jenda** potvrdí, ze které větve se smí nasazovat. Pracovní větev `produkcni-zaklad` zatím není hotové ostré vydání. Kód nesmí jít na vlastní doménu jen proto, že už ho Netlify umí sestavit.
3. **Roman nebo ten, kdo web nasazuje,** nastaví finální adresu a oba formuláře podle [návodu k nasazení](PRODUKCNI_NASAZENI.md). Současné sestavení na Netlify vyžaduje `SITE_ORIGIN`, `TALLY_FORM_SL` a `TALLY_FORM_EN`. Nejdřív na zkušební adrese ověřte slovinskou i anglickou verzi a pošlete z mobilu zkušební poptávku s několika fotkami. Roman potvrdí, že přišla a že fotky otevře. Teprve potom připojte doménu.
4. Poznamenejte si název projektu na Netlify, název větve pro ostrý web a poslední ověřenou verzi. Do dokumentu ani GitHubu nedávejte hesla, tajné klíče ani údaje ze skutečných poptávek.

## 2. Předání repozitáře

1. **Roman** si založí vlastní účet GitHub a sdělí Jendovi uživatelské jméno. Nemusí k tomu předem zakládat prázdný repozitář se stejným názvem.
2. **Jenda** otevře `Roman-web → Settings → General → Danger Zone → Transfer ownership`, zadá Romanovo uživatelské jméno a potvrdí převod. **Roman** převod přijme z e-mailu (pozvánka platí jeden den). Převede se celý repozitář včetně historie, ne jen kopie souborů. Jenda může dál pracovat ze svého účtu jako spolupracovník; Roman může jeho přístup kdykoliv odebrat. [Postup GitHubu](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository)
3. **Roman** na Netlify otevře **stávající** projekt: `Project configuration → Developer settings → Continuous deployment → Repository → Manage repository → Link to a different repository`. Vybere `Roman-web` pod svým účtem GitHub a v případě výzvy povolí Netlify přístup k tomuto repozitáři. Nevytváří druhý projekt a nemění doménu. [Postup Netlify](https://docs.netlify.com/build/git-workflows/repo-permissions-linking/#change-linked-git-repository)
4. Pokud Jenda pokračuje ve vývoji, přesměruje svůj místní Git na novou adresu repozitáře. Před prvním nasazením zkontrolujte stejnou produkční větev, nastavení sestavení a hodnoty pro doménu a Tally.

## 3. Kontrola po přepojení

- [ ] V Netlify je vidět úspěšné nové nasazení z Romanova repozitáře a očekávané větve.
- [ ] Původní doména funguje přes HTTPS, slovinská i anglická verze se otevřou.
- [ ] Roman dostane zkušební poptávku s fotkami a otevře přílohy.
- [ ] Pokud už je v ostré verzi správa webu, v anonymním okně `/admin` ukáže jen přihlášení a Roman se vlastním účtem přihlásí. GitHub k běžné editaci obsahu nepotřebuje.
- [ ] Roman má vlastní přístup k doméně, Netlify, GitHubu a Tally. Pokud web používá samostatnou databázi, má přístup i k ní. Převod GitHubu sám o sobě tyto účty ani data nepřevádí.

**Když se něco pokazí:** Neřešte to změnou DNS. Pokud nové sestavení neprojde, opravte propojení, větev nebo nastavení. Pokud se chybná verze už zveřejnila, na Netlify znovu publikujte poslední funkční verzi a až pak zkuste nové nasazení znovu. [Návrat k předchozí verzi na Netlify](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/)
