/* Déclic : contenu. Les passages entre [crochets] deviennent des champs à remplir. */
window.DECLIC = (function () {
  "use strict";

  /* ---------- Questionnaire : tronc commun ---------- */
  const SITUATIONS = [
    ["etudes", "En études", "Ou en formation", "Je fais des études"],
    ["salarie", "Salarié·e", "", "J'ai un emploi salarié"],
    ["indep", "À mon compte", "Indépendant·e, entrepreneur·e, freelance", "Je travaille à mon compte"],
    ["recherche", "En recherche", "D'emploi, de formation, de voie", "Je suis en recherche d'emploi ou de formation"],
    ["autre", "Autre situation", "", ""]
  ];

  const GOALS = [
    ["projet", "Lancer ou faire avancer un projet", "Jeu, site, chaîne, business, événement"],
    ["emploi", "Trouver un stage, un job, une alternance", "Cibler, candidater, passer l'entretien"],
    ["decider", "Prendre une décision", "Orientation, achat, choix pro ou perso"],
    ["ecrire", "Écrire quelque chose", "Mail, lettre, discours, post, texte"],
    ["organiser", "Mieux m'organiser", "Priorités, procrastination, rythme"],
    ["argent", "Gérer mon argent", "Budget, épargne, petits revenus"],
    ["competence", "Apprendre une compétence", "Langue, code, instrument, logiciel…"],
    ["explorer", "Explorer, me cultiver, me divertir", "Sans objectif précis"]
  ];

  const INTERESTS = [
    ["sport", "Sport", "le sport"], ["jeux", "Jeux vidéo", "les jeux vidéo"], ["musique", "Musique", "la musique"],
    ["cinema", "Cinéma et séries", "le cinéma et les séries"], ["mode", "Mode", "la mode"], ["cuisine", "Cuisine", "la cuisine"],
    ["auto", "Voitures et mécanique", "les voitures"], ["tech", "Tech et informatique", "la tech"], ["business", "Business", "le business"],
    ["sciences", "Sciences", "les sciences"], ["histoire", "Histoire", "l'histoire"], ["art", "Art et design", "l'art et le design"],
    ["nature", "Nature et animaux", "la nature"], ["voyage", "Voyages", "les voyages"], ["lecture", "Lecture", "la lecture"], ["actu", "Actualité et société", "l'actualité"]
  ];

  const TIMES = [
    ["10", "Une dizaine de minutes", "Une question rapide", "J'ai une dizaine de minutes devant moi.", "10 minutes"],
    ["60", "Une heure environ", "Une vraie séance de travail", "J'ai environ une heure devant moi.", "45 minutes"],
    ["long", "Plusieurs semaines", "Un suivi dans la durée", "Je veux un suivi sur plusieurs semaines, à raison de quelques séances par semaine.", "30 minutes"]
  ];
  const LEVELS = [
    ["jamais", "Jamais ou presque", "Je ne sais pas trop comment m'y prendre"],
    ["parfois", "De temps en temps", "Pour des questions simples"],
    ["souvent", "Régulièrement", "Je veux aller plus loin"]
  ];
  const STYLES = [
    ["pedago", "Pédagogue", "Des explications simples, avec des exemples", "Explique simplement, avec des exemples, et vérifie que je suis avant d'avancer."],
    ["direct", "Direct", "L'essentiel, sans détour", "Va droit au but : pas d'introduction ni de résumé inutile."],
    ["exigeant", "Exigeant", "Qu'on me pousse et qu'on me corrige", "Sois exigeant : signale mes erreurs franchement et pousse-moi à faire mieux."],
    ["detendu", "Détendu", "Un ton de conversation", "Garde un ton détendu, comme une conversation, sans perdre en précision."]
  ];

  /* ---------- Questions qui dépendent de l'objectif ---------- */
  const FOLLOW = {
    projet: [
      { id: "p_type", type: "one", q: "Quel genre de projet ?", opts: [["jeu", "Un jeu ou une application"], ["site", "Un site web"], ["contenu", "Une chaîne, un compte, des vidéos"], ["business", "Une activité qui rapporte de l'argent"], ["event", "Un événement", "Soirée, tournoi, voyage, association"], ["crea", "Une création", "Livre, musique, BD, film"]] },
      { id: "p_av", type: "one", q: "Tu en es où ?", opts: [["envie", "J'ai juste envie de faire quelque chose"], ["idee", "J'ai une idée précise"], ["commence", "J'ai déjà commencé"], ["bloque", "Je bloque"]] },
      { id: "p_desc", type: "area", opt: 1, q: "Décris ton projet en une ou deux phrases.", hint: "Facultatif, mais ça change tout dans la qualité des réponses.", ph: "Ex. : un jeu de course en 3D jouable dans le navigateur" }
    ],
    emploi: [
      { id: "e_cible", type: "one", q: "Tu cherches quoi ?", opts: [["stage", "Un stage", "", "un stage"], ["job", "Un job étudiant ou d'été", "", "un job étudiant"], ["alt", "Une alternance", "", "une alternance"], ["emploi", "Un emploi", "", "un emploi"], ["changer", "Une reconversion", "Changer de poste ou de métier", "une reconversion"]] },
      { id: "e_etape", type: "one", q: "Où est-ce que ça coince ?", opts: [["viser", "Je ne sais pas quoi viser"], ["cv", "Le CV et la lettre de motivation"], ["offres", "Trouver des offres ou des contacts"], ["entretien", "Préparer les entretiens"]] },
      { id: "e_sect", type: "text", opt: 1, q: "Dans quel domaine ?", hint: "Facultatif.", ph: "Ex. : comptabilité", sugg: ["Commerce", "Comptabilité", "Marketing", "Communication", "Restauration", "Logistique", "Informatique", "Santé", "Banque", "Ressources humaines"] }
    ],
    decider: [
      { id: "d_type", type: "one", q: "C'est quel genre de décision ?", opts: [["orient", "Orientation, reconversion"], ["pro", "Travail, carrière"], ["achat", "Un achat important"], ["perso", "Vie personnelle"]] },
      { id: "d_desc", type: "area", q: "Résume le choix en une phrase.", hint: "Les options entre lesquelles tu hésites.", ph: "Ex. : accepter ce nouveau job ou rester où je suis ?" },
      { id: "d_blo", type: "one", q: "Qu'est-ce qui rend le choix difficile ?", opts: [["infos", "Il me manque des informations"], ["options", "Il y a trop d'options"], ["peur", "J'ai peur de me tromper"], ["avis", "Les avis autour de moi se contredisent"]] }
    ],
    ecrire: [
      { id: "w_type", type: "one", q: "Tu dois écrire quoi ?", opts: [["mail", "Un mail ou un message important", "", "un mail important"], ["cv", "Un CV ou une lettre de motivation", "", "une lettre de motivation"], ["oral", "Un discours ou une présentation", "", "un discours"], ["crea", "Un texte créatif", "Nouvelle, chanson, scénario", "un texte créatif"], ["reseau", "Un post pour les réseaux", "", "un post pour les réseaux sociaux"]] },
      { id: "w_bes", type: "one", q: "Tu as besoin de quoi ?", opts: [["zero", "Partir d'une page blanche"], ["ameliorer", "Améliorer un texte que j'ai écrit"], ["corriger", "Corriger les fautes"], ["court", "Raccourcir, rendre plus clair"]] }
    ],
    organiser: [
      { id: "o_pb", type: "one", q: "Qu'est-ce qui te pose problème ?", opts: [["trop", "J'ai trop de choses à faire"], ["procra", "Je repousse tout au lendemain"], ["routine", "Je n'ai pas de rythme régulier"], ["tel", "Mon téléphone me prend trop de temps"], ["equilibre", "Je n'arrive pas à tout concilier", "Travail, vie perso, sport…"]] },
      { id: "o_hor", type: "one", q: "Sur quelle période ?", opts: [["jour", "Aujourd'hui", "", "aujourd'hui"], ["semaine", "Cette semaine", "", "cette semaine"], ["mois", "Les prochains mois", "", "les prochains mois"]] }
    ],
    argent: [
      { id: "m_bes", type: "one", q: "De quoi as-tu besoin ?", opts: [["budget", "Faire un budget"], ["epargne", "Économiser pour un objectif"], ["gagner", "Gagner un peu d'argent"], ["comprendre", "Comprendre la banque, l'épargne, les impôts"]] },
      { id: "m_obj", type: "text", opt: 1, q: "Un montant ou un objectif en tête ?", hint: "Facultatif.", ph: "Ex. : 800 € pour le permis d'ici juin" }
    ],
    competence: [
      { id: "k_quoi", type: "text", q: "Quelle compétence ?", ph: "Ex. : le montage vidéo", sugg: ["Programmation", "Anglais", "Espagnol", "Excel", "Montage vidéo", "Dessin", "Guitare", "Piano", "Photographie", "Prise de parole", "Cuisine"] },
      { id: "k_niv", type: "one", q: "Ton niveau actuel ?", opts: [["deb", "Je pars de zéro", "", "je pars de zéro"], ["inter", "Je me débrouille", "", "je me débrouille déjà un peu"], ["avance", "J'ai déjà un bon niveau", "", "j'ai déjà un bon niveau"]] }
    ],
    explorer: [
      { id: "x_mode", type: "one", q: "Tu as envie de quoi ?", opts: [["decouvrir", "Découvrir des choses étonnantes"], ["jouer", "Jouer, me divertir"], ["creer", "Créer quelque chose pour le plaisir"], ["debattre", "Réfléchir, débattre"]] }
    ]
  };

  /* ---------- Rôles, déroulés et plans ---------- */
  const ROLE = {
    projet: c => "Tu es " + ({ jeu: "un développeur de jeux expérimenté, habitué à accompagner des débutants", site: "un développeur web qui sait expliquer simplement", contenu: "un créateur de contenu qui connaît bien les réseaux sociaux", business: "un entrepreneur qui a lancé plusieurs petites activités", event: "un organisateur d'événements méthodique", crea: "un directeur artistique bienveillant mais franc" }[c.a.p_type] || "un chef de projet expérimenté") + ".",
    emploi: () => "Tu es un conseiller en recrutement qui a lu des milliers de candidatures. Tes conseils sont francs et concrets.",
    decider: () => "Tu es un conseiller neutre et méthodique. Tu ne décides pas à ma place : tu m'aides à y voir clair.",
    ecrire: c => "Tu es " + ({ oral: "un coach en prise de parole", crea: "un éditeur littéraire", reseau: "un community manager", cv: "un recruteur" }[c.a.w_type] || "un éditeur exigeant") + ", et tu respectes mon style.",
    organiser: () => "Tu es un coach en organisation pragmatique. Tu proposes des solutions simples à appliquer tout de suite, pas des théories.",
    argent: () => "Tu es un conseiller financier pédagogue. Tu expliques sans jargon et tu me préviens quand une question mérite l'avis d'un professionnel.",
    competence: () => "Tu es un formateur expérimenté dans ce domaine, habitué à faire progresser des gens en peu de temps.",
    explorer: () => "Tu es un guide curieux et cultivé, capable de rendre n'importe quel sujet passionnant."
  };

  const CONTEXT = {
    projet: c => ({ envie: "J'ai envie de lancer un projet", idee: "J'ai une idée précise de projet", commence: "J'ai déjà commencé un projet", bloque: "Je bloque sur un projet" }[c.a.p_av] || "J'ai un projet") + " : " + (c.a.p_desc ? c.a.p_desc.replace(/\.$/, "") : ({ jeu: "un jeu ou une application", site: "un site web", contenu: "une chaîne ou un compte de contenu", business: "une activité qui rapporte de l'argent", event: "un événement", crea: "une création artistique" }[c.a.p_type] || "à préciser")) + ".",
    emploi: c => `Je cherche ${c.cible || "un poste"}${c.a.e_sect ? " dans le domaine suivant : " + c.a.e_sect : ""}. ` + ({ viser: "Je ne sais pas encore quoi viser.", cv: "J'ai besoin d'aide pour mon CV et ma lettre.", offres: "J'ai du mal à trouver des offres et des contacts.", entretien: "Je veux préparer mes entretiens." }[c.a.e_etape] || ""),
    decider: c => `Je dois prendre une décision : « ${(c.a.d_desc || "à préciser").trim().replace(/\.$/, "")} ». ` + ({ infos: "Il me manque des informations.", options: "Il y a trop d'options.", peur: "J'ai peur de me tromper.", avis: "Les avis autour de moi se contredisent." }[c.a.d_blo] || ""),
    ecrire: c => `Je dois écrire ${c.wtype || "un texte"}. ` + ({ zero: "Je pars d'une page blanche.", ameliorer: "J'ai déjà une version à améliorer.", corriger: "J'ai un texte à corriger.", court: "J'ai un texte trop long ou pas assez clair." }[c.a.w_bes] || ""),
    organiser: c => ({ trop: "J'ai trop de choses à faire et je ne sais pas par où commencer.", procra: "Je repousse tout au lendemain.", routine: "Je n'ai pas de rythme régulier.", tel: "Mon téléphone me prend trop de temps.", equilibre: "Je n'arrive pas à tout concilier." }[c.a.o_pb] || "") + (c.hor ? ` Je veux m'organiser pour ${c.hor}.` : ""),
    argent: c => ({ budget: "Je veux faire un budget.", epargne: "Je veux économiser pour un objectif.", gagner: "Je veux gagner un peu d'argent.", comprendre: "Je veux comprendre comment fonctionnent la banque, l'épargne et les impôts." }[c.a.m_bes] || "") + (c.a.m_obj ? ` Mon objectif : ${c.a.m_obj.replace(/\.$/, "")}.` : ""),
    competence: c => `Ce que je veux apprendre : ${c.a.k_quoi || "une compétence"}. Pour l'instant, ${c.kniv || "je débute"}.`,
    explorer: c => ({ decouvrir: "J'ai envie de découvrir des choses étonnantes.", jouer: "J'ai envie de jouer et de me divertir.", creer: "J'ai envie de créer quelque chose pour le plaisir.", debattre: "J'ai envie de réfléchir et de débattre." }[c.a.x_mode] || "")
  };

  const GOAL_TXT = {
    projet: () => "Avancer concrètement sur ce projet, avec des étapes claires.",
    emploi: c => `Décrocher ${c.cible || "un poste"}.`,
    decider: () => "Prendre une décision en connaissance de cause, et sans regret.",
    ecrire: () => "Obtenir un texte clair, efficace, qui me ressemble.",
    organiser: () => "Avoir un plan réaliste et m'y tenir.",
    argent: () => "Avoir les idées claires et un plan concret.",
    competence: () => "Progresser vraiment, avec des résultats visibles.",
    explorer: () => "Passer un bon moment et apprendre quelque chose."
  };

  const STEPS = {
    projet: c => ({
      envie: "Pose-moi des questions sur mes goûts, mon temps et mes moyens, puis propose 5 idées de projets réalisables, de la plus simple à la plus ambitieuse.",
      idee: "Challenge mon idée : points forts, risques, ce qui existe déjà. Propose ensuite un plan en étapes, avec une première action pour aujourd'hui.",
      commence: "Demande-moi où j'en suis exactement, puis aide-moi à choisir les prochaines étapes et à les classer par priorité.",
      bloque: "Pose-moi des questions pour comprendre ce qui bloque, puis propose 3 façons différentes de débloquer la situation."
    }[c.a.p_av] || "Aide-moi à définir les prochaines étapes."),
    emploi: c => ({
      viser: "Pose-moi des questions sur ce que j'aime, ce que je sais faire et mes contraintes, puis propose 5 pistes de postes ou d'entreprises à viser, en expliquant comment vérifier chacune.",
      cv: "Pose-moi des questions une par une sur mon parcours, puis rédige un CV d'une page et une lettre adaptée. Je te dirai ce qui ne me ressemble pas.",
      offres: "Propose une stratégie de recherche sur deux semaines : où chercher, qui contacter, et un modèle de candidature spontanée.",
      entretien: "Fais-moi passer un entretien : pose les questions une par une, attends mes réponses, puis donne-moi un retour honnête avec des pistes d'amélioration."
    }[c.a.e_etape] || "Aide-moi à avancer étape par étape."),
    decider: c => ({
      infos: "Liste les informations qui me manquent pour décider, et où les trouver de façon fiable.",
      options: "Aide-moi à fixer 4 ou 5 critères qui comptent vraiment pour moi, puis à éliminer les options une par une.",
      peur: "Aide-moi à évaluer ce que je risque vraiment avec chaque option, et ce qui serait réversible ou non.",
      avis: "Aide-moi à séparer ce que je veux, moi, de ce que les autres attendent de moi."
    }[c.a.d_blo] || "") + " Ne donne pas ton avis tant que tu ne m'as pas posé tes questions.",
    ecrire: c => ({
      zero: "Pose-moi d'abord des questions sur le destinataire, le but et le ton. Propose ensuite un plan, puis une première version.",
      ameliorer: "Je vais te coller mon texte. Garde mon style, mais rends-le plus clair et plus percutant, puis explique tes principales modifications.",
      corriger: "Je vais te coller mon texte. Corrige les fautes sans changer le style, puis liste mes 3 erreurs les plus fréquentes avec la règle à retenir.",
      court: "Je vais te coller mon texte. Réduis-le de moitié sans perdre l'essentiel, puis propose une version encore plus courte."
    }[c.a.w_bes] || ""),
    organiser: c => ({
      trop: "Aide-moi à lister tout ce que j'ai à faire, à choisir les priorités, puis à faire un planning réaliste.",
      procra: "Pose-moi des questions pour comprendre pourquoi je repousse, puis propose 3 techniques adaptées à mon cas, à tester dès aujourd'hui.",
      routine: "Aide-moi à construire une routine simple, que je peux tenir même les mauvais jours.",
      tel: "Aide-moi à comprendre quand et pourquoi je prends mon téléphone, puis propose des règles concrètes, sans tout supprimer.",
      equilibre: "Aide-moi à faire le point sur ce qui compte pour moi, puis à répartir mon temps de façon réaliste."
    }[c.a.o_pb] || ""),
    argent: c => ({
      budget: "Pose-moi des questions sur mes rentrées d'argent et mes dépenses, puis construis un budget mensuel simple.",
      epargne: "Pose-moi des questions sur ma situation, puis propose un plan d'épargne réaliste, avec un montant à mettre de côté chaque mois.",
      gagner: "Propose des moyens réalistes et légaux de gagner de l'argent dans ma situation, en tenant compte de mon âge et de mon temps disponible.",
      comprendre: "Explique-moi les bases, une notion à la fois, avec des exemples chiffrés simples. Vérifie que j'ai compris avant de continuer."
    }[c.a.m_bes] || ""),
    competence: () => "Évalue d'abord mon niveau, puis propose un programme progressif. Fais-moi beaucoup pratiquer et explique peu à la fois.",
    explorer: c => ({
      decouvrir: "Pose-moi 3 questions sur mes goûts, puis propose des sujets surprenants. Raconte celui que je choisis comme un bon documentaire.",
      jouer: "Propose 3 jeux qu'on peut faire ensemble par écrit (quiz, énigmes, histoire interactive), puis lance celui que je choisis.",
      creer: "Propose 5 idées de créations rapides adaptées à mes goûts, puis accompagne-moi sur celle que je choisis.",
      debattre: "Propose une question de débat intéressante, défends une position et laisse-moi te contredire. Sois honnête sur les points où j'ai raison."
    }[c.a.x_mode] || "")
  };

  // Plan de conversation : [titre, prompt]
  const PLAN = {
    projet: c => [
      ["Clarifier", "Pose-moi 6 questions, une par une, pour bien comprendre mon projet : pour qui, pourquoi, avec quels moyens et en combien de temps."],
      ["Challenger", "Fais l'avocat du diable : quels sont les 5 plus gros risques de ce projet, et comment les réduire ?"],
      ["Découper", "Découpe le projet en étapes, chacune avec un résultat concret et une durée estimée. Commence par une version minimale que je peux finir vite."],
      ["Démarrer", "Guide-moi pas à pas sur la première étape. Attends que j'aie terminé chaque action avant de passer à la suivante."],
      ["Faire le point", "Voici où j'en suis : [ce que j'ai fait]. Qu'est-ce qui marche, qu'est-ce qui doit changer, et quelle est la prochaine étape ?"]
    ],
    emploi: c => [
      ["Mes atouts", "Pose-moi 8 questions pour identifier mes points forts, y compris ceux que je ne vois pas : sport, associations, petits boulots, projets perso."],
      ["La cible", `À partir de mes atouts, propose les types de ${c.cibleCourt || "postes"} les plus adaptés, et explique ce que les recruteurs y attendent.`],
      ["Le CV", "Rédige un CV d'une page avec ce que je t'ai dit. Mets en avant des résultats concrets plutôt que des qualités vagues."],
      ["La candidature", "Écris un message de candidature court et personnalisé pour [entreprise], sans formules toutes faites."],
      ["L'entretien", "Joue le recruteur de [entreprise] et fais-moi passer un entretien de 10 questions. Note chaque réponse sur 5 et dis-moi comment l'améliorer."]
    ],
    decider: () => [
      ["Poser le problème", "Pose-moi des questions une par une pour comprendre ma situation et ce qui compte pour moi. Ne donne pas encore ton avis."],
      ["Les critères", "Propose une liste de critères pour comparer les options, puis demande-moi de les classer par importance."],
      ["Le tableau", "Fais un tableau qui compare les options selon mes critères. Distingue ce qui est certain de ce qui reste à vérifier."],
      ["Se projeter", "Pour chaque option, décris à quoi pourrait ressembler ma vie dans un an. Puis demande-moi lequel de ces scénarios me donne le plus envie, et pourquoi."],
      ["Vérifier", "Quelles sont les 3 informations à vérifier auprès de vraies personnes (professionnels, proches, gens passés par là) avant de décider ? Rédige les questions à leur poser."]
    ],
    ecrire: () => [
      ["Cadrer", "Avant d'écrire, pose-moi des questions sur le destinataire, l'objectif et le ton attendu."],
      ["Le plan", "Propose deux plans différents, avec l'idée principale de chaque partie. Je choisirai."],
      ["Le premier jet", "Rédige une première version à partir du plan choisi. Laisse entre crochets les endroits où il te manque une information."],
      ["La critique", "Relis ce texte comme le ferait son destinataire. Qu'est-ce qui est flou, trop long ou peu convaincant ?"],
      ["La version finale", "Intègre mes remarques : [mes remarques]. Donne la version finale, puis une variante plus courte."]
    ],
    organiser: c => [
      ["L'état des lieux", "Pose-moi des questions sur une journée type et sur tout ce que j'ai à faire, une à la fois."],
      ["Les priorités", "Classe mes tâches en trois groupes : important et urgent, important mais pas urgent, le reste. Dis-moi ce que je peux abandonner ou déléguer."],
      ["Le planning", `Fais-moi un planning réaliste pour ${c.hor || "la semaine"}, avec des pauses et une marge pour les imprévus.`],
      ["Le démarrage", "Quelle est la plus petite action que je peux faire dans les 5 prochaines minutes pour avancer ?"],
      ["Le bilan", "Voici comment ça s'est passé : [mon bilan]. Qu'est-ce qu'on garde, qu'est-ce qu'on ajuste ?"]
    ],
    argent: c => [
      ["La situation", "Pose-moi des questions sur mes rentrées d'argent et mes dépenses régulières, une à la fois."],
      ["Le budget", "Fais un budget mensuel clair à partir de mes réponses, avec ce qui reste à la fin du mois."],
      c.a.m_bes === "gagner"
        ? ["Les pistes", "Propose 8 moyens réalistes et légaux de gagner de l'argent dans ma situation. Pour chacun : ce que ça rapporte à peu près, le temps nécessaire, et les démarches à faire."]
        : ["Les marges", "Où sont mes marges de manœuvre ? Propose 5 économies réalistes, avec ce qu'elles rapportent sur un an."],
      ["Le plan", `Propose un plan pour atteindre mon objectif${c.a.m_obj ? " (" + c.a.m_obj.replace(/\.$/, "") + ")" : " : [mon objectif]"}, avec ce que je dois faire chaque mois.`],
      ["Les pièges", "Quelles erreurs et quelles arnaques guettent quelqu'un dans ma situation ? Comment les reconnaître ?"]
    ],
    competence: c => [
      ["Le niveau", "Évalue mon niveau actuel avec quelques questions ou un petit exercice pratique."],
      ["Le programme", `Construis un programme sur 4 semaines, avec des séances de ${c.dur} et un objectif concret à la fin de chaque semaine.`],
      ["La première séance", "Lance la première séance maintenant. Explique peu, fais-moi pratiquer beaucoup."],
      ["Les erreurs", "Quelles sont les erreurs classiques à mon niveau, et comment les repérer moi-même ?"],
      ["Les ressources", "Quels types de ressources gratuites utiliser en complément ? Explique comment juger si une ressource est fiable."]
    ],
    explorer: () => [
      ["Le point de départ", "Pose-moi 3 questions sur ce qui me passionne, puis propose 5 sujets surprenants liés à mes goûts."],
      ["L'exploration", "Raconte-moi le sujet choisi comme un bon documentaire : une accroche, une histoire, des faits vérifiables."],
      ["Le quiz", "Fais-moi un quiz de 10 questions sur ce qu'on vient de voir, une question à la fois."],
      ["Le débat", "Défends une position surprenante sur ce sujet et laisse-moi te contredire."],
      ["Hors de l'écran", "Propose 3 façons d'aller plus loin sans écran : un livre, un lieu à visiter, une activité."]
    ]
  };

  /* ---------- Bibliothèque ---------- */
  const CATS = [
    ["projet", "Projets"], ["emploi", "Emploi et stages"], ["decider", "Décider"],
    ["ecrire", "Écrire"], ["organiser", "S'organiser"], ["argent", "Argent"], ["competence", "Apprendre"],
    ["explorer", "Curiosité"], ["sante", "Santé et sport"], ["quotidien", "Quotidien"], ["numerique", "Numérique"]
  ];
  const LIB = {
    projet: [
      "Propose 10 idées de projets autour de [passion], du plus simple au plus ambitieux, avec le temps nécessaire pour chacun.",
      "Mon idée : [idée]. Joue l'avocat du diable : quels sont les 5 plus gros problèmes, et comment les éviter ?",
      "Qu'est-ce qui existe déjà qui ressemble à [idée] ? Qu'est-ce qui pourrait rendre la mienne différente ?",
      "Aide-moi à créer un petit jeu jouable dans le navigateur sur le thème de [thème]. Commence par me poser des questions.",
      "Trouve 10 noms pour [projet], puis explique lesquels sont les plus faciles à retenir et pourquoi.",
      "Écris le script d'une vidéo de 45 secondes sur [sujet], avec une accroche forte dans les 3 premières secondes.",
      "Je veux lancer [projet] mais je ne sais pas par où commencer. Donne-moi les 5 premières étapes, la première faisable aujourd'hui.",
      "Fais le budget prévisionnel de [projet] : ce que ça coûte, ce que ça peut rapporter, et à partir de quand c'est rentable."
    ],
    emploi: [
      "Pose-moi des questions une par une sur mon parcours, puis rédige un CV d'une page pour [poste].",
      "Voici une offre : [colle l'offre]. Quelles compétences sont vraiment attendues, et comment les mettre en avant avec mon profil ?",
      "Écris une lettre de motivation pour [poste] chez [entreprise], à partir de ces infos sur moi : [points forts]. Ton naturel, pas trop formel.",
      "Joue le recruteur pour un poste de [poste]. Pose-moi les questions une par une, puis fais un bilan honnête de mes réponses.",
      "Quelles questions intelligentes poser à la fin d'un entretien pour [poste] ?",
      "Quels métiers pourraient me plaire si j'aime [ce que tu aimes] ? Pour chacun : formations, une journée type, et où vérifier ces infos.",
      "Rédige un message court pour demander un stage à [entreprise], que je peux envoyer par mail ou sur LinkedIn.",
      "Comment parler de [point faible ou trou dans le CV] en entretien, honnêtement mais sans me pénaliser ?"
    ],
    decider: [
      "J'hésite entre [option A] et [option B]. Pose-moi des questions pour clarifier ce qui compte pour moi, puis fais un tableau comparatif.",
      "Quels critères prendre en compte avant d'acheter [objet] ? Quelles questions poser au vendeur ?",
      "Aide-moi à réfléchir à mon orientation. J'aime [matières ou activités]. Pose-moi des questions avant de proposer des pistes.",
      "Pour ma décision [décision], imagine ma vie dans un an avec chaque option. Qu'est-ce qui serait réversible et qu'est-ce qui ne le serait pas ?",
      "Joue deux conseillers qui ne sont pas d'accord sur [décision]. Chacun défend une option avec ses meilleurs arguments.",
      "Quelles informations dois-je vérifier avant de choisir [formation ou offre] ? Où les trouver de façon fiable ?"
    ],
    ecrire: [
      "Relis ce texte, corrige les fautes, puis explique-moi mes 3 erreurs les plus fréquentes : [ton texte].",
      "Écris un mail à [destinataire] pour [objectif]. Propose une version formelle et une version plus directe.",
      "Rends ce texte plus clair et plus percutant, sans changer mon style : [ton texte].",
      "Écris une bio de 3 lignes pour mon profil [réseau social], qui donne envie de me suivre. Je fais : [ce que tu fais].",
      "Je dois présenter [sujet] en [durée] devant [public]. Propose une structure, une accroche et une conclusion qui marque.",
      "Résume ce texte en 5 lignes, puis en une seule phrase : [texte].",
      "Je dois répondre à ce message délicat : [message]. Aide-moi à formuler une réponse ferme mais respectueuse.",
      "Écris le début d'une nouvelle sur [thème]. Arrête-toi au moment le plus tendu et demande-moi la suite."
    ],
    organiser: [
      "Voici tout ce que j'ai à faire cette semaine : [liste]. Aide-moi à choisir les priorités et fais un planning réaliste.",
      "Je repousse toujours [tâche]. Pose-moi des questions pour comprendre pourquoi, puis propose 3 techniques adaptées.",
      "Crée une routine du matin et une du soir de 20 minutes chacune, adaptées à mes horaires : [horaires].",
      "Fais-moi une checklist complète pour préparer [événement, voyage ou rentrée].",
      "Explique la méthode Pomodoro et la matrice d'Eisenhower avec des exemples tirés de ma semaine : [ta semaine].",
      "Je passe [durée] par jour sur mon téléphone. Propose des règles concrètes pour réduire, sans tout supprimer.",
      "Aide-moi à préparer ma semaine en 10 minutes : pose-moi 5 questions, puis donne-moi mes 3 priorités."
    ],
    argent: [
      "Aide-moi à faire un budget mensuel. Mes rentrées : [montants]. Mes dépenses : [liste].",
      "Explique-moi les intérêts composés avec un exemple chiffré : [montant] placé pendant [durée].",
      "Je veux économiser [montant] pour [objectif] d'ici [date]. Fais-moi un plan réaliste.",
      "Explique-moi la différence entre un compte courant, un livret d'épargne et un placement, simplement.",
      "Mon idée de petite activité : [idée]. Calcule si elle peut être rentable : coûts, prix, nombre de ventes nécessaires.",
      "Quelles arnaques en ligne visent les gens de mon âge, et comment les reconnaître ?",
      "Explique-moi ma fiche de paie, ligne par ligne, avec des mots simples."
    ],
    competence: [
      "Construis-moi un programme de 30 jours pour apprendre [compétence], à raison de 20 minutes par jour.",
      "Apprends-moi à coder en partant de zéro : propose un premier mini-projet que je peux terminer en une heure.",
      "Parle avec moi en [langue] pendant 10 minutes sur [sujet], puis corrige mes erreurs à la fin.",
      "Quelles sont les 20 % de notions de [compétence] qui donnent 80 % des résultats ?",
      "Donne-moi un exercice de [compétence] à mon niveau, puis un plus difficile si je réussis.",
      "Explique-moi comment progresser en [compétence] quand on a peu de temps et pas d'argent."
    ],
    explorer: [
      "Raconte-moi 5 faits surprenants sur [sujet], et dis-moi comment vérifier chacun.",
      "Lance une histoire interactive dont je suis le héros, dans l'univers de [univers]. Propose 3 choix à chaque étape.",
      "Recommande-moi 5 films, livres ou albums si j'ai aimé [œuvre], en expliquant pourquoi, sans spoiler.",
      "Explique-moi [phénomène] avec une expérience simple que je peux faire chez moi.",
      "Jouons aux 20 questions : je pense à quelque chose lié à [thème], devine en posant des questions oui ou non.",
      "Et si [événement historique] s'était passé autrement ? Imagine la suite en séparant bien les faits et la fiction.",
      "Explique-moi comment une entreprise comme [marque] gagne de l'argent."
    ],
    sante: [
      "Propose un programme de sport de 20 minutes, sans matériel, pour mon niveau : [niveau].",
      "Donne-moi 7 idées de repas simples, pas chers et équilibrés, avec la liste de courses.",
      "Je stresse avant [événement]. Donne-moi des techniques concrètes pour me calmer en 2 minutes.",
      "Construis un programme de 6 semaines pour progresser en [sport], avec 3 séances par semaine.",
      "Pose-moi des questions sur mes habitudes de sommeil, puis propose 3 petits changements à tester. Précise que ce ne sont pas des conseils médicaux."
    ],
    quotidien: [
      "J'ai dans mon frigo : [ingrédients]. Que puis-je cuisiner en moins de 30 minutes ?",
      "Prépare un itinéraire de [nombre] jours à [destination] avec un budget de [montant].",
      "Aide-moi à choisir un cadeau pour [personne], qui aime [ses goûts], avec un budget de [montant].",
      "Explique-moi comment faire [démarche administrative], étape par étape, et quels documents prévoir.",
      "Aide-moi à préparer une conversation difficile avec [personne] à propos de [sujet]."
    ],
    numerique: [
      "Fais-moi une checklist pour sécuriser mes comptes en ligne, du plus important au moins important.",
      "Explique-moi comment fonctionne [technologie] avec une analogie de la vie courante.",
      "J'ai ce message d'erreur : [erreur]. Explique-moi ce qu'il veut dire et comment le corriger, étape par étape.",
      "Écris une formule Excel qui [ce que tu veux calculer], et explique chaque partie.",
      "Comment savoir si une information vue sur les réseaux est vraie ? Donne-moi une méthode en 5 étapes, puis applique-la à : [info]."
    ]
  };
  const INT_CAT = { sport: "sante", jeux: "projet", musique: "explorer", cinema: "explorer", mode: "quotidien", cuisine: "quotidien", auto: "explorer", tech: "numerique", business: "argent", sciences: "explorer", histoire: "explorer", art: "projet", nature: "explorer", voyage: "quotidien", lecture: "ecrire", actu: "explorer" };

  /* ---------- Activités ---------- */
  // [titre, description, durée, objectifs, prompt de départ]
  const ACTS = [
    ["Le pitch en 60 secondes", "Tu présentes ton projet à l'IA comme à un investisseur pressé. Elle te coupe, te pose les questions qui fâchent, puis t'aide à réécrire ton pitch.", "10 60", "projet emploi", "Joue un investisseur pressé et sceptique. Je vais te présenter mon projet : [projet]. Pose-moi les questions difficiles, une par une, puis aide-moi à réécrire mon pitch en 60 secondes."],
    ["La négociation simulée", "Augmentation, prix d'une voiture d'occasion, loyer : tu t'entraînes à négocier face à l'IA, qui joue l'autre partie sans te faire de cadeau.", "10 60", "argent emploi", "Joue [l'autre partie : mon patron, un vendeur…] dans une négociation sur [sujet]. Ne me fais pas de cadeau. À la fin, dis-moi ce que j'ai bien fait et ce que j'aurais pu obtenir de plus."],
    ["L'entretien simulé", "Quinze minutes face à un recruteur exigeant, puis un bilan franc : trois points forts, trois points à travailler.", "60", "emploi", "Joue un recruteur exigeant pour un poste de [poste]. Pose-moi 10 questions, une à la fois. À la fin, donne-moi 3 points forts et 3 points à travailler."],
    ["Trente jours pour progresser", "Une compétence, quinze minutes par jour pendant un mois. Tu reviens chaque jour raconter tes progrès à l'IA, qui ajuste le programme.", "long", "competence", "Je veux progresser en [compétence] en 30 jours, 15 minutes par jour. Donne-moi la séance du jour 1. Chaque jour, je te raconterai comment ça s'est passé et tu ajusteras la suite."],
    ["Le prototype en une soirée", "Avec l'IA, tu fabriques une première version de ton idée (jeu, site, outil) en une soirée, étape par étape.", "60", "projet competence", "On va construire ensemble une première version de [projet] ce soir. Pose-moi 3 questions, puis guide-moi étape par étape. Je n'ai pas d'expérience."],
    ["Le débat contradictoire", "Tu choisis un sujet. L'IA défend l'avis opposé au tien avec ses meilleurs arguments. À toi de la faire changer d'avis.", "10 60", "decider explorer", "Sur la question « [sujet] », je pense que [ton avis]. Défends l'avis opposé avec les meilleurs arguments possibles, et ne cède que si mes arguments sont vraiment solides."],
    ["La revue du dimanche", "Chaque semaine, dix minutes pour raconter ta semaine à l'IA et repartir avec trois priorités claires.", "10 long", "organiser", "Voici ma semaine : [ce qui s'est passé]. Qu'est-ce qui a bien marché, qu'est-ce qui a coincé ? Donne-moi 3 priorités pour la semaine prochaine."],
    ["Le défi budget", "Tu notes toutes tes dépenses pendant une semaine, puis l'IA les analyse et repère où part ton argent.", "long", "argent organiser", "Voici toutes mes dépenses de la semaine : [liste]. Classe-les par catégorie, repère ce qui pèse le plus, et propose 3 changements réalistes."],
    ["La chasse aux erreurs", "L'IA écrit un texte sur un sujet que tu connais, avec cinq erreurs cachées. Tu dois toutes les trouver.", "10", "explorer", "Écris un court texte sur [sujet que je connais], avec 5 erreurs cachées (faits, dates, raisonnements). Je dois les trouver. Ne me donne la solution que quand je te la demande."],
    ["Tester l'IA", "Pose-lui cinq questions dont tu connais la réponse et note ses erreurs. Tu apprendras à repérer quand elle invente.", "10", "explorer decider", "Je vais te poser 5 questions sur [domaine que je connais bien]. Réponds, et indique pour chaque réponse ton niveau de certitude."],
    ["La conversation étrangère", "Dix minutes de discussion dans une autre langue, sur un sujet qui te plaît. L'IA corrige tout à la fin.", "10", "competence", "Discutons en [langue] pendant 10 minutes sur [sujet]. Adapte-toi à mon niveau. À la fin, liste mes erreurs avec la correction."],
    ["Le dossier de décision", "Une heure pour poser une décision à plat : critères, options, risques, et les questions à poser à de vraies personnes.", "60", "decider", "Aide-moi à préparer un dossier de décision sur : [décision]. Étapes : mes critères, les options, un tableau comparatif, les risques, puis les questions à poser à des personnes concernées."],
    ["La lettre au futur toi", "Tu écris avec l'IA ce que tu veux avoir accompli dans un an, et les premières étapes pour y arriver.", "60", "decider organiser ecrire", "Aide-moi à écrire une lettre à moi-même dans un an : ce que je veux avoir accompli, ce que je veux avoir changé. Pose-moi des questions avant d'écrire."],
    ["L'histoire à quatre mains", "Tu écris un paragraphe, l'IA écrit le suivant, et ainsi de suite. Elle doit relancer l'intrigue à chaque tour.", "10 60", "ecrire explorer", "Écrivons une histoire à tour de rôle, sur le thème [thème]. J'écris le premier paragraphe, tu écris le suivant en relançant l'intrigue. Voici le mien : [paragraphe]."],
    ["Le portfolio", "Une page web qui présente ce que tu fais, construite avec l'IA, à montrer pour un stage ou une candidature.", "long", "emploi projet", "Aide-moi à créer une page web simple qui présente mes projets et mes compétences : [liste]. Explique chaque étape, je débute."],
    ["Le décryptage d'actu", "Un titre d'actualité, et l'IA t'explique le contexte, les positions en présence et ce qui reste incertain. Puis tu vérifies avec deux sources.", "10", "explorer decider", "Explique-moi le contexte de cette actualité : [titre]. Présente les différentes positions et ce qui reste incertain. Dis-moi quelles sources consulter pour vérifier."]
  ];

  /* ---------- Méthode ---------- */
  const FORMULA = [
    ["Rôle", "Qui doit répondre ?", "Tu es un coach sportif bienveillant."],
    ["Contexte", "Qui tu es, où tu en es.", "Je débute : je cours 10 minutes sans m'arrêter."],
    ["Objectif", "Ce que tu veux obtenir.", "Courir 5 km dans deux mois."],
    ["Déroulé", "Comment l'IA doit s'y prendre.", "Pose-moi 3 questions, puis propose un programme."],
    ["Format", "La forme de la réponse.", "Un tableau, semaine par semaine."]
  ];
  const TIPS = {
    jamais: [
      ["Parle-lui comme à une personne", "Pas besoin de mots-clés. Écris des phrases complètes, comme dans un message à quelqu'un qui ne te connaît pas."],
      ["Demande-lui de te poser des questions", "Ajoute « pose-moi des questions avant de répondre ». Elle comprendra mieux ce que tu veux, et toi aussi."],
      ["Si la réponse ne va pas, dis-le", "« Trop long », « plus simple », « autre exemple » : elle recommence sans se vexer. La première réponse est rarement la meilleure."]
    ],
    parfois: [
      ["Donne un exemple de ce que tu veux", "« Écris dans ce style : [exemple] » marche mieux qu'une longue description."],
      ["Demande plusieurs versions", "« Propose trois versions différentes », puis choisis la meilleure et fais-la améliorer."],
      ["Une étape à la fois", "Pour un sujet long, précise « une étape à la fois, attends ma réponse ». La conversation devient un vrai accompagnement sur mesure."]
    ],
    souvent: [
      ["Fais-la se relire", "« Critique ta réponse, trouve trois faiblesses, puis corrige-les. » La deuxième version est souvent bien meilleure."],
      ["Découpe les gros projets", "Une conversation par partie, avec un court résumé du projet à coller au début de chacune."],
      ["Demande son niveau de certitude", "« Indique ce dont tu es sûr et ce qui reste à vérifier. » Utile pour repérer les inventions."]
    ]
  };
  const RULES = [
    ["Vérifie ce qui compte", "Une IA peut affirmer une erreur avec assurance, surtout sur les chiffres, les dates, les lois et les sources. Pour tout ce qui a des conséquences, vérifie ailleurs."],
    ["Garde tes données pour toi", "Ne donne jamais de mot de passe, de numéro de carte, d'adresse précise ou d'informations très personnelles sur toi ou sur d'autres."],
    ["Elle t'aide, elle ne décide pas pour toi", "Sers-toi d'elle pour réfléchir, comparer et préparer tes questions, mais garde le dernier mot. Ce que tu comprends par toi-même, tu sauras le refaire."],
    ["Santé, droit, argent : prudence", "Elle peut t'aider à comprendre et à préparer tes questions, mais elle ne remplace pas un médecin, un avocat ou un conseiller."]
  ];

  /* ---------- Bibliothèque : compléments ---------- */
  const MORE = {
    projet: [
      "Décris l'utilisateur idéal de [projet] : qui il est, ce qu'il veut, ce qui l'agace. Puis dis-moi comment le trouver.",
      "Liste tout ce qu'il faut pour lancer [projet] la semaine prochaine : outils, budget, autorisations, contacts.",
      "Voici mon projet : [description]. Propose 3 versions : une faisable en un week-end, une en un mois, une ambitieuse.",
      "Écris une présentation de [projet] en 30 secondes, que je peux dire à l'oral sans papier.",
      "Propose un calendrier de publication sur 4 semaines pour [compte ou chaîne], avec une idée de contenu par publication.",
      "Analyse ce que font bien [concurrents ou créateurs que j'aime] et ce que je pourrais faire différemment."
    ],
    emploi: [
      "Transforme ces expériences en lignes de CV percutantes, avec des verbes d'action et des résultats : [expériences].",
      "Aide-moi à répondre à « Parlez-moi de vous » en 1 minute, pour un poste de [poste]. Pose-moi d'abord des questions.",
      "Quelles sont les 10 questions les plus probables en entretien pour [poste] ? Aide-moi à préparer une réponse à chacune.",
      "Rédige une relance polie pour une candidature envoyée il y a [durée] à [entreprise], sans réponse.",
      "Je n'ai aucune expérience professionnelle. Aide-moi à trouver ce que je peux valoriser : projets perso, sport, bénévolat, vie de famille.",
      "Compare ces deux offres pour moi : [offre A] et [offre B]. Quelles questions poser avant d'accepter ?"
    ],
    decider: [
      "Je dois choisir avant le [date]. Fais-moi un plan pour récolter les informations nécessaires d'ici là.",
      "Quels biais pourraient fausser ma décision sur [sujet] ? Pose-moi des questions pour les repérer.",
      "Si mon meilleur ami était dans ma situation ([situation]), qu'est-ce que je lui conseillerais ? Aide-moi à y réfléchir.",
      "Pour [formation ou métier], décris les débouchés, les salaires de départ et la réalité du quotidien. Indique tes sources et ce qui est à vérifier."
    ],
    ecrire: [
      "Écris 5 titres accrocheurs pour [sujet], puis explique pourquoi le meilleur fonctionne.",
      "Transforme ces notes en paragraphe clair et fluide : [mes notes].",
      "Écris un message d'excuse sincère à [personne] pour [situation], sans en faire trop.",
      "Prépare un discours de [durée] pour [occasion], avec une ouverture qui capte l'attention et une fin qui marque.",
      "Réécris ce texte pour un enfant de 10 ans, puis pour un professionnel : [texte].",
      "Corrige ce message et rends-le plus professionnel, sans le rendre froid : [message]."
    ],
    organiser: [
      "Je n'ai que [durée] par jour de libre. Comment l'utiliser au mieux pour avancer sur [objectif] ?",
      "Aide-moi à préparer [projet ou événement] en partant de la date limite ([date]) et en remontant jusqu'à aujourd'hui.",
      "Crée un tableau de suivi d'habitudes pour [habitudes], que je peux recopier dans un carnet ou un tableur.",
      "J'ai trop de choses à faire. Pose-moi des questions pour trouver ce que je peux dire non, reporter ou faire plus vite."
    ],
    argent: [
      "Compare ces deux options pour [achat] : [option A] et [option B], en coût total sur [durée].",
      "Comment fonctionne un crédit ? Explique-moi le taux, la durée et le coût total avec l'exemple de [montant] sur [durée].",
      "Je pars en [voyage ou projet] avec [budget]. Fais-moi un budget détaillé et dis-moi où économiser.",
      "Quelles aides ou réductions existent pour quelqu'un dans ma situation : [situation] ? Dis-moi où vérifier sur les sites officiels."
    ],
    competence: [
      "Fais-moi une dictée adaptée à mon niveau en [langue], puis corrige-la.",
      "Explique-moi ce code ligne par ligne, comme à un débutant : [code].",
      "Je veux apprendre [logiciel]. Propose 5 mini-projets, du plus simple au plus avancé.",
      "Prépare-moi un exercice de prise de parole : un sujet, 2 minutes de préparation, puis je t'envoie ce que je dirais et tu me fais un retour."
    ],
    explorer: [
      "Explique-moi un concept de philosophie qui change la façon de voir [sujet du quotidien].",
      "Raconte-moi l'histoire de [objet du quotidien] : qui l'a inventé, comment il a évolué.",
      "Organise un quiz de culture générale de 15 questions sur [thème], avec un score à la fin.",
      "Fais le portrait de [personnage historique ou célèbre] en 10 faits, en séparant ce qui est sûr de ce qui est discuté."
    ],
    sante: [
      "Propose 5 étirements de 5 minutes pour quelqu'un qui passe la journée assis.",
      "Aide-moi à préparer une liste de questions à poser à mon médecin à propos de [sujet].",
      "Propose une routine pour mieux gérer le stress pendant [période], en 10 minutes par jour."
    ],
    quotidien: [
      "Aide-moi à comparer ces deux forfaits ou abonnements : [option A] et [option B].",
      "Organise une soirée pour [nombre] personnes avec [budget] : menu, liste de courses, activités.",
      "Propose un planning de ménage et de courses pour [nombre] personnes, réparti équitablement.",
      "Aide-moi à rédiger une annonce pour vendre [objet] : titre, description, prix conseillé et comment le vérifier."
    ],
    numerique: [
      "Écris un script simple qui [tâche répétitive], et explique comment le lancer.",
      "Compare [outil A] et [outil B] pour [usage], dans un tableau.",
      "Aide-moi à créer un tableur pour suivre [dépenses, notes ou projet], avec les formules utiles.",
      "Explique-moi comment fonctionne une IA comme toi : ce que tu sais faire, ce que tu fais mal, et pourquoi tu peux te tromper."
    ]
  };
  Object.keys(MORE).forEach(k => { LIB[k] = LIB[k].concat(MORE[k]); });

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

  return { SITUATIONS, GOALS, INTERESTS, TIMES, LEVELS, STYLES, FOLLOW, ROLE, CONTEXT, GOAL_TXT, STEPS, PLAN, CATS, LIB, INT_CAT, ACTS, FORMULA, TIPS, RULES, CRITERIA, SENSITIVE, SAMPLES };
})();
