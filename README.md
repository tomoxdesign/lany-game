# Lány

Logická hra na principu japonského hlavolamu **Shikaku**. Rozděl plochu na obdélníky tak, aby v každém bylo právě jedno číslo a to se rovnalo počtu jeho políček.

Bez reklam, bez registrace a s levely, které nikdy nedojdou.

![Mapa levelů, hra a výsledek](docs/nahled.png)

## Co hra umí

- **Nekonečná cesta levelů** od 4×4 až po 12×18, každý má jediné řešení a jde vyřešit bez hádání
- **Tři obtížnosti podle věku:** do 8 let, 9 až 14 let, 15 a více
- **Hodnocení podle času**, osobní rekordy a korunky za plný počet bodů
- **Dnešní pole** a **náhodné pole** podle zvolené velikosti
- Tutoriál, nápověda, krok zpět a automatické ukládání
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
| `intro.js` | úvodní animace a její zvuk |
| `i18n.js` | texty; nový jazyk vznikne zkopírováním bloku `en` a překladem |
| `art.js`, `style.css` | ikony a vzhled |

## Soukromí

Postup, věková skupina i nastavení zůstávají jen v prohlížeči hráče. Hra nic nikam neodesílá.

## Autor a licence

Vytvořil [tomoxdesign](https://github.com/tomoxdesign).

Všechna práva vyhrazena, podrobnosti jsou v souboru [LICENSE](LICENSE). Písmo Outfit má vlastní licenci SIL Open Font License, viz [assets/outfit-LICENSE.txt](assets/outfit-LICENSE.txt).
