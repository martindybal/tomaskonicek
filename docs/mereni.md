# Opakování měření

Po instalaci závislostí a prohlížečů podle README spusťte z kořene projektu tyto příkazy. Nejprve ověřte, že poslední nasazení na Pages uspělo. Při dalším měření změňte názvy sad `final` a `strict`, aby zůstalo zachováno předchozí srovnání.

```sh
node scripts/measure.mjs --name=final --preview=https://www.dybal.it/tomaskonicek/
node scripts/measure.mjs --name=strict --preview=https://www.dybal.it/tomaskonicek/ --strict --repeats=1
node scripts/measure.mjs --name=final --preview=https://www.dybal.it/tomaskonicek/ --actions
node scripts/measure-map.mjs https://www.dybal.it/tomaskonicek/ final
```

Spouštějte postupně. První příkaz načítá šest adres na dvou webech ve dvou velikostech pětkrát. Běhy střídá po dvojicích a používá nový kontext Chromia bez mezipaměti, se skutečnou místní sítí a procesorem bez umělého zpomalení. Telefon je emulovaný při 390 × 844 px, počítač při 1 440 × 900 px. Měřítko je 1×. Každý běh odmítá odesílání a cizí požadavky kromě veřejných zdrojů stylů a písem. V doplňkové sadě `strict` zablokuje i tyto zdroje, proto se může lišit vykreslení.

## Výsledky

Pod `output/bench/<název>/` vzniknou místní soubory. Nejsou součástí webu ani verzovaných zdrojů.

- `stats.json` obsahuje čas, prostředí a jednotlivá načtení. `initial` je stav před posunem, `full` po průchodu dolů, `zoom` po prvním zvětšení v galerii Brink. Jde o kumulativní hodnoty. Přenos po kliknutí proto získáte odečtením `full.total` od `zoom.total`. Podmínkou je `zoom.visible`.
- `summary.csv` uvádí počet úspěšných i neúspěšných běhů a minimum, medián i maximum každé metriky. Údaj o přenosu je v bajtech podle Chromia. Započtené jsou dokončené odpovědi včetně případných chybových. `blocked` značí blokované požadavky, `failed` chybové odpovědi či selhání jednotlivých zdrojů. Ty samy nemusí znamenat selhání celého načtení.
- `ttfb`, `fcp` a `lcp` měří v milisekundách první bajt odpovědi, první vykreslený obsah a největší viditelný prvek. `cls` a `clsFull` vyjadřují nečekané posuny před rolováním a po něm.
- U zpoždění první odpovědi porovnejte `beforeRequest` (doba od začátku navigace do zahájení požadavku) a `responseWait` (odtud do prvního bajtu). DNS a navázání spojení spadají do prvního úseku. Čas TLS je součástí navázání spojení. Druhý úsek zahrnuje i cestu po síti, nelze z něj přímo určit čas výpočtu na serveru. `cacheStatus` pouze přepisuje známá označení ze záhlaví služby, pokud jsou k dispozici.
- `actions.json` uvádí časy od kliknutí v katalogu po zobrazení nadpisu a připravenou fotografii, obměnu seznamu při volbě Hisense, další recenze a přechod na Kontakt. Při řízeném přednačtení se předem připraví pouze HTML detailu. U recenzí sledujte také `before`, `after`, `sameDocument` a `shift`. Je-li posun `null`, stejnou kartu se nepodařilo po doplnění identifikovat. Jednotlivé laboratorní časy nejsou terénní metrikou INP.
- `map/summary.json` a šest snímků patří ke zvláštnímu testu Google Maps. Ten povolí čtení mapového podkladu až po volbě v izolovaném profilu. Ověřuje přímé otevření, přechod z nabídky a návrat v Chromiu a WebKitu. Kromě stavu `ok` vždy vizuálně zkontrolujte vykreslené ulice a přímý odkaz na mapu.

Přerušené načítání obnovíte zopakováním příkazu s `--resume`. Pokud některá kombinace nemá pět zdařilých měření, zkontrolujte příčinu, zachovejte i chybné pokusy a přidejte celý další cyklus zvýšením `--repeats`. Po změně nasazeného kódu použijte novou sadu. Pro rychlé ověření lze použít `--only=home,catalog`, `--site=preview` a `--repeats=1`. Samostatnou výchozí sadu originálu pořídíte pomocí `node scripts/measure.mjs --name=baseline --repeats=1`.

