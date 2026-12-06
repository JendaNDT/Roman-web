# Produkční web a administrace

`tools/build_production.py` vytvoří do `dist/`:

- **veřejný web** na `/` (slovinsky) a `/en/` (anglicky), bez ukázkové lišty a bez odkazu na správu,
- **administraci** na `/admin/` s přihlášením přes Supabase.

## Jak to funguje

| Část | Co dělá |
| --- | --- |
| `/admin/` (`src/production/admin.js`) | Přihlášení e-mailem a heslem, obnova hesla. Ověří, že účet je v tabulce `site_admins`. Potom otevře původní editor a ukládá jeho změny do konceptu v Supabase. Tlačítko **Objavi** koncept zveřejní. |
| `/admin/editor.html` | Původní editor z prototypu (`src/admin.html`), upravený nástrojem `tools/production_admin.py`. Sám o sobě nic neukládá; bez stránky `/admin/` se neotevře. |
| Veřejný web (`src/production/site-runtime.js`) | Po načtení si přečte zveřejněný obsah ze Supabase. Když spojení selže, ukáže obsah zabudovaný při sestavení, takže telefon a e-mail jsou vždy vidět. Adresa `/?preview=draft` ukáže koncept, ale jen přihlášenému správci. |
| Databáze (`supabase/schema.sql`) | Řádky `draft` a `published`, historie posledních 30 zveřejnění, úložiště fotek `media`. Pravidla v databázi: návštěvník čte jen zveřejněný obsah, měnit smí jen správce, zveřejnit jde jen přes funkci `publish_site`. Neveřejné zakázky z galerie se do veřejné verze nekopírují. |
| Fotky | Editor je zmenší (max. 1800 px). Při uložení se nahrají do Supabase Storage pod názvem podle otisku obsahu (SHA-256). Soubory jsou veřejně čitelné, ale název nejde uhodnout. Zákaznické přílohy sem nepatří, chodí přes Tally. |
| `site-config.json` | Adresa projektu Supabase a jeho **veřejný** klíč (publishable/anon). Ten patří do stránky. Tajný klíč sem nikdy nepatří; sestavení ho odmítne. |
| `.github/workflows/supabase-keepalive.yml` | Každé tři dny přečte zveřejněný obsah, aby bezplatný Supabase projekt neusnul. |

## Kontrola na vlastním počítači

1. `python3 tools/build_production.py`
2. `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist`
3. Otevři `http://127.0.0.1:8000/`, `http://127.0.0.1:8000/en/` a `http://127.0.0.1:8000/admin/`.

## Testy

- `python3 -m unittest discover -s tests`
- `node --test tests/test_demo_model.mjs`
- `python3 tools/build_demo.py --check`
- `node --test tests/e2e/test_admin.mjs` – prohlížečový test přihlášení, ukládání, fotek, zálohy a zveřejnění proti napodobenému Supabase (`tests/e2e/fake_supabase.mjs`). Potřebuje Playwright.
- Přístupová pravidla databáze: na čistém PostgreSQL spusť postupně `tests/sql/supabase_stub.sql`, `supabase/schema.sql` a `tests/sql/test_rules.sql`. Na konci musí být `ALL RULE CHECKS PASSED`.

## Nastavení sestavení (Netlify)

- `SUPABASE_URL` a `SUPABASE_ANON_KEY` (veřejný klíč) z Romanova projektu Supabase, nastavené v Netlify. Místo toho je lze zapsat do `site-config.json`. Bez nich ostré sestavení (`--require-live-config`) selže.
- `TALLY_FORM_SL`, `TALLY_FORM_EN`: identifikátory formulářů Tally. Dokud nejsou hotové, lze dočasně nastavit `ALLOW_CONTACT_ONLY=1`; web pak ukáže telefon a e-mail místo formuláře.
- `SITE_ORIGIN`: finální adresa, např. `https://mrkeramika.si`. Bez ní se použije hlavní adresa webu na Netlify.

Postup založení účtů je v [NASTAVENI_UCTU.md](NASTAVENI_UCTU.md). Kontroly před spuštěním jsou v [návodu k nasazení](PRODUKCNI_NASAZENI.md) a [návrhu administrace](NAVRH_PRODUKCNI_ADMINISTRACE.md).
