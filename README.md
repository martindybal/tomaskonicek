# Tomáš Koníček, s.r.o.

[Statický náhled](https://www.dybal.it/tomaskonicek/) · [Kontroly a vydání](https://github.com/martindybal/tomaskonicek/actions/workflows/pages.yml) · [Původní web](https://www.tomaskonicek.cz/)

Snímek veřejného webu z 22. 12. 2026. Astro generuje 247 HTML souborů včetně vlastní 404 z lokálních dat. V nabídce je 53 modelů a dalších devět se objevuje u starších realizací. Výpisy obsahují 48 článků, 40 realizací a 458 rozlišených recenzí. Dva další tematické texty mají samostatné adresy. Média a podklady jsou určené pro tento konkrétní web.

**Náhled nepřijímá žádosti ani rezervace.** Nezapisuje ostrá měření. Mapa a videa se připojí ke službě až po volbě návštěvníka. Výběr produktů a souhlas zůstávají v prohlížeči.

## Spuštění

Použijte Node.js podle [verze projektu](.nvmrc) a npm. Otevřete terminál ve složce tohoto repozitáře.

```sh
npm ci
npx playwright install chromium webkit --only-shell
npm run check
npm run build
npm test
npm run test:browser
npm run preview
```

Otevřete [lokální náhled](http://localhost:4321/tomaskonicek/). Pro průběžnou práci použijte `npm run dev`. Před testem sestavené verze zastavte vývojový server. Testy lze také směřovat na již běžící náhled nastavením proměnné `TARGET` včetně koncového lomítka. V CI se spouštějí v Chromiu i WebKitu.

## Správa a ověření

- [Jak upravit web s AI, vydat změnu a vrátit verzi](docs/sprava.md)
- [Ceny, záruky, modely a výjimky v cenících](docs/katalog.md)
- [Průvodce, formuláře, ověřená pole a externí služby](docs/formulare.md)
- [Protokol snímku, oprav a rozdílů](docs/kontrola.md) a [opakování měření](docs/mereni.md)
- [Mapa adres a návrhy přesměrování](docs/adresy.csv), [další parametry](docs/parametry.csv) a [kontrola obsahu](docs/obsah-local.csv)

## Otevřená rozhodnutí a služby

- [#1 Doručit žádost „Kontaktujte mě“](https://github.com/martindybal/tomaskonicek/issues/1)
- [#2 Směrovat obecné a tematické poptávky služeb](https://github.com/martindybal/tomaskonicek/issues/2)
- [#3 Předat správný model a jeho ID v produktové poptávce](https://github.com/martindybal/tomaskonicek/issues/3)
- [#4 Přijmout žádost o rezervaci servisu klimatizace](https://github.com/martindybal/tomaskonicek/issues/4)
- [#5 Zpracovat žádost o schůzku či návštěvu showroomu](https://github.com/martindybal/tomaskonicek/issues/5)
- [#6 Napojit odběr e-mailového občasníku](https://github.com/martindybal/tomaskonicek/issues/6)
- [#7 Zpracovat konzultaci ze starších tematických stránek](https://github.com/martindybal/tomaskonicek/issues/7)
- [#8 Předat žádost o bezplatné poradenství z průvodce](https://github.com/martindybal/tomaskonicek/issues/8)
- [#9 Ověřit tři prázdné výsledky a pravidla údržby průvodce](https://github.com/martindybal/tomaskonicek/issues/9)
- [#10 Získat jednorázový export recenzí a ověřit úplnost](https://github.com/martindybal/tomaskonicek/issues/10)
- [#11 Rozhodnout o produkčním měření a vazbě na souhlas](https://github.com/martindybal/tomaskonicek/issues/11)
- [#12 Schválit načítání mapy a videí třetích stran](https://github.com/martindybal/tomaskonicek/issues/12)
- [#13 Zvolit společnou ochranu formulářů proti spamu](https://github.com/martindybal/tomaskonicek/issues/13)

