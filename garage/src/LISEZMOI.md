# Garage Tycoon : source

`garage/index.html` est généré : ne pas le modifier à la main.

- `game.js` : le jeu (three.js 0.170, module ES).
- `shell.html` : la page (HTML, CSS, interface) ; `/*GAME*/` est remplacé par le jeu compilé.

Construire (dans un dossier de travail hors du dépôt) :

```
npm i three@0.170.0 esbuild@0.24.0
npx esbuild game.js --bundle --minify --format=iife --target=es2020 --outfile=game.min.js
python3 -c "s=open('shell.html').read();g=open('game.min.js').read().replace('</script','<\\/script');open('../index.html','w').write(s.replace('/*GAME*/',g))"
```

Versions portails : remplacer `<!--SDK-->` par le script du SDK CrazyGames ou Poki (le jeu détecte le SDK tout seul).
