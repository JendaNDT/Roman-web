# Založení účtů pro web a administraci

Roman už má založený účet GitHub i Supabase. Kód i první nasazení budou z Romanova repozitáře, Netlify a Supabase pod Romanem. Hesla ani tajné klíče nikomu neposílejte, ani do chatu.

## 1. Supabase (databáze pro administraci) – asi 10 minut

1. Roman se přihlásí do svého existujícího účtu [Supabase](https://supabase.com/dashboard). Nový účet nezakládejte. Pro start počítejte s tarifem **Free**.
2. Pokud už v Romanově organizaci existuje projekt pro Roman Web, použijte ho. Jinak Roman zvolí **New project**, název `mr-keramika` a evropský region, například Frankfurt. Heslo k databázi uloží do správce hesel.
3. **Jendu není nutné zvát do Supabase.** Práce v Romanově repozitáři na GitHubu přístup do Supabase nevyžaduje ani ho nedává. Pokud nastavení databáze provede Roman, tento krok přeskočte. Jen pokud má Jenda sám měnit nastavení v Supabase, Roman mu může dát nezbytný přístup na jeho vlastní účet, bez sdílení hesla.
4. **Vypnout registraci cizích lidí:** v projektu **Authentication → Sign In / Providers** vypněte **Allow new users to sign up** a uložte.
5. **Účet správce pro Romana:** **Authentication → Users → Add user → Create new user**. E-mail Romana, silné heslo (alespoň 10 znaků), zaškrtnout **Auto Confirm User**. Heslo si Roman uloží sám.

V Romanově projektu je ještě potřeba nasadit tabulky a pravidla, povolit Romanův účet jako správce a připojit web. Udělá to Roman sám (nebo ten, komu dá přístup):

6. **Tabulky a pravidla:** v projektu **SQL Editor → New query**, vložit celý obsah souboru [`supabase/schema.sql`](supabase/schema.sql) a **Run**. Výsledek má být „Success. No rows returned“. Skript jde spustit i opakovaně.
7. **Romanův účet jako správce webu:** v SQL Editoru spustit (e-mail nahradit tím z kroku 5):

   ```sql
   insert into public.site_admins (user_id)
   select id from auth.users where email = 'roman@example.com'
   on conflict do nothing;
   select count(*) as spravcu from public.site_admins;
   ```

   Výsledek musí ukázat `spravcu = 1`. Když ukáže 0, e-mail se neshoduje s účtem z kroku 5.
8. **Údaje pro web:** v **Project Settings → API Keys** (nebo **Connect**) zkopírovat **Project URL** (`https://….supabase.co`) a **Publishable key** (`sb_publishable_…`; u starších projektů klíč `anon`). Oba jsou veřejné a patří do Netlify jako `SUPABASE_URL` a `SUPABASE_ANON_KEY` (krok 2.4). **Secret key** (`sb_secret_…`, dříve `service_role`) ani heslo k databázi nikam nekopírovat; sestavení je navíc odmítne.

## 2. Netlify (hosting webu) – asi 10 minut

1. Roman se přihlásí do [Netlify](https://app.netlify.com/) a použije svůj projekt. Pokud repozitář ještě není pod Romanovým GitHubem, nejdřív převeďte stávající repozitář včetně větví a historie. Jenda může do Romanova repozitáře přispívat ze svého GitHubu jako spolupracovník.
2. **Add new project → Import an existing project → GitHub** → vyberte `Roman-web` pod **Romanovým** účtem GitHub. Když není vidět, Roman v GitHubu povolí aplikaci Netlify přístup k repozitáři.
3. **Branch to deploy:** vyberte schválenou větev v Romanově repozitáři. Rozpracovanou větev `claude/project-thread-vxgt4v` používejte jen na zkušební nasazení. Na ostrý web použijte `main` až po kontrole a sloučení. Build command a složku vyplní soubor `netlify.toml` sám.
4. **Environment variables:** `SUPABASE_URL` a `SUPABASE_ANON_KEY` z kroku 1.8. Na zkušební nasazení, dokud nejsou hotové formuláře Tally, ještě `ALLOW_CONTACT_ONLY` = `1`; web pak místo formuláře ukáže telefon a e-mail. Před ostrým spuštěním ji nahradit `TALLY_FORM_SL`, `TALLY_FORM_EN` a `SITE_ORIGIN` podle [návodu k nasazení](PRODUKCNI_NASAZENI.md#4-netlify-testovací-adresa-a-vlastní-doména).
5. **Deploy.** Netlify přidělí adresu typu `https://neco.netlify.app`. Pošlete ji do vlákna.
6. Zpět v Supabase: **Authentication → URL Configuration**: **Site URL** = adresa z Netlify, do **Redirect URLs** přidejte tutéž adresu s `/admin/` na konci. (Bez toho by nefungovala obnova zapomenutého hesla.)
7. V Netlify zapněte upozornění na čerpání kreditů (**Team settings → Billing → Usage**). Free tarif má 300 kreditů měsíčně a každé nasazení stojí 15. Úpravy v administraci kredity nečerpají, nasazení je potřeba jen při změně kódu.

## 3. Tally (poptávkový formulář) – může být i později

Podle [návodu k nasazení](PRODUKCNI_NASAZENI.md#2-příprava-formuláře-v-tally): dva formuláře (slovinský a anglický) pod Romanovým účtem. Identifikátory (část adresy `tally.so/r/XXXXXX`) se zadají v Netlify jako `TALLY_FORM_SL` a `TALLY_FORM_EN` a proměnná `ALLOW_CONTACT_ONLY` se smaže.

## 4. První zkouška

1. Roman otevře `https://<adresa>/admin/`, přihlásí se a změní třeba telefon. **Shrani spremembe** uloží koncept.
2. Nahoře klikne **Predogled osnutka** (náhled konceptu), zkontroluje a pak **Objavi** (zveřejnit).
3. V anonymním okně se ověří, že web ukazuje změnu. Zkušební změnu vrátit a znovu zveřejnit.
4. Starší obsah z prototypu (pokud v něm Roman nebo Jenda něco připravili): v prototypu **Prenesi kopijo**, v nové administraci **Uvozi kopijo**, zkontrolovat a zveřejnit. Fotky se při tom samy nahrají do Supabase.

Ochrana proti uspání: bezplatný Supabase po týdnu bez provozu projekt uspí. Úloha `.github/workflows/supabase-keepalive.yml` ho každé tři dny „probudí“. Po převodu repozitáře stačí v Romanově repozitáři na GitHubu přidat **Settings → Secrets and variables → Actions → Variables** `SUPABASE_URL` a `SUPABASE_ANON_KEY` (stejné veřejné hodnoty jako v Netlify).

Doménu připojujeme až po úspěšné zkoušce, podle [návodu k nasazení](PRODUKCNI_NASAZENI.md#4-netlify-testovací-adresa-a-vlastní-doména).
