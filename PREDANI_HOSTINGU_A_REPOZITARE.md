# Roman Web: aktuální postup pro repozitář a hosting

Původní varianta „nejdřív nasadit z Jendova GitHubu, později přepojit“ už neplatí. Řiďte se [aktualizovaným návodem k nasazení](PRODUKCNI_NASAZENI.md).

1. Roman má vlastní GitHub a Supabase. Pokud ještě není repozitář pod Romanem, nejdřív ho převeďte včetně historie a rozpracovaných větví.
2. Jenda pokračuje v Romanově repozitáři jako spolupracovník ze svého vlastního účtu. Romanovo heslo nepotřebuje.
3. Romanův projekt na Netlify připojte rovnou k jeho repozitáři. Supabase pod Romanem bude řešit přihlášení do `/admin`, obsah a galerii; Tally dál samostatně řeší poptávky. Založený účet Supabase ještě neznamená, že je administrace zapojená.
4. Před spuštěním ověřte obě jazykové verze, skutečné doručení fotek přes Tally a, pokud už se nasazuje, přihlášení na `/admin` a zveřejnění změny na jiném zařízení.

Pokud už nějaký Netlify projekt běží z Jendova repozitáře, použijte u něj **Manage repository → Link to a different repository** místo zakládání druhého webu; samotné přepojení nevyžaduje změnu DNS.
