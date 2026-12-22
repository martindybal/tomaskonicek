# Úpravy webu pro majitele a jeho asistenta

## Pracovní postup

Použijte samostatnou větev. Na začátku ověřte `git status` a že `git remote -v` ukazuje na martindybal/tomaskonicek. Připravte zdroj textů, cen, fotografií a souhlas s jejich vystavením. Proveďte jen požadovanou změnu, prohlédněte `git diff` a spusťte všechny kontroly z README. Při kontrole náhledu vyzkoušejte počítač i telefon, odkaz z menu, obnovení a návrat z detailu. Žádné skutečné údaje návštěvníků do projektu nepatří.

Vzor zadání pro asistenta

> V nové větvi uprav u modelu ID 166 cenu včetně montáže na schválenou částku z přílohy. Zkontroluj původní cenu, sazbu a případný údaj v porovnání. Záruku ani obchodní podmínky neměň. Ukaž diff, sestav náhled a ověř v obou prohlížečích kartu, detail, porovnání i správný kontext neodesílané poptávky. Bez potvrzení nevydávej.

## Soubory a obsah

- [Katalog](katalog.md) vysvětluje přidání modelu i úpravu ceny a záruky. Pole výrobce a návaznosti ověřte také na příslušném detailu značky. Úvodní karty značek jsou v [brands.json](../src/data/brands.json). Sdílená loga a popisy se dosazují do šablony Značky.
- V [pages.json](../src/data/pages.json) má každá stránka vlastní `path` bez koncového lomítka, `url` zdroje, soubor v [src/content](../src/content/), titulek, metadata a volbu patičky. Cesta obsahuje čitelné znaky, URL může obsahovat %2B nebo kódovanou mezeru. Zachovejte velikost písmen. Přidání záznamu vytvoří stránku při příštím sestavení. Při změně adresy přidejte původní cestu do [aliases.json](../src/data/aliases.json).
- U běžných textů upravujte odstavce v příslušném HTML. Odkazy začínají lomítkem a neobsahují předponu náhledu. Tu doplní [vykreslení](../src/render.ts). Nevkládejte skripty, data z administrace, cizí HTML ani nové cíle formulářů. Hlavička, patička a nastavení cookies mají každý vlastní soubor.
- Pro nový článek nebo realizaci zkopírujte obdobný soubor z `src/content/clanky` nebo `realizace`, upravte drobečkovou navigaci, titul, datum, údaje, odstavce, fotky a sousední odkazy. Do pages.json přidejte odpovídající záznam. Přidejte kartu do [článků](../src/data/clanky.json) či [realizací](../src/data/realizace.json) pod unikátním posledním úsekem URL. Značku `@@POST:identifikator@@` vložte do hlavního výpisu i rubriky v `src/content/vypisy`. Přesuňte přebytečnou kartu na následující stranu, po 12 článcích a po 6 realizacích. Upravte i výběr v menu nebo na úvodu, pokud se mění. Rozpočet, čas montáže i ID instalovaného modelu musí odpovídat podkladům.
- Recenzi přidejte do [reviews.json](../src/data/reviews.json) s novým trvalým ID, autorem, zdrojem a přesným textem. Porovnejte kombinaci všech polí kromě ID a ověřte oprávnění. Statická stránka vypíše 12 položek do tří sloupců. Při přidání stránky zkopírujte poslední soubor výpisu, změňte čísla v `@@REVIEWS:strana:sloupec@@`, `data-page`, stránkování a v registru stránek. [Krátké citace v posuvnících](../src/data/quotes.json) odkazují na číslo recenze nebo nesou vlastní kratší znění ze zdroje. Nikdy je nepřičítejte k počtu recenzí.
- U každého nového výpisu doplňte číslované odkazy i `data-next` s adresou skutečné další strany ve tvaru `/recenze/strana/2`. Poslední strana má jen číslování. Nová nejvyšší strana musí být v číslování viditelná už na předchozích stranách.
- Fotografii uložte do příslušné složky v `public/files`. Používejte popisné názvy a zkontrolujte výřez, čitelnost i orientaci. V [registru médií](../src/data/media.json) je klíčem cesta z HTML, hodnotou `width`, `height`, `src` a případně `srcset` s dvojicemi cesta a skutečná šířka. Při výměně nahraďte všechny rozměry a varianty, jinak mobil ukáže starý obrázek. Zvětšené fotky patří do href galerie a menší náhled do img. PDF ukládejte pod public a odkazujte přímo na soubor.

## Vydání a návrat

Po kontrole změn vytvořte pull request do main. Kontroly v Actions zahrnují typy, sestavení, data i prohlížeče. Sloučení do main vydá jen obsah dist. Na adrese [version.txt](https://www.dybal.it/tomaskonicek/version.txt) ověřte SHA z `git rev-parse HEAD`. Počkejte na úspěch úlohy deploy, otevřete přímo kontakt, model s kódovaným plus, PDF a pozdější stránku výpisu. Zkontrolujte verzi znovu po obnovení. Chybnou změnu vraťte přes Revert v GitHubu nebo `git revert SHA` na nové větvi, nechte znovu projít kontrolami a slučte. Ponechte dostupné původní soubory v historii.

## Budoucí firemní doména

1. Nejdříve ověřit ceny a záruky, chybějící fotografie, souhlasy a pravidla průvodce. Uzavřít potřebné [úkoly](https://github.com/martindybal/tomaskonicek/issues) a v odděleném testovacím prostředí vyzkoušet doručení, nedostupnost, duplicity a odmítnutí souhlasu.
2. V odděleném produkčním sestavení nastavit `site` a `base` na doménu firmy a kořen. Změnit také základ v testech. V produkci nastavit na serveru přesměrování 301 podle [tabulky](adresy.csv), včetně parametrů a případné normalizace lomítek. Alias v Pages používá HTML přesměrování. Vyřešit rozdílné cesty s velkými písmeny na systému, který je rozlišuje.
3. Prověřit canonicals a sitemap.xml proti živým adresám. Mapa je nyní pro původní doménu, bez 404 a kontaktního kroku průvodce. Neodesílat ji vyhledávačům z náhledu. Odebrat noindex jen v odsouhlaseném ostrém sestavení a ověřit i hlavičky HTTP a robots.txt.
4. Zdokumentovat zálohu, původní směrování a způsob návratu. Po schválení přepnutí zkontrolovat HTTPS, vyhledávání, chyby 404, funkční odeslání na odsouhlasené cíle a měření dle volby návštěvníka. Při selhání obnovit předchozí nasazení a směrování. Poštu ani nastavení domény účtu GitHub neměnit.

