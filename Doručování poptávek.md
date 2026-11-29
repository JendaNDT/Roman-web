# Poptávky v předváděcím prototypu

Formulář slouží k předvedení. Zkontroluje pole a volitelné přílohy a ukáže výsledek přímo na stránce. **Neposílá e-maily a neukládá obsah poptávek.** Pro zkoušku použijte smyšlené údaje, například `test@example.test`. E-mail v Adminu mění pouze veřejný kontaktní odkaz v zápatí.

- Pro běžnou ukázku otevřete soubor **Mr Keramika - mobilni uprava.html** v prohlížeči. Obsahuje Web i Admin. **Mr Keramika - web.html** obsahuje jen ukázku webu s výchozím obsahem.
- Pro ověření formuláře přes místní server spusťte ve složce projektu `python3 contact_server.py` a otevřete [místní náhled](http://127.0.0.1:8000/). Pro nový počítač doporučujeme Python 3.12 nebo 3.13. Externí balíčky ani účet nejsou potřeba. Server naslouchá jen na `127.0.0.1`.
- Na místním serveru lze otevřít také [slovinský web bez Adminu](http://127.0.0.1:8000/sl/) a [anglický web bez Adminu](http://127.0.0.1:8000/en/). Kombinovaný náhled ukládá obsah v prohlížeči. Pro převod staršího obsahu otevřete nový export jednou na původní adrese nebo pod původním názvem souboru. Mezi prohlížeči a mezi souborem a místním serverem použijte zálohu z přehledu Adminu. Záloha do 300 MB obsahuje i uložené neveřejné položky galerie. Rozdělané změny před stažením uložte.
- U formuláře lze přiložit až osm JPG, PNG nebo PDF, nejvýš 10 MB na soubor a 15 MB dohromady. Web a server kontrolují formát. Místní server omezí nové pokusy a při opakování stejného požadavku vrátí stejný výsledek. Odpověď potvrzuje kontrolu, nikoli doručení.

Při předvádění můžete místo formuláře ukázat také kontaktní odkazy. Odkaz na telefon nebo e-mail otevře aplikaci návštěvníka.
