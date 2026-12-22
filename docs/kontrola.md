# Kontrola přenosu 22. 12. 2026

Základ tvoří všech 239 řádků startovního CSV. Po rozšíření o odkazy z navigace, článků, služeb, rubrik, průvodce a stránkování obsahuje [mapa adres](adresy.csv) 303 řádků. Dalších [11 variant](parametry.csv) tvoří dva filtry výrobce a devět odkazů s offsetNumber. Stavové příkazy formulářů a porovnání do mapy nepatří. Odkazy na technické soubory jsou kontrolovány zvlášť.

| Druh výstupu | Počet |
| --- | ---: |
| Hlavní a informační stránky včetně průvodce | 19 |
| Detaily značek | 4 |
| Výpisy včetně kategorií, prázdných stavů a stránkování | 71 |
| Modely v nabídce a další detaily z realizací | 53 + 9 |
| Články a starší samostatné texty | 48 + 2 |
| Realizace | 40 |
| Vlastní chybová stránka | 1 |

## Výjimky

- Ze 303 adres mělo 289 přímou odpověď 200, sedm přesměrování a sedm stav 404. Čtyři odkazy ze staré sitemap končily na 404. E-shop nebyl součástí webu. Horní /Klimatizace/ vrací 404, dolní /klimatizace/ vede přes 301 na /klimatizace. /servis-klimatizaci přesměrovává na /servis-klimatizace. Adresy s lomítkem navíc používá statický hosting. U starých prázdných šablon /klimatizace/* odkazujeme na katalog bez domýšlení následníka. Staré odkazy /clanek/* z FAQ a stránky klimatizací jsou opravené podle stejného názvu a obsahu článku.
- Dvě mobilní karty služeb na úvodu směřovaly při 390 px na rekuperaci. Cíle kamer a zabezpečení nyní odpovídají 1440 px. Opravené jsou také relativní cesty k ikonám, odkazy Domů a rubriky s různou velikostí písmen, mezerou či diakritikou. Dvě původně prázdné poptávky z realizací bytu a školky v Uherském Brodě mají ID 96 a 119 podle sousedního odkazu na produkt.
- U 14 variant cesty s diakritikou může automatické doplnění lomítka na Pages vrátit znaky UTF-8 v hlavičce Location. WebKit někdy přečte jejich bajty jako Latin-1. Sestavení přidává pomocná přesměrování těchto cest včetně zachování parametrů a kotvy. Vnitřní odkazy používají vždy kódovanou adresu s lomítkem.
- Výpisy mají statické cesty /strana/N/ i obsluhu původních parametrů. Bez JS použijte číslované odkazy. U článků, recenzí a realizací se při přiblížení k tlačítku připraví pouze HTML následující strany. Načítání médií nové dávky začne až po kliknutí. Při hlášeném spoření dat nebo připojení 2G se přednačtení vypne. Na konci je odstraněno sedm neúčinných tlačítek pro další dávku. Na stránce Cookies lze změnit volbu. Formuláře jsou označené jako nepřijímající data.
- Tři sloupce při samostatném načtení 39 stran daly 459 karet a 290 různých kombinací zdroje bez rozlišení velikosti písmen, autora a textu. Při 76 stavech v jediné relaci přes Zobrazit další se přeskupovaly i předchozí recenze. V posledním stavu bylo 459 karet, 458 rozlišených a jedna opakovaná. Databázové ID a datum chybějí. Výpis drží pořadí ověřeného výběru, počet záznamů musí potvrdit [export](https://github.com/martindybal/tomaskonicek/issues/10).
- Na zdroji chybějí staré fotografie uvnitř článků. [Seznam chybějících médií](chybejici-media.csv) rozlišuje umístění a nepoužité odkazy ze stylů. Uvnitř článků je na jejich místě vysvětlení. Za jiné fotografie jsme je nezaměnili. Původní technické listy jsou místní. Záznamy o značkách, cenách a recenzích nejsou garancí jejich aktuálnosti.
- Náhled nezapojuje GTM, reCAPTCHA ani AddToAny. Sdílení používá funkci zařízení nebo kopii adresy. Externí přehrávače mají vlastní zástupné zobrazení a odkazy, mapa se načítá po povolení. Výjimky průvodce a cen obsahují samostatné návody.

- Kroky průvodce obsluhují vlastní historii. Po návratu se znovu nestahuje dokument, aby opožděná odpověď nepřepsala změněnou volbu. U videa po aktivaci povolujeme režim celé obrazovky také tam, kde chyběl v původním vložení.

## Metoda

Snímky se pořizují v Chromiu při stejném měřítku z uložené odpovědi a jejích lokálních prostředků i z výsledného statického sestavení. U 247 stránek se porovnávají celé stránky při 390 × 844 a 1440 × 900. U 28 vzorků navíc při šířkách 360, 768 a 1024 px. Celkem 578 párů včetně rozdílových obrázků. Při snímání se vyčká na písma a viditelné fotografie i pod přehybem, posuvníky jsou zastavené a obsah třetích stran nepřipojený. Změněné rozložení recenzí, nedostupné obrázky, náhradní média, stav náhledu, odlišná komprese a ukončení stránkování přinášejí měřitelné rozdíly. Žádná sekce se kvůli porovnání nezakrývá.

[Kontrola textu](obsah-local.csv) zahrnuje nadpisy, karty, ceny a parametry každé stránky. Datové testy kontrolují cesty pod předponou, kotvy, soubory, duplicity, vazby a zákaz odesílání. Playwright používá emulované rozměry, dotyk, klávesnici, omezený pohyb a zpoždění navigace v Chromiu a WebKitu. Windows WebKit má kvůli pádu nativního přechodu výměnu dokumentu Astro s vlastním přechodem. Testy nenahrazují fyzický telefon. Klientské dokumenty, záznamy a snímky zůstávají mimo repozitář.

