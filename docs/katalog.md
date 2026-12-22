# Úpravy katalogu klimatizací

Katalog, karty na úvodu i u značek, detail, porovnání a náhled produktové poptávky čtou [společná data modelů](../src/data/models.json). V souboru je 53 položek v nabídce a 9 starších modelů dostupných z realizací. Výchozí pořadí vychází z položky „Nejprodávanější“ dne 22. 12. 2026. Údaje o skutečném počtu prodejů nemáme.

## Cena a záruka

1. Vyhledejte ID nebo přesný název, například `"id": "166"` pro Hisense Max 35. Hodnota `price` je celá cena v Kč včetně montáže a DPH. V tomto záznamu je 37490. Pole `vat` obsahuje sazbu 12. Zaokrouhlení nebo změnu sazby musí potvrdit osoba odpovědná za ceník.
2. Při ukončení akce zadejte novou schválenou cenu, změňte `before` na `null` a `sale` na prázdný řetězec `""`. V průběhu akce je `before` původní vyšší cena a `sale` nápis „Akce“.
3. Nechte `comparisonPrice` jako `null`. Pak se bude všude používat stejná cena. Sedm zdrojových výjimek popisuje tabulka níže. Při první změně ceny těchto modelů ověřte, kterou částku chce firma uvádět.
4. U záruky změňte `specs.warranty` a zkontrolujte viditelné štítky `tags`. Například Hisense Max 35 má v tabulce „8“ a ve štítku původní text „8let záruka“. Dodržte schválené podmínky, projděte i [článek o záruce](https://www.tomaskonicek.cz/clanky-a-novinky/klimatizace/8-let-zaruky-na-klimatizaci-na-ktere-hisense-plati) a technické listy. Články a PDF se po změně údaje modelu samy neupraví.
5. Ověřte detail, výpis, srovnání, doporučení a poptávku v prohlížeči. Upravte odpovídající očekávání v [testu katalogu](../tests/catalog.spec.ts), pokud se mění schválená cena, pořadí nebo velikost nabídky.

## Přidání modelu

- Vyjděte z podobného modelu. Záznamu v JSON dejte jedinečné číselné `id` ve formě řetězce a trvalý `slug` bez počátečního lomítka. ID již vydaných modelů znovu nepoužívejte. Při volbě nové značky doplňte také mapu `makers` v [klientovi](../src/client/listing.ts), volbu výrobce na stránkách výpisu a datový test.
- U položek v prodeji nastavte `available` na `true`. Umístění v souboru určuje výchozí pořadí. Pro novinku nastavte `newest` na 1 a ostatní pořadová čísla posuňte o jedno výše. U starého nedostupného výrobku ponechte `available` jako `false` a `newest` jako `null`. Novost ani prodejnost se neodvozují z ID.
- V `specs` oddělte chladicí a topný výkon (`coolingOutput`, `heatingOutput`) od příkonu (`coolingInput`, `heatingInput`). Dodržte původní české jednotky a desetinnou čárku. Neznámé údaje vyžádejte od dodavatele. Nula by měla jiný význam.
- Parametr `space` je údaj pro čtenáře. `room` určuje skupinu ve filtru (70, 100, 150, 200 nebo `null`). Pět multisplitů Hisense nemá ve zdrojovém filtru skupinu prostoru. Samsung multisplity se ve zdroji nacházejí ve skupině do 70 m³. Počet vnitřních jednotek se získává z `space` ve tvaru `3 x 70 m3`.
- Vložte obrázky do `public/files/product/small/` a `public/files/product/large/` a listy do `public/files/product/additionalFiles/`. Zadejte `image` pro náhled, `imageWidth` a `imageHeight` podle rozměrů souboru, `photo` pro hlavní obrázek a `files` pro dokumenty. Cesty začínají `/files/`. Nové soubory použijte s novým názvem, aby nedošlo ke kolizi s existující optimalizovanou variantou v `src/data/media.json`.
- V `recommendations` jsou schválená ID doporučených produktů. Při změně doporučení nebo parametrů vymažte příslušná archivní zvýraznění nastavením `highlights` na `[]` i v ostatních záznamech, které na dotčený model odkazují. Pak se zvýraznění vypočte ze srovnatelných hodnot. Zkontrolujte pozice modelů ve výsledcích průvodce zvlášť. Automaticky se do nich nová položka nepřidává.
- V `src/content/modely/` zkopírujte soubor příbuzného modelu pod novým jménem a v šabloně nahraďte ID v polích `@@NAME:166@@`, `@@MOBILE:166@@`, `@@PHOTO:166@@`, `@@INFO:166@@`, `@@SPEC:166@@` a `@@RECOMMEND:166@@`. Ponechte jen příslušné fotografie, vysvětlující texty a související obsah. Pro kartu v úvodu či u značky se používá `@@FEATURED:166@@`.
- V `src/data/pages.json` doplňte záznam s cestou, titulkem, popisem, metadaty a názvem souboru. Například kódované `%2B` v `url` odpovídá znaku `+` v `path` a názvu souboru. Až budou potřeba další strany výpisu, zkopírujte poslední soubor z `src/content/vypisy/`, změňte číslo v `@@CATALOG:5@@` a založte záznam nové stránky ve stejném formátu. Na stránce je nejvýše 12 karet.
- Před vydáním spusťte `npm run check`, `npm test`, `npm run build` a `npm run test:browser`. Při kontrole poptávky stačí otevřít dialog a ověřit správný produkt, cenu, ID a upozornění na neaktivní odesílání.

## Ověření a výjimky původního katalogu

V běžném prohlížeči jsme ověřili rozsah ceny 0 až 172 000 Kč po 100 Kč. Nejdražší model stojí 191 590 Kč, proto bez aktivního filtru ceny zobrazujeme všechny položky. Vybraná cena filtruje částky včetně montáže a DPH. Pořadí i členství ve skupinách prostoru vychází z výpisů získaných přes veřejné ovládací prvky. Ve skupině platí „nebo“, mezi skupinami „a“. Při nepřípustné kombinaci se zobrazí prázdný výsledek s resetem. Zdroj při zkoušce prostoru do 200 m³ a multisplitu 4 + 1 vracel celý katalog.

Porovnání uchovává jen ID v `localStorage` pod klíčem `tk-compare`. Zdroj přijal šest modelů současně. Horní limit nebyl doložen a další hromadné požadavky na zdroj jsme neprováděli. Kopie dovoluje každou položku nabídky jednou. Při odebrání posledního modelu obnoví prázdný stav. Původní zvýraznění v tabulkách doporučení je zachyceno v `highlights`. Například v detailu [Hisense 4AMW81](https://www.tomaskonicek.cz/klimatizace-modely/hisense-multisplit-4AMW81-dj25) zdroj zvýrazňuje 8 kW vedle 12,5 kW. Samostatný porovnávač řadí čísla číselně, u různých rozměrů a provedení Wi-Fi neurčuje lepší variantu.

U Hisense Easy 35 ve zdroji chybí příkon chlazení. V porovnání zůstává „N/A“. U starších nedostupných modelů jsme zachovali odkaz na alternativy a původní kombinaci ceny a tlačítka v technické části. U štítku „Akce“ v detailu chybí na zdroji cílový dialog. V náhledu štítek jen označuje akční cenu.

U následujících modelů Samsung jsou původní částky v porovnání vyšší přesně o korunu. Do potvrzení majitelem zachováváme hodnoty z obou míst.

| ID | Model | Karta a detail | Srovnání |
| --- | --- | ---: | ---: |
| 127 | Avant S2 AR70F09C1AW | 44 968 Kč | 44 969 Kč |
| 128 | Avant S2 AR70F12C1AW | 51 968 Kč | 51 969 Kč |
| 129 | Avant S2 AR70F15C1AW | 58 800 Kč | 58 801 Kč |
| 142 | Avant S2 R70F12C1AB Black | 51 968 Kč | 51 969 Kč |
| 143 | Elite S2 AR70F09CAAW | 48 944 Kč | 48 945 Kč |
| 124 | Comfort S2 AR60F18C1AW | 54 320 Kč | 54 321 Kč |
| 131 | Avant S2 AR70F24C1AW | 76 944 Kč | 76 945 Kč |
