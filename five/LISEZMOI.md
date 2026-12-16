# Five : prototype (pas encore publié)

Foot à 5 entre amis dans le navigateur (three.js). Pas de lien depuis le site, page en `noindex`.

`five/index.html` est généré : ne pas le modifier à la main.

## Source (`five/src/`)
- `sim.js` : le match (physique du ballon, joueurs, règles du five, bots). Sans three.js ; tourne chez l'hôte ou en solo. Aides de jeu pour les humains : une touche (`buf`, `bufShot`), passe en profondeur (`throughPoint`), contrôle orienté, réception assistée, changement auto en défense, contenir (`jock`), pressing demandé (`callPress`), visée automatique du côté ouvert (`autoAimZ`), piqué (`chip`, `airAim`), frappe placée enroulée (`curlAim`), feinte de frappe (`fakeShot`), protection du ballon (`shield`), passe dans la course (`rollV0`, point de rencontre), contrôle donné au receveur dès la passe (`passSwitch`), règle de l'avantage (`advantage`). Gardiens : sortie dans les pieds, ballons en profondeur, recul sur les lobs, relance rapide.
- `models.js` : personnages (assemblage du corps articulé, apparence, animations : course, dribble, fatigue, gardien en attente…), maillots, logos.
- `body.js` : géométrie lisse des joueurs calculée par programme (volumes du corps, tête sculptée avec visage, coiffures et barbes qui épousent le crâne, mains, chaussures) ; niveau de détail selon le réglage Qualité.
- `pitch.js` : les trois terrains (city stade de nuit, salle couverte, toit-terrasse au coucher du soleil) : gazon, palissades, buts et filet qui se déforme, éclairage, tribune.
- `audio.js` : sons de synthèse et supporters.
- `main.js` : menus, créateur de joueur et d'équipe, salon, entraînement, match (rendu, commandes, caméra, présentation des équipes, ralenti des buts, effets, aides à la visée, homme du match ; caméra qui anticipe le jeu et distance réglable ; vibrations manette et téléphone ; gestes au stick droit ; flèches d'appel des coéquipiers ; messages lucarne, égalisation, doublé, dernières secondes ; recommencer depuis la pause).
- `profile.js` : profil et réglages (localStorage `five-*`).
- `data.js` : constantes (terrain, caractéristiques, apparence, gestes, célébrations, progression).
- `net.js`, `account.js` : repris de Blokshot (salon PeerJS + relais Firebase ; comptes et amis).
- `shell.html` : la page ; `/*GAME*/` est remplacé par le jeu compilé.

## Construire (dans un dossier de travail hors du dépôt)
```
npm i three@0.170.0 esbuild@0.24.0 peerjs firebase
NODE_PATH=./node_modules npx esbuild <dépôt>/five/src/main.js --bundle --minify --format=iife --target=es2020 --outfile=game.min.js
python3 -c "s=open('<dépôt>/five/src/shell.html').read();g=open('game.min.js').read().replace('</script','<\\/script');open('<dépôt>/five/index.html','w').write(s.replace('/*GAME*/',g))"
```
Tester : `python3 -m http.server` à la racine puis `http://localhost:8000/five/`. Test du salon sans internet : serveur PeerJS local et `?peer=127.0.0.1:9000`.

## Avant de publier
Les comptes sont ceux de Blokshot (même pseudo, même mot de passe) mais le profil, la progression et les amis de Five sont à part.
Il faudra ajouter ces règles :

