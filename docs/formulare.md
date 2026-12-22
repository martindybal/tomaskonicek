# Formuláře, průvodce a externí služby

Stav podle veřejného webu z 22. 12. 2026. **V náhledu se nic neodesílá.** Telefonní odkazy vedou přímo na zveřejněné kontakty. Před nasazením na firemní doménu musí odpovědná osoba rozhodnout o zpracování žádostí, příjemcích, délce uchování dat a postupu při nedoručení.

## Kde co vyzkoušet

| Funkce | Příklad na originálu | Povinné údaje a chování náhledu |
| --- | --- | --- |
| Zpětný kontakt | [Úvod](https://www.tomaskonicek.cz/), [O firmě](https://www.tomaskonicek.cz/o-firme) | Jméno a příjmení v jednom poli, telefon a obec. Společný formulář je na 14 stránkách. |
| Poptávka služby | [Další služby](https://www.tomaskonicek.cz/dalsi-nase-sluzby), [rekuperace](https://www.tomaskonicek.cz/rekuperace) | Šest polí popsaných níže. Předmět i text tlačítka se mění podle tématu. |
| Poptávka modelu | [Hisense Max 35](https://www.tomaskonicek.cz/klimatizace-modely/hisense-max-comfort-hc35), [článek o záruce](https://www.tomaskonicek.cz/clanky-a-novinky/klimatizace/8-let-zaruky-na-klimatizaci-na-ktere-hisense-plati) | Šest polí, ID produktu, název a původní stránka. ID 166 patří modelu Hisense Max 35. Cena a parametry pocházejí z katalogu. |
| Servis | [Rezervovat servis](https://www.tomaskonicek.cz/servis-klimatizace) | Šest polí. Tlačítko otevírá žádost o domluvení termínu. |
| Schůzka | [Showroom](https://www.tomaskonicek.cz/showroom), [Kontakt](https://www.tomaskonicek.cz/kontakt), [O firmě](https://www.tomaskonicek.cz/o-firme) | Šest polí a předmět z konkrétního tlačítka. Termín musí potvrdit pracovník firmy. |
| Občasník | [Pracovní inzerát](https://www.tomaskonicek.cz/clanky-a-novinky/klimatizace/prace-servisni-technik-klimatizace), [realizace Brink](https://www.tomaskonicek.cz/ukazky-realizaci/rekuperace/centralni-rekuperace-brink) | Platná e-mailová adresa. Jedna šablona na 48 článcích a 40 realizacích. Zájemci o práci odpovídají přes samostatný telefon či e-mail v textu. |
| Konzultace v článku | [Spotřeba klimatizací](https://www.tomaskonicek.cz/spotreba-klimatizaci), [Klimatizace Hisense](https://www.tomaskonicek.cz/klimatizace-hisense) | Jméno, e-mail a zpráva. Předmět je volitelný. Původní formulář používal také identifikátor obsahu. |
| Poradenství po průvodci | [Pátý krok](https://www.tomaskonicek.cz/pruvodce?where=61&room_quantity=63&heat=68&aesthetics=70), [samostatná stránka](https://www.tomaskonicek.cz/pruvodce-kontakt?where=61&room_quantity=63&heat=68&aesthetics=70) | Při volbě Ano jsou povinné telefon, e-mail, obec a souhlas. Náhled kontroluje formát e-mailu i v pátém kroku, kde původní pravidla výslovně požadují jen vyplnění. |

Společný dialog má šest povinných polí. Vyžaduje jméno, příjmení, e-mail, telefon, místo realizace a poznámku. Otevírá se i z článku nebo porovnávače. Při zavření klávesou Escape se fokus vrátí na původní odkaz. U ukázek [byt](https://www.tomaskonicek.cz/ukazky-realizaci/klimatizace/klimatizace-do-bytu-uhersky-brod) a [školka](https://www.tomaskonicek.cz/ukazky-realizaci/klimatizace/klimatizace-do-skolky-uhersky-brod) vedlo „Poptat“ původně na `#`. Náhled používá ID 96 a 119 podle sousedních odkazů na detail.

Na originálu byly otevřeny veřejné dialogy bez odeslání. Serverovou validaci, skutečné doručení, rezervaci ani aktivaci odběru nelze z polí na obrazovce potvrdit. V náhledu se formuláře nedovolávají původního serveru. Používají `method="dialog"`, tlačítka vložená přímo ve stránce jsou bez JavaScriptu vypnutá a obsluha v `src/client/forms.ts` zablokuje odeslání. Údaje z formulářů se nezapisují do místního úložiště ani adresy. Otevření telefonu, e-mailu, WhatsAppu či Messengeru závisí na zařízení návštěvníka.

## Průvodce výběrem

[Úvodní obrazovka](https://www.tomaskonicek.cz/pruvodce-start) a [první otázka](https://www.tomaskonicek.cz/pruvodce) mají vlastní adresy. Při kontrole byla v prohlížeči projita pouze větev bez zájmu o kontakt. Žádné osobní údaje nebyly předány.

1. Typ objektu má sedm možností. Parametr `where` označuje volbu objektu.
2. Počet místností od jedné do pěti používá `room_quantity`.
3. Přednostní topení má volbu Ano nebo Ne v `heat`.
4. Ovládání přes telefon má volbu Ano nebo Ne. Původní název parametru je `aesthetics`.
5. Volba Ne znamená `form=0`. Zobrazí uloženou tabulku modelů s cenami a odkaz pro sdílení. Volba Ano končí v náhledu kontrolou kontaktu. Co přesně následuje po odeslání na originálu, musí doložit provozovatel.

Původní web postupuje přes POST a vrací veřejné adresy s odpověďmi. Náhled pracuje místně. „Krok zpět“ obnoví poslední volbu. Nová volba nahradí následující odpovědi. Sdílený odkaz obsahuje jen číselné kódy odpovědí.

### Jak upravit výsledky

Soubor `src/data/guide-results.json` obsahuje 140 veřejně dostupných kombinací ze snímku. Klíče tvoří čtyři číselné kódy v pořadí otázek. Nejde o výpočet výkonu. Například [Byt, jedna místnost, topení Ano, telefon Ano](https://www.tomaskonicek.cz/pruvodce?where=61&room_quantity=63&heat=68&aesthetics=70&form=0) má klíč `61-63-68-70` a vrací ID `138`, `143` v tomto pořadí.

- U 137 kombinací byly uvedeny modely. U zbývajících tří původní web vrací prázdnou tabulku. Náhled místo ní výslovně uvádí, že průvodce pro danou volbu model neuvádí. Jde o restauraci či kavárnu, hotel a jiný objekt s jednou místností a oběma odpověďmi Ne.
- Při změně sortimentu požádejte technika o přesný seznam ID a pořadí pro dotčené kombinace. Názvy, ceny a parametry se přebírají z `src/data/models.json`. Neměňte je v samotném průvodci.
- Texty otázek a ikony upravujte v `src/content/stranky/pruvodce.html`. Pokud přibude možnost, upravte společně s ní záznamy všech souvisejících kombinací a test očekávaného počtu.
- Po úpravě spusťte `npm test`, `npm run check`, `npm run build` a `npm run test:browser -- tests/forms.spec.ts`. Při změně schválených výsledků upravte také příslušné příklady v `tests/forms.test.mjs`.

## Integrační závislosti

| Služba | Co bylo nalezeno | Chování náhledu |
| --- | --- | --- |
| Google Tag Manager | Skript na všech kontrolovaných šablonách. Pouhé komentáře k Facebook Pixelu neprokazují aktivitu. | Ostré měření se nespouští ani po povolení cookies. Rozhodnutí o účelech, značkách a souhlasu zbývá na provozovateli. |
| reCAPTCHA | Skript na všech šablonách. Ve dvou starších formulářích také samostatný prvek. | Ověřovací údaje a skripty byly odstraněny. Před ostrým spuštěním je nutná serverová ochrana proti spamu, duplicitám a nadměrným požadavkům. |
| AddToAny | Původní šablona vkládá externí nástroj pro sdílení. | Náhled používá místní obsluhu sdílení a kopírování bez tohoto skriptu. |
| Google Maps | Mapa na Kontaktu. | Až po povolení lze vykreslit externí mapu. Při blokaci zůstává odkaz na mapu. |
| YouTube | Přehrávač na 30 stránkách zdrojového snímku. | Vložení z domény YouTube pro režim rozšířené ochrany soukromí až po aktivaci. Zůstává přímý odkaz. |
| Volba cookies | Původní volba kategorií. | Dává návštěvníkovi možnost upravit volbu. Ukládá se do místního úložiště prohlížeče pod klíčem `tk-consent`. |

Při budoucím napojení zachovejte náhled oddělený od ostrého zpracování. Každý skutečný příjem vyžaduje ověření povolených polí na serveru, ochranu proti duplicitám a chybovou odezvu s přímým kontaktem. Úspěch lze ukázat až po potvrzeném převzetí. Ověření provádějte nejdříve s umělými údaji v odděleném testovacím prostředí.

