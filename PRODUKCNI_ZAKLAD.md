# Produkční základ: veřejná část

Tato větev odděluje web pro návštěvníky od původní interaktivní ukázky. `tools/build_production.py` vytvoří do `dist/` normální veřejné stránky na `/` a `/en/` se samostatnými soubory obrázků, písem a skriptů. Neobsahuje ukázkovou lištu, editor ani formulář, který jen simuluje odeslání. Původní zdroj vzhledu a oba exporty prototypu zůstávají kompatibilní.

## Kontrola na vlastním počítači

1. Spusť `python3 tools/build_production.py`.
2. Spusť `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist`.
3. Otevři `http://127.0.0.1:8000/` a `http://127.0.0.1:8000/en/`. Bez konfigurace Tally se v kontaktu zobrazí telefon a e-mail, nikoli náhradní formulář.
4. Existující i nové testy: `python3 -m unittest discover -s tests`, `node --test tests/test_demo_model.mjs`, `python3 tools/build_demo.py --check`.

## Co ještě chybí k uvedení do provozu

- Vytvořit a zkontrolovat slovinský a anglický formulář pod Romanovým účtem. V Netlify později nastavit jejich identifikátory `TALLY_FORM_SL` a `TALLY_FORM_EN` a finální HTTPS adresu jako `SITE_ORIGIN`. Režim `python3 tools/build_production.py --require-live-config` selže, pokud některý z těchto údajů chybí. Kontroluje přítomnost a formát údajů, ne doručení. Po nastavení vyzkoušet doručení a otevření fotek.
- Připravit schválenou galerii, finální kontaktní údaje a informace o ochraně soukromí.
- Doplnit a ověřit chráněnou produkční cestu `/admin` a centrální publikování podle [návrhu administrace](NAVRH_PRODUKCNI_ADMINISTRACE.md). Tento veřejný základ administraci neobsahuje; lokální administrace se do produkce nekopíruje.
- Vydat až po průchodu kontrolami z [návodu k nasazení](PRODUKCNI_NASAZENI.md). Výstupní složka hostingu bude `dist/`, ne celý repozitář.