Firestore (dans `lb/firestore.rules`, avant la dernière accolade du bloc `match /databases/...`) :
```
    match /fv_users/{uid} {
      allow read: if request.auth != null;
      allow write: if moi() && request.auth.uid == uid
        && request.auth.token.email == request.resource.data.k + '@blokshot.invalid'
        && request.resource.data.keys().hasOnly(['n', 'k', 'lv', 'on', 'c', 'w', 'i', 'seen'])
        && request.resource.data.n is string && request.resource.data.n.lower() == request.resource.data.k
        && request.resource.data.lv is int && request.resource.data.on is bool
        && request.resource.data.c is string && request.resource.data.c.size() <= 8
        && request.resource.data.w is string && request.resource.data.w.size() <= 8
        && (!('i' in request.resource.data) || (request.resource.data.i is string && request.resource.data.i.size() <= 700))
        && request.resource.data.seen == request.time;
    }
    match /fv_saves/{uid} {
      allow read: if moi() && request.auth.uid == uid;
      allow write: if moi() && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['p', 't'])
        && request.resource.data.p is string && request.resource.data.p.size() < 200000
        && request.resource.data.t == request.time;
    }
    match /fv_links/{id} {   // mêmes règles que bs_links
      ...
    }
```
Relais (Realtime Database, `blokshot/firebase-regles.json`) : ajouter une entrée `"fv"` identique à `"bs"`, sinon le salon marche seulement en connexion directe.

## Marquer plus facilement (gardiens bots)
- Contre un gardien bot, une frappe d'un joueur humain bien placée (loin de l'endroit où se tenait le gardien) ou très puissante peut lui échapper du bout des gants. L'aide est plus forte en facile et faible en difficile.
- Sur ces frappes, le gardien bot réagit un peu plus tard (appuis figés) et plonge moins loin.
- La visée va plus près des poteaux et la frappe d'un humain est plus précise.
- Depuis 11 m en biais, sans défenseur : environ 45 % de buts en visant un coin, 15 à 30 % à mi-hauteur du but, presque rien sur le gardien.
- Cages agrandies : 5 m × 2,20 m (avant 4 m × 2 m). La visée suit la taille du but. L'aide contre les gardiens bots est un peu réduite pour compenser : environ 43 % de buts depuis 11 m en visant un coin. Entre bots : environ 8 buts par match (avant 6,6).

## Joueurs plus réalistes
- Visage : maillage resserré sur le visage (plus de détails pour le même coût), nez, narines, arcades, pommettes, bouche pleine largeur, menton et mâchoire plus carrée chez les hommes ; sourcils plus bas et plus fournis ; yeux plus grands.
- Physique d'athlète : épaules et poitrine plus larges, biceps, cuisses et mollets plus musclés, cou plus épais, short un peu plus court.
- Maillots modernes : tissu satiné (sheen), plis et mailles, panneaux sur les côtés, écusson de l'équipe et logo d'équipementier sur la poitrine, sponsor (fictif, comme les panneaux du terrain), nom du joueur au-dessus du grand numéro, bord des manches et haut des chaussettes de la couleur secondaire.
- Peau : matière plus douce (sheen léger) au lieu d'un aspect plastique.
- Coût : environ 35 000 triangles par joueur (avant 27 000) ; le réglage Qualité « bas » allège toujours les modèles.
- Correctifs de tenue : le maillot se porte par-dessus le short (le bas du maillot couvre la taille et suit la course sans que le short ni la cuisse ne passent au travers) ; chaussettes élargies au-dessus des mollets (plus de taches de peau au genou) ; motif « Moitié-moitié » réparé (gauche / droite au lieu de devant / dos).

## Performance et boutons
- Résolution dynamique : si le jeu passe sous 50 images par seconde, la définition baisse un peu (jusqu'à 62 %), puis remonte quand ça va mieux.
- Reflets satinés du maillot et de la peau seulement en qualité Haute (matière standard en Moyenne et Basse, qualité par défaut sur tablette et téléphone).
- Interface du match : le texte et les jauges ne sont réécrits que s'ils changent ; minimap redessinée 30 fois par seconde.
- Boutons tactiles : taille adaptée à l'écran (plus grands sur tablette), réglages « taille » (petits, normaux, grands) et « visibilité » ; anneau de charge autour du bouton TIR ; enfoncement et petite vibration à l'appui ; joystick visible au repos, qui suit le pouce s'il va trop loin, avec petite zone morte et réponse progressive ; disposition recalculée quand on tourne l'écran.
