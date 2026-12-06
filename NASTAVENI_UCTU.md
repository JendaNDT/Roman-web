# Založení účtů pro web a administraci

Postup pro Jendu a Romana (nebo osobu, která to za Romana nastavuje). Celkem asi 30 minut. Hesla nikomu neposílejte, ani do chatu.

## 1. Supabase (databáze pro administraci) – asi 10 minut

1. Na [supabase.com](https://supabase.com/dashboard/sign-up) se zaregistrujte **Romanovým e-mailem** (ideálně `mr.keramika@gmail.com`). Tarif **Free**.
2. **New project**: název `mr-keramika`, region **Central EU (Frankfurt)**. Heslo k databázi si uložte do správce hesel. Nikdo jiný ho nepotřebuje.
3. **Pozvat Jendu:** vlevo nahoře organizace → **Team** → **Invite**. Zadejte e-mail, kterým se Jenda přihlašuje do Supabase, roli **Developer**. Jenda pozvánku přijme ve svém účtu.
4. **Vypnout registraci cizích lidí:** v projektu **Authentication → Sign In / Providers** vypněte **Allow new users to sign up** a uložte.
5. **Účet správce pro Romana:** **Authentication → Users → Add user → Create new user**. E-mail Romana, silné heslo (alespoň 10 znaků), zaškrtnout **Auto Confirm User**. Heslo si Roman uloží sám.

Pak napište do vlákna „Supabase hotový“. Claude nahraje do projektu tabulky a pravidla, zapíše Romana jako správce a doplní do webu veřejnou adresu projektu.

## 2. Netlify (hosting webu) – asi 10 minut

1. Na [netlify.com](https://app.netlify.com/signup) se přihlaste přes GitHub účtem **JendaNDT** (web je v Jendově repozitáři).
2. **Add new project → Import an existing project → GitHub** → vyberte `Roman-web`.
3. **Branch to deploy:** zatím `claude/project-thread-vxgt4v` (pracovní větev, po kontrole se přepne na `main`). Build command a složku vyplní soubor `netlify.toml` sám.
4. **Environment variables:** dokud nejsou hotové formuláře Tally, přidejte `ALLOW_CONTACT_ONLY` = `1`. Web pak místo formuláře ukáže telefon a e-mail.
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

Doménu připojujeme až po úspěšné zkoušce, podle [návodu k nasazení](PRODUKCNI_NASAZENI.md#4-netlify-testovací-adresa-a-vlastní-doména).
