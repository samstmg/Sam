# Mise à jour du site

Site statique publié par GitHub Pages depuis la branche `main` (racine). Pas de build.

Pages : `premiere/` et `terminale/` (même code : `reviser/app.js` et `reviser/app.css`, niveau lu dans `<body data-niveau>`). `reviser/` ne sert plus qu'à rediriger les anciens liens. Les chapitres sont dans `reviser/cours/`.

## Ajouter un chapitre
1. Créer `reviser/cours/<id>.json` (id en minuscules et tirets, ex. `droit-responsabilite`) au même format que les fichiers existants :
   `id, niveau ("Première" ou "Terminale"), matiere, titre, maj (AAAA-MM-JJ), cours[{h,p[]}], fiche{essentiel[], notions[{t,d}], pieges[], exemple}, qcm[{q,o[4],a,e}], exos[{n,t,e[],q[],c[]}], flash[[recto,verso]], carte{c,b[[branche,[feuilles]]]}`.
   Flashcards : les notions de la fiche + `flash` (questions-réponses, une quinzaine par chapitre). Carte mentale : `c` le centre, `b` 4 à 7 branches de 2 à 6 feuilles courtes. Les cartes par matière sont construites automatiquement à partir des cartes des chapitres.
   Exercices : `n` = difficulté (1 Facile, 2 Moyen, 3 Difficile type bac), `t` titre, `e` paragraphes de l'énoncé, `q` questions, `c` corrections (une par question, même nombre que `q`). Au moins 2 exercices par niveau. Vérifier chaque calcul.
   `a` est l'indice (0 à 3) de la bonne réponse ; les options sont mélangées à l'affichage.
2. Ajouter l'entrée dans `reviser/cours/index.json` : `{id, niveau, matiere, titre, questions, exos, cartes, maj}` (`exos` = nombre d'exercices, `cartes` = nombre total de flashcards), à sa place dans l'ordre du programme (Première d'abord, puis Terminale). Les id de première commencent par `1-`.
3. Matières reconnues (couleurs) : Droit, Économie, Gestion et finance, Management, Sciences de gestion et numérique, Mathématiques. Une autre matière s'affiche en violet sur la page Chapitres.
4. Ne jamais changer l'`id` ni l'ordre des questions d'un chapitre publié : les erreurs des élèves sont gardées sous la forme `id:indice`. Ajouter les nouvelles questions à la fin.

## Appli créateur (artifact privé 886ByyVv2iD6QPgxMD5MLQ)
L'appli de l'utilisateur contient une copie des chapitres (balise `<script type="application/json" id="lib">`, format `{id,n:niveau,m:matiere,t:titre,c:cours,f:fiche,q:qcm,x:exos,k:flash,mm:carte}`, dans l'ordre de `index.json`, `<` écrit `\u003c`). Après avoir ajouté ou modifié un chapitre ici, régénérer ce bloc dans l'appli et la republier.

## Règles de contenu
- Quand l'utilisateur envoie un cours de son prof, en tirer un cours, une fiche et un QCM rédigés avec nos mots : ne pas recopier le texte du prof mot pour mot.
- Vérifier chaque fait (articles de loi, formules, définitions) ; ne pas inventer de chiffres.
- Tester avec `python3 -m http.server` (fetch ne marche pas en file://), puis pousser sur `main`.
