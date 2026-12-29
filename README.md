# Lány

**Čeština** | [English](README.en.md)

### Jedno číslo. Jeden obdélník. A najednou je půlnoc.

Pravidla pochopíš za deset vteřin, přestat bude těžší. Rozděl pole na obdélníky tak, aby v každém bylo jediné číslo a to sedělo s počtem políček. Žádné hádání, žádné štěstí, jen ty a tvoje hlava.

**Čtyři hry v jedné. Skoro 120 000 levelů. Nula reklam.**

**[Stáhnout nejnovější verzi pro Android (APK)](https://github.com/tomoxdesign/lany-game/releases/latest/download/lany-latest.apk)**

**[Hrát v prohlížeči](https://tomoxdesign.github.io/lany-game/)**, odkud jde hra i nainstalovat jako aplikace

![Mapa levelů, rozehrané pole a výsledek na telefonu](docs/nahled.png)

## Proč si zahrát

- **Hned hraješ.** Bez registrace, bez reklam, bez nákupů za peníze. Funguje i v letadle a v metru.
- **Vždycky to jde vyřešit.** Každý level má jediné řešení a dojdeš k němu logikou. Když se zasekneš, chyba není ve hře.
- **Na pět minut i na celý večer.** Od malých polí 4×4 až po obry 13×20.
- **Každý den nové pole.** Kolik dní v řadě vydržíš?
- **Je co sbírat.** Poháry, diamanty, medaile a síň slávy, která na začátku zeje prázdnotou.

## Co hra umí

- **9999 levelů** v každé ze čtyř her, každý má jediné řešení a jde vyřešit bez hádání
- **Tři obtížnosti:** lehká, střední a těžká, každá s vlastními levely
- **Hodnocení podle času**, osobní rekordy a korunky za plný počet bodů
- **Kapitoly po 25 levelech** s vlastní barvou a velkým polem na konci
- **Dnešní pole** s kalendářem, zmeškané dny jdou dohrát
- **Náhodné pole** podle zvolené velikosti
- **Dá se i prohrát:** tahy i čas mají svůj limit; na lehkou obtížnost a s vypnutou časomírou jen tahy
- **Zamčená políčka:** každý pátý level Lánů má tmavá políčka, která musíš obejít
- **Vlastní farma:** na velké louce si rozmístíš pole, stavby, cesty a ozdoby, kam chceš; zvířata chodí ve svých ohradách, traktory jezdí po cestách, domek jde rozšiřovat a co se nehodí, počká ve skladu; dokončené kapitoly přidávají další plodiny, stavby i pozemek a úroda dozrává, i když nehraješ
- **Hry se odemykají postupně:** Skrytá čísla po 25 odehraných levelech, Hadi po 50 a Tečky po 75
- **Denní úkoly a série výher** s odměnou v mincích
- **Mince a obchod:** za body a dnešní pole dostáváš mince, za ně nápovědy, tahy a čas navíc nebo přeskočení levelu
- **Pole v odstínech kapitoly a hudba:** tři skladby na výběr
- **Nápovědy se šetří:** přibývají časem a za každý třetí nový level, na jeden level jdou použít nejvýš tři
- **Sdílení** výsledků a pohárů obrázkem, řešení na něm není vidět
- Tmavý vzhled, hra bez časomíry, vibrace a záloha postupu do souboru
- Tutoriál, krok zpět a automatické ukládání
- **8 jazyků:** čeština, slovenština, angličtina, němčina, polština, španělština, francouzština a italština
- Ovládání dotykem, myší i klávesnicí

![Farma s poli, zvířaty v ohradách, stroji a domky](docs/farma.webp)

## Speciální kola

### Myslíš, že už to umíš? Tak zkus tohle.

![Skrytá čísla, hadi a jejich mapa na telefonu](docs/specialni-kola.png)

- **Skrytá čísla:** hraje se jako Lány, ale místo některých čísel je otazník a velikost pole musíš odvodit.
- **Hadi:** číslo je hlava hada, táhneš od ní přes tolik políček, kolik říká. Stejně dlouzí hadi se nesmí dotýkat stranou a společně zaplní celou plochu.
- **Tečky:** mřížka plná barevných teček. Všechny tečky jedné barvy spojíš jedním tahem, jen musíš přijít na to, kde začít.

Všechny tři hry mají vlastní levely, poháry i medaile.

## Síň slávy a tmavý vzhled

### Prázdná police se sama nezaplní.

![Police s poháry pro Lány, Skrytá čísla a Hady](docs/pohary.png)

![Detail poháru, medaile a hra v tmavém vzhledu na telefonu](docs/sin-slavy.png)

| Odměna | Za co |
| --- | --- |
| Klasický pohár | každých 25 odehraných levelů |
| Diamantový pohár | každých 25 levelů na plný počet bodů |
| Medaile | 1, 10 a 50 levelů a 25 levelů na plný počet, zvlášť pro Skrytá čísla, Hady a Tečky |
| Odznaky | 12 úkolů, třeba 10 korunek v řadě nebo 7 dní bez nápovědy |

Přehled všech pohárů a medailí je na stránce `docs/pohary.html`.

## Tak co, dáš jen jeden level?

To říkají všichni.

## Spuštění

Stačí otevřít `index.html` v prohlížeči. Hra nepotřebuje server ani internet.

### Instalace z prohlížeče

Na [webu hry](https://tomoxdesign.github.io/lany-game/) je na mapě a v nastavení tlačítko **Instalovat jako aplikaci**. V Chrome a Edge spustí instalaci, na iPhonu, iPadu a ve Firefoxu pro Android ukáže návod. V prohlížečích, které instalaci neumí, se neukáže. Nainstalovaná hra funguje i bez internetu a sama se aktualizuje.

### Android

Aplikaci pro Android 8 a novější sestaví příkaz `node android/build.mjs`. Potřebuje Android SDK a Android Studio, hotové APK uloží do složky `android`.

Aplikace se při startu podívá na GitHub, jestli nevyšla novější verze, a nabídne její stažení a instalaci. Nové vydání proto potřebuje:

1. vyšší `VERSION` v souboru `game.js`,
2. vydání na GitHubu se značkou ve tvaru `v1.7.0`,
3. přiložený soubor `lany-latest.apk`, podepsaný stejným klíčem.

## Ovládání

| Akce | Dotyk a myš | Klávesnice |
| --- | --- | --- |
| Vyznačit pole | táhnout z rohu do rohu | šipky, mezerník začne a dokončí |
| Nakreslit hada | táhnout od čísla | mezerník, šipky, mezerník |
| Smazat pole | klepnout na něj | Delete |
| Krok zpět | tlačítko Zpět | Ctrl+Z |

## Soubory

| Soubor | Obsah |
| --- | --- |
| `engine.js` | generátor a logický řešitel levelů, obtížnosti |
| `game.js` | průběh hry, mapa, hodnocení, ukládání |
| `snakes.js` | generátor a řešitel levelů s hady |
| `dots.js` | generátor levelů s tečkami |
| `extras.js` | kapitoly, síň slávy, odznaky, kalendář, sdílení, vzhled, záloha |
| `shop.js` | limit tahů a času, prohra, mince, obchod, přeskočení levelu, barvy polí |
| `quests.js` | denní úkoly a série výher |
| `farm.js`, `iso.js` | odemykání her, farma a její vykreslování |
| `tools/farm` | 3D modely farmy a skripty, které z nich vyrobí obrázky v `assets/farm` |
| `music.js` | hudba při hraní |
| `cups.js` | kresby pohárů a medailí |
| `intro.js` | úvodní animace a její zvuk |
| `i18n.js` | texty; nový jazyk vznikne zkopírováním bloku `en` a překladem |
| `art.js`, `style.css` | ikony a vzhled |
| `install.js`, `sw.js`, `manifest.webmanifest`, `icons/` | instalace z prohlížeče a hraní bez internetu; nový soubor hry je potřeba přidat i do seznamu v `sw.js` |
| `update.js` | aktualizace aplikace pro Android |
| `admin.js` | panel pro správce |
| `android/` | aplikace pro Android a její sestavení |

Číslo verze je na začátku souboru `game.js` v konstantě `VERSION`.

## Soukromí

Postup i nastavení zůstávají jen v prohlížeči hráče. Hra nic o hráči nikam neodesílá. Aplikace pro Android se jen při startu zeptá GitHubu na číslo nejnovější verze.

## Autor a licence

Hlavní hra vychází z japonského hlavolamu **Shikaku**, hadi z hlavolamu **Fillomino**.

Vytvořil [tomoxdesign](https://github.com/tomoxdesign).

Všechna práva vyhrazena, podrobnosti jsou v souboru [LICENSE](LICENSE). Písmo Outfit má vlastní licenci SIL Open Font License, viz [assets/outfit-LICENSE.txt](assets/outfit-LICENSE.txt).
