# Lány

Logická hra na principu japonského hlavolamu **Shikaku**. Rozděl plochu na obdélníky tak, aby v každém bylo právě jedno číslo a to se rovnalo počtu jeho políček.

Bez reklam, bez registrace a s levely, které nikdy nedojdou.

![Mapa levelů, hra a výsledek](docs/nahled.png)

## Co hra umí

- **9999 levelů** od 4×4 až po 12×18, každý má jediné řešení a jde vyřešit bez hádání
- **Tři obtížnosti:** lehká, střední a těžká, každá s vlastními levely
- **Hodnocení podle času**, osobní rekordy a korunky za plný počet bodů
- **Skrytá čísla:** místo některých čísel je otazník a velikost pole musíš odvodit
- **Hadi:** číslo je hlava hada, táhneš od ní tolik políček, kolik říká
- **Kapitoly po 25 levelech** s vlastní barvou a velkým polem na konci
- **Síň slávy:** klasický pohár za každých 25 odehraných levelů, diamantový za 25 na plný počet, odznaky a statistiky
- **Kalendář dnešních polí**, zmeškané dny jdou dohrát
- **Sdílení výsledku** obrázkem
- Tmavý vzhled, hra bez časomíry, vibrace a záloha postupu do souboru
- **Dnešní pole** a **náhodné pole** podle zvolené velikosti
- **Nápovědy se šetří:** přibývají časem a za každý třetí nový level, na jeden level jdou použít nejvýš tři
- Tutoriál, krok zpět a automatické ukládání
- Čeština a angličtina
- Ovládání dotykem, myší i klávesnicí

## Spuštění

Stačí otevřít `index.html` v prohlížeči. Hra nic neinstaluje, nepotřebuje server ani internet.

## Ovládání

| Akce | Dotyk a myš | Klávesnice |
| --- | --- | --- |
| Vyznačit pole | táhnout z rohu do rohu | šipky, mezerník začne a dokončí |
| Smazat pole | klepnout na něj | Delete |
| Krok zpět | tlačítko Zpět | Ctrl+Z |

## Soubory

| Soubor | Obsah |
| --- | --- |
| `engine.js` | generátor a logický řešitel levelů, obtížnosti |
| `game.js` | průběh hry, mapa, hodnocení, ukládání |
| `snakes.js` | generátor a řešitel levelů s hady |
| `extras.js` | kapitoly, síň slávy, odznaky, kalendář, sdílení, vzhled, záloha |
| `cups.js` | kresby pohárů |
| `intro.js` | úvodní animace a její zvuk |
| `i18n.js` | texty; nový jazyk vznikne zkopírováním bloku `en` a překladem |
| `art.js`, `style.css` | ikony a vzhled |

Číslo verze je na začátku souboru `game.js` v konstantě `VERSION`.

## Soukromí

Postup i nastavení zůstávají jen v prohlížeči hráče. Hra nic nikam neodesílá.

## Autor a licence

Vytvořil [tomoxdesign](https://github.com/tomoxdesign).

Všechna práva vyhrazena, podrobnosti jsou v souboru [LICENSE](LICENSE). Písmo Outfit má vlastní licenci SIL Open Font License, viz [assets/outfit-LICENSE.txt](assets/outfit-LICENSE.txt).
