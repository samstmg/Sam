/* Déclic : contenu. Les passages entre [crochets] deviennent des champs à remplir.
   {int} est remplacé par un des centres d'intérêt choisis. */
window.DECLIC = (function () {
  "use strict";

  const AGES = [
    ["m", "Moins de 18 ans"], ["a", "18 à 25 ans"], ["b", "26 à 40 ans"], ["c", "Plus de 40 ans"]
  ];

  // [clé, nom court, libellé dans le questionnaire]
  const AREAS = [
    ["sante", "Santé et forme", "Ma forme et ma santé"],
    ["argent", "Argent", "Mon argent"],
    ["travail", "Boulot", "Mon boulot, mon avenir pro"],
    ["orga", "Organisation", "Mon organisation"],
    ["relations", "Relations", "Mes relations avec les autres"],
    ["moral", "Moral", "Mon moral, ma confiance"],
    ["culture", "Culture", "Ma culture générale"],
    ["apprendre", "Apprendre", "Apprendre un nouveau truc"],
    ["crea", "Créativité", "Créer des choses"],
    ["projets", "Projets", "Lancer un projet"],
    ["quotidien", "Quotidien", "Mon quotidien (cuisine, maison, démarches)"],
    ["fun", "Fun", "M'amuser"]
  ];

  const INTERESTS = [
    ["sport", "Sport", "le sport"], ["jeux", "Jeux vidéo", "les jeux vidéo"], ["musique", "Musique", "la musique"],
    ["cinema", "Cinéma et séries", "le cinéma et les séries"], ["mode", "Mode", "la mode"], ["cuisine", "Cuisine", "la cuisine"],
    ["auto", "Voitures et mécanique", "les voitures"], ["tech", "Tech et informatique", "la tech"], ["business", "Business", "le business"],
    ["sciences", "Sciences", "les sciences"], ["histoire", "Histoire", "l'histoire"], ["art", "Art et design", "l'art et le design"],
    ["nature", "Nature et animaux", "la nature et les animaux"], ["voyage", "Voyages", "les voyages"], ["lecture", "Lecture", "la lecture"], ["actu", "Actualité et société", "l'actualité"]
  ];

  const TIMES = [
    ["vite", "Quelques minutes", "Un truc rapide, tout de suite"],
    ["moyen", "Une petite heure", "Je peux m'y mettre un moment"],
    ["long", "Plusieurs semaines", "Un vrai changement, petit à petit"]
  ];
  const LEVELS = [
    ["jamais", "Jamais ou presque", "Je ne sais pas trop comment m'y prendre"],
    ["parfois", "De temps en temps", "Pour des questions simples"],
    ["souvent", "Souvent", "Je veux aller plus loin"]
  ];

  /* ---------- Les idées ----------
     [domaine, titre, description, question à copier, durée, intérêts liés, âge]
     âge : "adulte" = 18 ans et plus, "jeune" = moins de 26 ans */
  const IDEAS = [
    // Santé et forme
    ["sante", "Un programme de sport fait pour toi", "Adapté à ton niveau, à ton matériel et à ton temps.", "Fais-moi un programme de sport de [nombre] séances par semaine, à faire [chez moi, en salle ou dehors]. Mon niveau : [débutant, moyen…]. Mon objectif : [être en forme, prendre du muscle…]. Présente-le dans un tableau, semaine par semaine.", "long", "sport"],
    ["sante", "Courir 5 km en partant de zéro", "Huit semaines, trois sorties par semaine.", "Je ne cours jamais. Fais-moi un plan pour courir 5 km sans m'arrêter dans 8 semaines, avec 3 sorties par semaine, dans un tableau. Dis-moi aussi comment éviter de me blesser.", "long", "sport"],
    ["sante", "Mieux dormir", "Repérer ce qui gâche tes nuits, et le changer.", "Pose-moi 6 questions sur mes habitudes de sommeil, une par une. Ensuite, propose-moi 3 petits changements faciles à tester cette semaine. Précise que tu n'es pas médecin.", "moyen"],
    ["sante", "Manger mieux sans se ruiner", "Une semaine de repas simples, avec la liste de courses.", "Propose-moi 7 repas simples, équilibrés et pas chers pour la semaine, avec la liste de courses. Je n'aime pas : [aliments].", "moyen", "cuisine"],
    ["sante", "Décrypter une étiquette", "Savoir ce que tu manges en deux minutes.", "Explique-moi comment lire une étiquette nutritionnelle, puis analyse celle-ci : [colle la liste des ingrédients].", "vite"],
    ["sante", "Cinq minutes pour ton dos", "Des étirements quand on passe sa journée assis ou sur son téléphone.", "Propose-moi une routine d'étirements de 5 minutes pour quelqu'un qui passe beaucoup de temps assis ou sur son téléphone. Décris chaque mouvement simplement.", "vite"],
    ["sante", "Préparer un rendez-vous médical", "Arriver avec les bonnes questions.", "J'ai rendez-vous chez [quel médecin] pour [sujet]. Aide-moi à préparer les questions à poser et les informations à donner. Ne fais pas de diagnostic.", "vite"],
    ["sante", "Reprendre le sport après une pause", "Repartir doucement, sans se blesser.", "J'ai arrêté [sport] depuis [durée]. Fais-moi un plan de reprise sur 4 semaines, progressif, avec ce que je dois surveiller pour ne pas me blesser.", "long", "sport"],
    ["sante", "Moins de sucre, sans frustration", "Des remplacements simples, petit à petit.", "Je mange trop sucré, surtout [quand : le goûter, le soir…]. Propose-moi des remplacements simples et un plan sur 2 semaines. Précise que tu n'es pas diététicien.", "long", "cuisine"],

    // Argent
    ["argent", "Savoir où part ton argent", "Un budget clair en dix minutes.", "Aide-moi à faire mon budget du mois. Ce qui rentre : [montants]. Ce que je dépense : [liste]. Fais un tableau, montre ce qui reste, et dis-moi où je peux économiser.", "moyen"],
    ["argent", "Économiser pour un objectif", "Un plan réaliste, mois par mois.", "Je veux mettre de côté [montant] pour [objectif] d'ici [date]. Fais-moi un plan réaliste, avec la somme à économiser chaque mois et des astuces pour y arriver.", "moyen"],
    ["argent", "Gagner un peu d'argent en plus", "Des idées adaptées à ton âge et à ton temps libre.", "J'ai [âge] ans et environ [nombre] heures de libre par semaine. Propose-moi 8 façons réalistes et légales de gagner de l'argent en plus, avec ce que ça rapporte à peu près et comment commencer.", "moyen", "business"],
    ["argent", "Repérer les arnaques", "Faux SMS, faux vendeurs, fausses offres.", "Quelles sont les arnaques les plus courantes en France (SMS, réseaux sociaux, sites de vente entre particuliers) ? Pour chacune : comment la reconnaître, et quoi faire si je me suis fait avoir.", "vite"],
    ["argent", "Comprendre l'épargne", "Livret, placement, intérêts : enfin clair.", "Explique-moi simplement la différence entre un compte courant, un livret d'épargne et un placement, avec un exemple chiffré pour chacun.", "vite"],
    ["argent", "Lire sa fiche de paie", "Ligne par ligne, avec des mots simples.", "Explique-moi ma fiche de paie ligne par ligne, avec des mots simples. Voici les lignes : [colle-les, sans ton nom ni ton numéro de sécurité sociale].", "vite", "", "adulte"],
    ["argent", "Bien acheter d'occasion", "Savoir quoi vérifier et si le prix est correct.", "Je veux acheter [objet] d'occasion avec un budget de [montant]. Quels points vérifier, quelles questions poser au vendeur, et comment savoir si le prix est correct ?", "moyen", "auto tech"],
    ["argent", "T'entraîner à négocier", "L'IA joue le vendeur qui ne veut rien lâcher.", "Joue un vendeur qui ne veut pas baisser son prix pour [objet]. Je vais essayer de négocier. À la fin, dis-moi ce que j'ai bien fait et ce que j'aurais pu obtenir de plus.", "moyen", "business"],
    ["argent", "Budgéter ton premier appart", "Loyer, charges, frais de départ : tout compter.", "Je veux prendre mon premier appartement à [ville] avec [revenu] € par mois. Aide-moi à calculer mon budget, liste les frais du départ et les démarches, et dis-moi quelles aides existent et où vérifier si j'y ai droit.", "moyen"],

    // Boulot
    ["travail", "Trouver le métier qui te correspond", "À partir de ce que tu aimes vraiment.", "Pose-moi 8 questions, une par une, sur ce que j'aime, ce que je sais faire et ce qui compte pour moi. Ensuite, propose 5 métiers qui pourraient me plaire, avec une journée type et le chemin pour y arriver.", "long"],
    ["travail", "Un CV qui donne envie", "Même si tu n'as pas beaucoup d'expérience.", "Pose-moi des questions une par une sur mon parcours, mes expériences et mes qualités. Ensuite, rédige un CV d'une page qui met en avant des choses concrètes.", "moyen"],
    ["travail", "Passer un entretien blanc", "Un recruteur exigeant, et une note à la fin.", "Joue un recruteur pour un poste de [poste]. Pose-moi 8 questions, une à la fois, et attends mes réponses. À la fin, note chaque réponse et dis-moi comment l'améliorer.", "moyen"],
    ["travail", "Trouver un job rapidement", "Où chercher, et un message prêt à envoyer.", "J'ai [âge] ans et j'habite près de [ville]. Quels jobs je peux trouver facilement, où chercher, et peux-tu écrire un message de candidature court que je peux envoyer ?", "moyen", "", "jeune"],
    ["travail", "Demander une augmentation", "Les bons arguments, puis l'entraînement.", "Aide-moi à préparer une demande d'augmentation : les arguments à mettre en avant et ce qu'il faut éviter. Ensuite, joue mon responsable pour que je m'entraîne.", "moyen", "", "adulte"],
    ["travail", "Répondre à un message délicat", "Poli mais ferme, sans y passer une heure.", "Aide-moi à répondre à ce message de façon polie mais ferme : [colle le message]. Propose deux versions : une douce et une plus directe.", "vite"],
    ["travail", "Parler devant du monde", "Structurer ce que tu vas dire et gérer le stress.", "Je dois présenter [sujet] devant [qui] pendant [durée]. Aide-moi à structurer ce que je vais dire, et donne-moi 5 astuces pour gérer le stress.", "moyen"],
    ["travail", "Une lettre de motivation qui sonne vrai", "Courte, précise, pas copiée-collée.", "Aide-moi à écrire une lettre de motivation pour [poste] chez [entreprise]. Mes points forts : [qualités, expériences]. Pose-moi d'abord des questions, puis écris une lettre courte et naturelle.", "moyen"],
    ["travail", "Décrocher un stage ou une alternance", "Un plan d'action sur deux semaines.", "Je cherche [un stage, une alternance] dans [domaine] près de [ville]. Fais-moi un plan d'action sur 2 semaines : où chercher, comment contacter les entreprises, et un modèle de message.", "long", "", "jeune"],

    // Organisation
    ["orga", "Arrêter de tout repousser", "Comprendre pourquoi, et une méthode qui marche pour toi.", "Je repousse souvent [tâche]. Pose-moi des questions pour comprendre pourquoi, puis propose 3 techniques simples à tester dès aujourd'hui.", "vite"],
    ["orga", "Une semaine sous contrôle", "Tout ce que tu as à faire, rangé et priorisé.", "Voici tout ce que j'ai à faire cette semaine : [liste]. Classe par priorité et fais-moi un planning réaliste jour par jour, avec des pauses.", "moyen"],
    ["orga", "Lâcher un peu ton téléphone", "Sans tout supprimer.", "Je passe environ [durée] par jour sur mon téléphone, surtout sur [applis]. Propose-moi un plan sur 2 semaines pour réduire, avec des règles simples.", "long"],
    ["orga", "Une routine du matin qui te va", "Commencer la journée moins pressé.", "Crée-moi une routine du matin de [durée] minutes. Je me lève à [heure] et je dois partir à [heure]. Je veux être plus en forme et moins pressé.", "vite"],
    ["orga", "La checklist d'un gros événement", "Déménagement, voyage, fête : rien d'oublié.", "Fais-moi une checklist complète, dans l'ordre, pour préparer [déménagement, voyage, fête…] prévu le [date].", "vite"],
    ["orga", "Les démarches sans galère", "Étape par étape, avec les bons sites officiels.", "Explique-moi étape par étape comment [démarche : passer le permis, faire une carte d'identité…], quels documents prévoir et sur quel site officiel aller.", "vite"],
    ["orga", "Prendre une décision difficile", "Y voir clair quand tu hésites.", "J'hésite entre [option A] et [option B]. Pose-moi des questions, une par une, pour comprendre ce qui compte pour moi. Ensuite, fais un tableau des pour et des contre, et dis-moi ce que tu en retiens.", "moyen"],

    // Relations
    ["relations", "Préparer une conversation difficile", "Trouver les bons mots, et t'entraîner.", "Je dois parler à [personne] de [sujet] et j'appréhende. Aide-moi à préparer ce que je vais dire, puis joue cette personne pour que je m'entraîne.", "moyen"],
    ["relations", "Trouver le cadeau parfait", "Fini les idées bof.", "Aide-moi à trouver un cadeau pour [personne], qui aime [ses goûts]. Budget : [montant]. Propose 10 idées originales, de la plus simple à la plus marquante.", "vite"],
    ["relations", "Écrire un message qui compte", "Anniversaire, excuses, merci : sincère et pas cliché.", "Aide-moi à écrire un message pour [personne] pour [occasion]. Je veux que ce soit sincère et pas cliché. Voici ce qu'on a vécu ensemble : [souvenirs].", "vite"],
    ["relations", "Régler un conflit", "Voir la situation de l'autre côté.", "J'ai un conflit avec [personne] : [ce qui se passe]. Aide-moi à comprendre son point de vue, puis propose une façon de régler ça calmement.", "moyen"],
    ["relations", "Organiser une soirée", "Thème, menu, activités et budget.", "Organise une soirée pour [nombre] personnes avec [budget] €. Propose un thème, un menu, des activités et une liste de courses.", "moyen", "cuisine musique"],
    ["relations", "Être plus à l'aise avec les gens", "Un petit défi par jour, du plus facile au plus dur.", "Je suis plutôt timide quand [situation]. Propose-moi un petit défi par jour pendant 2 semaines pour être plus à l'aise, du plus facile au plus dur.", "long"],
    ["relations", "Rencontrer du monde dans une nouvelle ville", "Dix façons concrètes, des plus faciles aux plus ambitieuses.", "Je viens d'arriver à [ville] et je ne connais presque personne. J'aime {int}. Propose-moi 10 façons concrètes de rencontrer des gens, des plus faciles aux plus ambitieuses.", "moyen"],

    // Moral
    ["moral", "Faire le point quand ça ne va pas", "Poser les choses à plat, calmement.", "Je ne me sens pas très bien en ce moment. Pose-moi quelques questions, une par une, pour m'aider à y voir plus clair, et propose des petites choses qui pourraient m'aider. Si ça a l'air sérieux, dis-moi vers qui me tourner.", "moyen"],
    ["moral", "Se calmer en deux minutes", "Des techniques concrètes contre le stress.", "Je stresse à cause de [situation]. Donne-moi 3 techniques concrètes pour me calmer en 2 minutes, et explique pourquoi elles marchent.", "vite"],
    ["moral", "Prendre confiance en toi", "Trois semaines de petits défis.", "Propose-moi un programme de 3 semaines pour prendre confiance en moi, avec un petit défi par jour. Là où je manque le plus de confiance : [situation].", "long"],
    ["moral", "Retrouver la motivation", "Comprendre ce qui coince, et repartir.", "Je n'ai plus envie de [chose]. Pose-moi des questions pour comprendre pourquoi, puis aide-moi à trouver une raison et une toute petite étape pour repartir.", "moyen"],
    ["moral", "Finir la journée sur du positif", "Trois questions, deux minutes.", "Pose-moi 3 questions pour m'aider à voir ce qui s'est bien passé aujourd'hui. Fais-le comme une conversation, pas comme un questionnaire.", "vite"],

    // Culture
    ["culture", "Comprendre une actu", "Le contexte, les différents avis, ce qui reste flou.", "Explique-moi simplement [sujet d'actualité] : le contexte, ce que pensent les différents camps, et ce qui reste incertain. Dis-moi où vérifier.", "vite", "actu"],
    ["culture", "Une histoire vraie incroyable", "Racontée comme un bon documentaire.", "Raconte-moi une histoire vraie incroyable liée à {int}, comme un bon documentaire. Termine par 3 sources où je peux vérifier.", "vite", "histoire sciences nature"],
    ["culture", "Cinq faits qui vont te surprendre", "Sur un sujet que tu aimes.", "Donne-moi 5 faits surprenants sur {int}, et dis-moi comment vérifier chacun.", "vite"],
    ["culture", "Comprendre comment ça marche", "Internet, un moteur, un avion, ton téléphone…", "Explique-moi comment fonctionne [chose] avec une comparaison de la vie de tous les jours, puis pose-moi une question pour voir si j'ai compris.", "vite", "tech sciences auto"],
    ["culture", "Des films, séries ou livres pour toi", "Dans l'esprit de ce que tu as aimé, sans spoiler.", "J'ai adoré [titre]. Recommande-moi 5 films, séries ou livres dans le même esprit, en expliquant pourquoi, sans spoiler.", "vite", "cinema lecture"],
    ["culture", "Devenir calé en un mois", "Dix minutes par jour sur le sujet de ton choix.", "Je veux devenir calé sur [sujet] en un mois, avec 10 minutes par jour. Fais-moi un programme jour par jour, avec une chose à lire, à regarder ou à faire.", "long"],
    ["culture", "Débattre pour de vrai", "L'IA défend l'avis contraire au tien.", "Sur la question « [sujet] », je pense que [mon avis]. Défends l'avis opposé avec tes meilleurs arguments, et ne cède que si les miens sont solides.", "moyen", "actu histoire"],
    ["culture", "Vérifier une info vue sur les réseaux", "Avant de la partager.", "J'ai vu passer cette info : « [info] ». Aide-moi à vérifier si elle est vraie : quelles questions me poser, quelles sources consulter, et quels signes montrent souvent qu'une info est fausse.", "vite", "actu"],
    ["culture", "Une visite qui a du sens", "Musée, monument, ville : les 5 choses à ne pas rater.", "Je vais visiter [musée, monument ou ville]. Prépare-moi une visite d'une heure avec les 5 choses à ne pas rater et une anecdote pour chacune. Dis-moi aussi ce que je dois vérifier avant d'y aller (horaires, prix).", "moyen", "art histoire voyage"],
    ["culture", "Découvrir un nouveau style de musique", "Son histoire en bref, et dix morceaux pour commencer.", "J'écoute surtout [artistes]. Fais-moi découvrir un style de musique que je ne connais sans doute pas : son histoire en quelques lignes et 10 morceaux pour commencer, du plus accessible au plus pointu.", "vite", "musique"],
    ["culture", "Comprendre une œuvre", "Un film, un livre, un tableau : ce qu'on rate souvent.", "Explique-moi [film, livre, tableau, album] : le contexte, ce que l'auteur a voulu dire, et les détails qu'on rate souvent. Préviens-moi avant de dévoiler la fin.", "vite", "cinema lecture art"],

    // Apprendre
    ["apprendre", "Parler une langue en discutant", "Dix minutes de conversation, corrigée à la fin.", "Discutons en [langue] pendant 10 minutes sur {int}. Adapte-toi à mon niveau et corrige mes erreurs à la fin.", "vite", "voyage"],
    ["apprendre", "Apprendre à coder", "Un premier mini-projet fini en une heure.", "Apprends-moi à coder en partant de zéro. Propose un premier mini-projet que je peux finir en une heure, et guide-moi étape par étape.", "long", "tech jeux"],
    ["apprendre", "Jouer de la musique", "Ton premier morceau en quatre semaines.", "Je veux apprendre [instrument]. Fais-moi un programme de 4 semaines, 20 minutes par jour, pour jouer mon premier morceau.", "long", "musique"],
    ["apprendre", "Maîtriser une appli", "Excel, Canva, CapCut… par la pratique.", "Je veux apprendre à utiliser [appli : Excel, Canva, CapCut…]. Propose 5 mini-projets du plus simple au plus avancé, et guide-moi sur le premier.", "moyen", "tech art"],
    ["apprendre", "Le code de la route", "Dix questions, avec l'explication quand tu te trompes.", "Entraîne-moi au code de la route : pose-moi 10 questions, une à la fois, et explique-moi la règle quand je me trompe.", "moyen", "auto", "jeune"],
    ["apprendre", "Comprendre n'importe quoi en 5 minutes", "En une phrase, puis en détail, puis avec un exemple.", "Explique-moi [sujet] en 5 minutes : d'abord en une phrase, puis en un paragraphe, puis avec un exemple concret.", "vite"],
    ["apprendre", "Un prof particulier, quand tu veux", "Il explique, puis vérifie que tu as compris.", "Explique-moi [sujet] simplement. Ensuite, pose-moi 3 questions pour vérifier que j'ai compris. Si je me trompe, réexplique d'une autre façon.", "vite"],
    ["apprendre", "Retenir pour de bon", "Des questions-réponses, et on revient sur ce que tu rates.", "Je veux retenir ceci : [colle ce que tu veux retenir]. Transforme-le en 15 questions-réponses courtes, puis interroge-moi une par une en revenant sur celles que je rate.", "moyen"],
    ["apprendre", "Les phrases utiles avant un voyage", "Les 30 plus utiles, avec la prononciation.", "Je pars en [pays] dans [durée]. Apprends-moi les 30 phrases les plus utiles en [langue], avec la prononciation écrite simplement, puis fais-moi réviser.", "moyen", "voyage"],
    ["apprendre", "Les bases de la cuisine", "Dix recettes à savoir faire, en un mois.", "Je ne sais presque pas cuisiner. Fais-moi un programme d'un mois pour apprendre 10 recettes de base, de la plus simple à la plus difficile, avec la liste de courses de chaque semaine.", "long", "cuisine"],
    ["apprendre", "Faire de belles photos avec ton téléphone", "Un conseil et un exercice par jour, pendant une semaine.", "Apprends-moi les bases de la photo avec mon téléphone : un conseil par jour pendant 7 jours, avec un petit exercice à faire à chaque fois. J'aime photographier [sujets].", "long", "art voyage nature"],
    ["apprendre", "Comprendre l'argent et l'économie", "Inflation, crédit, impôts : avec des exemples de la vie.", "Explique-moi simplement [notion : l'inflation, un crédit, les impôts…] avec un exemple de la vie de tous les jours, puis pose-moi 3 questions pour vérifier que j'ai compris.", "vite", "business actu"],

    // Créativité
    ["crea", "Créer ton propre jeu", "Même si tu n'as jamais codé.", "Aide-moi à créer un petit jeu jouable dans le navigateur, même si je n'ai jamais codé. Pose-moi d'abord 3 questions sur le jeu que j'imagine.", "long", "jeux tech"],
    ["crea", "Écrire une chanson", "On écrit ensemble, couplet par couplet.", "Aide-moi à écrire une chanson sur [thème], dans le style de [artiste]. On écrit ensemble : propose un refrain, puis je te dis ce que j'en pense.", "moyen", "musique"],
    ["crea", "Lancer ton compte ou ta chaîne", "Idées de vidéos, nom, rythme de publication.", "Je veux lancer un compte [TikTok, YouTube, Insta…] sur {int}. Propose 10 idées de vidéos, 5 noms de compte et un rythme de publication réaliste.", "long"],
    ["crea", "Un défi créatif par jour", "Dessin, photo, écriture : deux semaines d'idées.", "Donne-moi un défi créatif par jour pendant 2 semaines (dessin, photo, écriture…), du plus simple au plus ambitieux.", "long", "art"],
    ["crea", "Trouver un nom qui claque", "Pour un projet, un compte, une marque.", "Trouve 15 noms pour [projet], courts et faciles à retenir. Puis dis-moi tes 3 préférés et pourquoi.", "vite", "business"],
    ["crea", "Créer un look", "Une garde-robe qui va ensemble, à ton budget.", "Mon style : [décris-le]. Budget : [montant]. Aide-moi à composer une garde-robe de 15 pièces qui vont toutes ensemble.", "moyen", "mode"],
    ["crea", "Écrire une histoire à deux", "Tu écris, l'IA te guide et te fait des retours.", "Aide-moi à écrire une nouvelle sur {int}. Propose 3 idées de départ, puis on l'écrit ensemble : tu me poses des questions, j'écris un paragraphe, tu me fais un retour honnête.", "long", "lecture cinema"],

    // Projets
    ["projets", "Transformer une idée en projet", "Les étapes, le temps, l'argent, et quoi faire aujourd'hui.", "J'ai une idée : [idée]. Aide-moi à en faire un projet concret : les étapes, le temps et l'argent nécessaires, et la première chose à faire aujourd'hui.", "long", "business"],
    ["projets", "Tester ton idée avant de te lancer", "L'IA joue l'avocat du diable.", "Joue l'avocat du diable sur mon idée : [idée]. Trouve les 5 plus gros problèmes, et comment les éviter.", "moyen", "business"],
    ["projets", "Le pitch en 60 secondes", "Face à un investisseur pressé et sceptique.", "Joue un investisseur pressé et sceptique. Je vais te présenter mon projet : [projet]. Pose-moi les questions difficiles une par une, puis aide-moi à réécrire mon pitch en 60 secondes.", "moyen", "business"],
    ["projets", "Créer ton site", "Simple, gratuit, étape par étape.", "Aide-moi à créer un site simple pour [projet], même si je débute. Explique chaque étape et dis-moi quels outils gratuits utiliser.", "long", "tech"],
    ["projets", "Monter un projet avec d'autres", "Un club, une collecte, un événement : les étapes.", "Je veux lancer [projet : un club, une collecte, un événement…]. Fais-moi la liste des étapes, de ce qu'il faut prévoir et des personnes à contacter, puis un planning sur un mois.", "long"],

    // Quotidien
    ["quotidien", "Cuisiner avec ce que tu as", "Trois recettes avec le contenu de ton frigo.", "J'ai dans mon frigo : [ingrédients]. Propose-moi 3 recettes faciles en moins de 30 minutes.", "vite", "cuisine"],
    ["quotidien", "Préparer un voyage", "Transport, logement, programme et budget.", "Prépare-moi un voyage de [nombre] jours à [destination] avec un budget de [montant] : transport, logement, programme jour par jour et astuces pour économiser.", "moyen", "voyage"],
    ["quotidien", "Réparer au lieu de racheter", "Trouver la panne, étape par étape.", "Mon [objet] a ce problème : [problème]. Aide-moi à trouver la cause et à le réparer moi-même, étape par étape. Dis-moi quand il vaut mieux appeler un pro.", "moyen", "auto tech"],
    ["quotidien", "Choisir le bon abonnement", "Forfait, box, streaming : sans te faire avoir.", "Compare ces offres pour moi : [offres]. Mon usage : [comment je l'utilise]. Laquelle est la plus intéressante sur un an ?", "vite"],
    ["quotidien", "Un chez-toi rangé, sans y passer des heures", "Quinze minutes par jour, partagées.", "Fais-moi un planning de ménage de 15 minutes par jour pour [taille du logement], partagé entre [nombre] personnes.", "vite"],
    ["quotidien", "Prendre soin d'un animal", "Les bons gestes, selon l'espèce.", "J'ai [animal]. Quels sont les bons gestes au quotidien, les erreurs fréquentes, et les signes qui doivent m'inquiéter ?", "vite", "nature"],
    ["quotidien", "Comprendre un courrier compliqué", "Ce qu'on te demande, et avant quand.", "Explique-moi simplement ce courrier : [colle le texte en retirant ton nom, ton adresse et tes numéros]. Qu'est-ce qu'on me demande, avant quelle date, et qu'est-ce que je dois faire ?", "vite"],
    ["quotidien", "Faire pousser quelque chose", "Même sur un rebord de fenêtre.", "J'ai [un balcon, un jardin, un rebord de fenêtre] et je n'y connais rien. Que puis-je faire pousser facilement en [mois], et comment m'en occuper semaine par semaine ?", "moyen", "nature cuisine"],

    // Fun
    ["fun", "L'aventure dont tu es le héros", "Une histoire où tu choisis la suite.", "Lance une histoire interactive dont je suis le héros, dans un univers lié à {int}. À chaque étape, propose-moi 3 choix.", "vite", "jeux lecture cinema"],
    ["fun", "Le jeu des 20 questions", "L'IA doit deviner à quoi tu penses.", "Je pense à quelque chose lié à {int}. Devine ce que c'est en me posant des questions auxquelles je réponds par oui ou non, 20 au maximum.", "vite"],
    ["fun", "Un quiz sur ce qui te passionne", "Une question à la fois, et ton score à la fin.", "Fais-moi un quiz de 10 questions sur {int}, une question à la fois. Attends ma réponse, explique quand je me trompe, et donne-moi mon score à la fin.", "vite"],
    ["fun", "Des défis entre potes", "Pour le week-end, sans dépenser un euro.", "Invente 5 défis drôles à faire entre amis ce week-end, sans dépenser d'argent.", "vite"],
    ["fun", "Ton perso de jeu vidéo", "Toi, version héros.", "Crée un personnage de jeu vidéo basé sur moi. Je suis [3 traits de caractère]. Donne-lui des compétences, un équipement et une histoire.", "vite", "jeux"],
    ["fun", "Et si l'histoire avait changé ?", "Imaginer la suite, en séparant le vrai de l'inventé.", "Et si [événement historique] s'était passé autrement ? Imagine la suite, en séparant bien les faits réels et la fiction.", "vite", "histoire"],
    ["fun", "Analyser un match", "Forme, points forts, avis argumenté.", "Analyse le prochain match de [équipe] : forme du moment, points forts, points faibles. Donne ton avis, en précisant que c'est juste pour le plaisir.", "vite", "sport"],
    ["fun", "Une murder party entre amis", "Un rôle et des indices pour chacun.", "Crée une enquête policière à jouer à [nombre] amis : un personnage et des indices pour chacun, et la solution à part, rien que pour moi.", "moyen", "cinema lecture jeux"],
    ["fun", "Un escape game dans la discussion", "Tu décris ce que tu fais, l'IA réagit.", "Fais-moi jouer à un escape game en texte : décris la pièce, je te dis ce que je fais, et donne-moi un indice seulement si je bloque.", "vite", "jeux"],
    ["fun", "Ton week-end idéal", "Selon ta ville, ton budget et ton humeur.", "Propose-moi un week-end sympa à [ville ou région] avec [budget] €, pour quelqu'un qui aime {int}. Une activité par demi-journée, et une idée de secours s'il pleut.", "moyen", "voyage"],
  ];

  const TIPS = {
    jamais: [
      ["Parle-lui comme à quelqu'un", "Pas besoin de mots-clés. Écris des phrases normales, comme dans un message."],
      ["Remplis les trous", "Les passages soulignés, c'est à toi de les compléter : plus c'est précis, meilleure est la réponse."],
      ["Si la réponse ne va pas, dis-le", "« Plus simple », « plus court », « autre idée » : elle recommence sans problème."]
    ],
    parfois: [
      ["Donne du contexte", "Ton âge, ta situation, ce que tu as déjà essayé : ça change tout."],
      ["Demande plusieurs versions", "« Propose trois versions différentes », puis garde la meilleure."],
      ["Continue la conversation", "Une première réponse, c'est un point de départ. Pose des questions, demande des précisions."]
    ],
    souvent: [
      ["Donne-lui un rôle", "« Tu es un coach, un recruteur, un chef cuisinier… » : le ton et le niveau changent."],
      ["Fais-la se relire", "« Critique ta réponse et améliore-la » : la deuxième version est souvent meilleure."],
      ["Demande ce qui est sûr", "« Dis-moi ce dont tu es sûr et ce qui reste à vérifier. » Utile pour repérer les erreurs."]
    ]
  };

  /* ---------- Méthode ---------- */
  const FORMULA = [
    ["Rôle", "Qui doit répondre ?", "Tu es un coach sportif bienveillant."],
    ["Contexte", "Qui tu es, où tu en es.", "Je débute : je cours 10 minutes sans m'arrêter."],
    ["Objectif", "Ce que tu veux obtenir.", "Courir 5 km dans deux mois."],
    ["Déroulé", "Comment l'IA doit s'y prendre.", "Pose-moi 3 questions, puis propose un programme."],
    ["Format", "La forme de la réponse.", "Un tableau, semaine par semaine."]
  ];
  const RULES = [
    ["Vérifie ce qui compte", "Une IA peut affirmer une erreur avec assurance, surtout sur les chiffres, les dates, les lois et les sources. Pour tout ce qui a des conséquences, vérifie ailleurs."],
    ["Garde tes données pour toi", "Ne donne jamais de mot de passe, de numéro de carte, d'adresse précise ou d'informations très personnelles sur toi ou sur d'autres."],
    ["Elle t'aide, elle ne décide pas pour toi", "Sers-toi d'elle pour réfléchir, comparer et préparer tes questions, mais garde le dernier mot. Ce que tu comprends par toi-même, tu sauras le refaire."],
    ["Santé, droit, argent : prudence", "Elle peut t'aider à comprendre et à préparer tes questions, mais elle ne remplace pas un médecin, un avocat ou un conseiller."]
  ];

  /* ---------- Analyseur ---------- */
  const CRITERIA = [
    ["role", "Rôle", /(tu es |agis comme|agis en|en tant que|joue le rôle|joue un|joue une|imagine que tu es|comporte-toi|mets-toi à la place)/i, "Dis à l'IA qui elle doit être : un prof, un recruteur, un coach…", "Tu es [rôle, par exemple un professeur patient et exigeant]."],
    ["ctx", "Contexte", /(je suis |j'ai |je travaille|je fais |je dois|je prépare|mon |ma |mes |niveau|je débute|en terminale|en seconde|en première|au lycée|au collège)/i, "Explique ta situation : qui tu es, où tu en es, ce qui bloque.", "Contexte : je suis [ta situation]. [Où tu en es, ce qui bloque]."],
    ["goal", "Objectif", /(je veux|je voudrais|j'aimerais|objectif|mon but|afin de|pour que|j'ai besoin|aide-moi à|le résultat)/i, "Dis précisément le résultat que tu veux obtenir.", "Mon objectif : [le résultat précis que tu veux]."],
    ["steps", "Déroulé", /(d'abord|ensuite|puis |étape|une par une|une à la fois|un à la fois|pose-moi|avant de|commence par|attends ma|guide-moi)/i, "Indique comment l'IA doit s'y prendre, et dans quel ordre.", "Avant de répondre, pose-moi tes questions une par une. Ensuite, [comment procéder]."],
    ["format", "Format", /(liste|tableau|lignes|ligne |mots|paragraphe|court|bref|brève|détaillé|ton |style|format|résum|points|exemple|plan |sans jargon|simple)/i, "Précise la forme de la réponse : longueur, liste, tableau, ton.", "Format : [liste, tableau, 10 lignes maximum, ton direct…]."]
  ];
  const SENSITIVE = [
    [/[\w.+-]+@[\w-]+\.[\w.]+/, "une adresse e-mail"],
    [/(\+33|0)\s?[1-9]([\s.-]?\d{2}){4}/, "un numéro de téléphone"],
    [/\b(?:\d[ -]?){13,19}\b/, "ce qui ressemble à un numéro de carte"],
    [/mot de passe|password|mdp\s*:/i, "un mot de passe"],
    [/\b[12]\s?\d{2}\s?\d{2}\s?\d{2}\s?\d{3}\s?\d{3}\s?\d{2}\b/, "ce qui ressemble à un numéro de sécurité sociale"]
  ];
  const SAMPLES = [
    "trouve moi un cadeau",
    "fais moi un cv",
    "donne moi des idées de business",
    "Tu es un recruteur. Je suis vendeur depuis 3 ans et je vise un poste de responsable de magasin. Je veux un CV d'une page qui donne envie. Pose-moi d'abord tes questions une par une, puis propose une version courte, sans jargon."
  ];

  return { AGES, AREAS, INTERESTS, TIMES, LEVELS, IDEAS, FORMULA, TIPS, RULES, CRITERIA, SENSITIVE, SAMPLES };
})();
