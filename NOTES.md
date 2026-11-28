# DinoZoo — Notes de conception

Décisions prises pendant le développement, là où la demande était ambiguë ou muette.

## Modèles réalistes générés avec Meshy

- Pour un rendu plus réaliste, chaque espèce et les visiteurs ont un vrai modèle 3D texturé, généré avec Meshy :
  - les 20 espèces ;
  - 6 silhouettes de visiteurs : homme, femme, senior, jeune femme, garçon, fille.
- **Deuxième génération des dinosaures** (21 novembre 2026) : la première série, générée à partir de descriptions seules, comportait des erreurs (Diplodocus bipède, Pachycéphalosaure avec une voile, Ankylosaure aux plaques de stégosaure, Plésiosaure sans cou…).
  - Pour chaque espèce : la description Wikipedia et 7 à 14 reconstitutions de Wikimedia Commons, résumées dans `docs/references-dinos.md` avec l'invite retenue.
  - Méthode : une image de concept (Meshy text-to-image, nano-banana-2, 6 crédits), vérifiée par rapport aux références, puis le modèle 3D à partir de cette image (image-to-3d, meshy-7.1, textures 2K, 30 crédits), d'environ 20 000 triangles.
  - 4 images refaites : les deux crêtes du Dilophosaure, la queue en pagaie du Spinosaure, et des vues de dessus symétriques pour les deux ptérosaures. Coût total : 744 crédits.
  - Les vues de dessus déroutent l'orientation automatique : Meshy a pris celle du Ptéranodon pour une vue de face (corrigée par `--roll 90`). Le Quetzalcoatlus, aux ailes en flèche, a pour grand axe son corps et non son envergure.
- Le jeu doit tourner depuis file:// sans bibliothèque. Chaque .glb est donc converti en script par `tools/glb2js.mjs` :
  - positions et UV sur 16 bits, normales sur 8 bits ;
  - textures JPEG de 1536 px pour les dinosaures et de 512 px pour les visiteurs ;
  - `--yaw auto` tourne le grand axe du modèle vers X, tête vers +X. La tête est l'extrémité la plus haute ; `--head low`, `--flip`, `--axis minor`, `--pitch` et `--roll` corrigent les cas où ce n'est pas vrai.
- Le convertisseur met aussi à jour `js/models/index.js`, la liste des modèles disponibles. Les .glb bruts restent dans `meshy_output/`, qui n'est pas versionné.
- **Chargement progressif** : les modèles (environ 34 Mo au total) ne sont pas dans la page.
  - Après le démarrage, un script par modèle est ajouté à la page, trois à la fois : visiteurs d'abord, puis espèces présentes dans le parc, puis les autres.
  - Tant qu'un modèle n'est pas prêt, le pantin ou le visiteur procédural s'affiche.
  - Les vignettes de la boutique sont redessinées quand le modèle arrive.
- **Dinosaures : squelette ajusté au modèle** (`js/r3d/rigfit.js`, `js/r3d/skel3d.js`). Meshy n'anime que les humanoïdes. Plaquer le modèle sur le pantin procédural déformait le modèle, et ses pattes ou sa tête suivaient souvent le mauvais os. Chaque modèle reçoit donc son propre squelette, calculé au chargement en 50 à 100 ms :
  - Pieds : les sommets les plus bas, séparés en gauche et droite (et en avant et arrière chez les quadrupèdes).
  - Pattes : la ligne de chaque patte est tracée de bas en haut, pour placer hanche, genou et cheville.
  - Bras : sommets sous la poitrine ou hors du torse, devant les cuisses ; la main est le point le plus éloigné de l'épaule.
  - Cou et queue : ligne centrale suivie en 3D (cous et queues qui se recourbent sur le côté), 1 à 7 os chacun.
  - Tête : articulation là où le cou, après son point le plus fin, s'épaissit vers le crâne. La longueur est fixée pour le Tricératops et le Stégosaure. La collerette et la crête tubulaire suivent la tête.
  - Mâchoire : sous la ligne de la bouche, en avant de la charnière.
  - Volants : ailes en trois segments (bras, avant-bras, doigt). Marins : quatre nageoires en deux segments, mâchoire, queue jusqu'à la nageoire caudale.
  - Poids : fondu large le long du dos, du cou et de la queue (pas de pli quand le cou s'abaisse), puis membres, puis mâchoire.
  - Le parasaurolophe a un modèle quadrupède alors que son pantin est bipède : il marche à quatre pattes.
  - L'animation reprend les angles du pantin (marche, repos, sommeil, repas, cri, combat, transport, bébés) et les applique à chaque os autour de son articulation. Elle ajoute les coudes, les ailes ou les bras écartés pendant le cri, le battement d'ailes en vague, la nage à quatre nageoires et l'ouverture de la mâchoire des marins.
  - `tools/rigview.html?ids=trex,diplodocus` affiche les squelettes pour vérifier un nouveau modèle.
- - **Visiteurs** : un modèle par silhouette, dessiné en lot (instances).
  - Le shader plie les jambes à la hanche (46 % de la taille, 43 % chez l'enfant) et balance les bras à l'épaule.
  - Il ramène aussi les bras le long du corps : le modèle est en pose A.
  - Chaque visiteur reçoit une légère variation de teinte, puisque les vêtements de la texture sont fixes.
  - Aires de jeux : assis, escalade et balançoire utilisent les mêmes angles.
- Pour ajouter ou remplacer un modèle :
  1. générer le .glb. Pour un dinosaure : image de concept vérifiée, puis image-to-3d (environ 20 000 triangles, texture 2k). Pour un visiteur : text-to-3d, environ 2 000 triangles, pose A ;
  2. lancer `node tools/glb2js.mjs --id <id> --in <fichier.glb> --yaw auto`. Ajouter `--yaw 0 --tex 512` pour un visiteur ;
  3. vérifier le squelette avec `tools/rigview.html?id=<id>`, puis les vignettes du jeu.

## Décor réaliste et collisions

- **Bâtiments et équipements** (`G.PROPS`, `js/r3d/skin3d.js`) : entrée, boutique, restaurant et toilettes (Meshy, qualité maximale), aires de jeux et fontaine (Meshy 6 lite, deux fois moins cher), générés à partir d'images de concept comme les dinosaures.
  - Chaque modèle est posé dans son emprise, face vers +Z, et dessiné à part avec sa texture (ombres comprises).
  - Les trois niveaux d'amélioration gardent le même modèle ; les accessoires de chaque niveau (bacs à fleurs, lampadaires, guirlandes, palmiers) et les lumières restent procéduraux (`G.buildingExtras`).
  - Balançoires : le portique est tassé à la hauteur de la poutre qui porte les balançoires animées. Toboggan et dino à grimper : hauteur limitée pour rester près du trajet des enfants.
  - Le chantier et les bâtiments dont le modèle n'est pas encore chargé gardent la version procédurale.
- **Feuillage sur cartes** : les anciens modèles Meshy de plantes (feuilles triangulaires grossières) sont remplacés.
  - Une photo de feuillage par sorte (Meshy text-to-image : fronde de palmier, branche d'araucaria, fronde de fougère et de cycas, rameaux de ginkgo et de buisson) et une écorce, converties par `tools/img2js.mjs`.
  - Au chargement, le fond blanc devient transparent ; le shader découpe le contour des feuilles, ombres comprises.
  - Chaque plante : un tronc texturé d'écorce, puis des frondes, branches (en croix pour l'araucaria) ou rameaux en bandes courbes ; normales « de couronne » et lumière enveloppante pour un feuillage régulier.
  - L'arbre mort reste un modèle Meshy ; au loin, la version simplifiée procédurale reste.
- **Rochers** : blocs fracturés (plans de cassure), allongés, enfoncés dans le sol, entourés de pierres et de cailloux.
- **Clôtures** : palissade de rondins (têtes taillées, lisses rondes qui fléchissent, jambes de force) ; clôture électrique en béton avec isolateurs et potence inclinée.
- **Mobilier** : banc à pieds en fonte et accoudoirs, lanterne de parc, poubelle à lattes et couvercle.
- Coût du décor : 267 crédits Meshy (8 images et 1 reprise, 4 modèles à 30, 4 à 15, 7 textures).
- **Shader** :
  - sol : plaques d'herbe sèche et dense, grain d'herbe et cailloux de près, roche qui affleure dans les pentes, teintes moins saturées ;
  - rochers : strates, rares fissures, mousse et lichen sur le dessus, relief simulé, et une silhouette de bloc érodé au sommet aplati ;
  - chemins : pierres biseautées, terre ou mousse dans les joints ;
  - bois : planches et bois grisé par les intempéries.
- **Collisions** (`js/obstacles.js`, logique pure) :
  - Chaque dinosaure est représenté par trois cercles le long de sa direction (avant, milieu, arrière), dont la taille dépend de sa longueur.
  - Les dinosaures qui se chevauchent sont séparés ; le plus lourd bouge moins.
  - Deux adversaires d'un même combat, ou une chasse en cours, peuvent se toucher.
  - Obstacles : rochers, arbres et plantes de l'enclos, piliers des passerelles d'observation.
  - Le décor des enclos est désormais tiré au sort par la logique du jeu (`DZ.enclosureDecor`), et le rendu le dessine au même endroit.
  - Les espèces plus hautes que le dessous du tablier ne passent pas sous une passerelle : Brachiosaure, Diplodocus, Stégosaure, T-Rex, Allosaure, et depuis les modèles réalistes Spinosaure (voile) et Tricératops (collerette).
  - Les promenades choisissent un but atteignable sans obstacle sur le trajet. Un animal bloqué plus de 1,2 s change de but.
  - Les évadés, les transferts, les passages par une passerelle d'enclos et les charges contre la clôture ne sont pas concernés.
  - Test sur 3 minutes simulées, avec 13 dinosaures dans des enclos chargés : aucun dinosaure hors de la clôture, et aucun sur un pilier. Les chevauchements nets disparaissent une fois la dispersion de l'arrivée passée.

## Évasions et fin de partie

- **Qui s'évade** : n'importe quel dinosaure terrestre adulte, derrière une clôture de niveau 1 ou 2, ou des murs de verre très abîmés (volières et lagons ne sont pas concernés). Risque par animal et par jour, clôture neuve : petit herbivore 0,6 %, moyen 1,2 %, grand 3 % ; ×5 pour un carnivore (un grand carnivore derrière une palissade neuve : 15 % par jour) ; ×0,2 avec une clôture électrifiée ; ×1,8 si l'animal est malheureux ; × l'usure de la clôture (voir ci-dessous). Au plus une évasion par jour dans le parc, à partir du jour 3, entre 9 h 30 et 16 h 30. Le panneau de l'enclos affiche ce risque.
- **État des clôtures** (enclos terrestres, 0 à 100 %) : neuve ou améliorée, elle est à 100 %. Usure chaque nuit : 1,5 % (palissade), 0,8 % (électrifiée), 0,25 % (murs de verre). Les gros animaux la **chargent** : ils foncent dessus, poussière et bruit de choc, et l'on voit la trace (poteaux penchés, lisses manquantes, vitres fêlées puis brisées). Un grand carnivore charge environ 2 fois par jour (le double s'il est malheureux) ; un herbivore 3 fois moins ; un petit animal 4 fois moins. Chaque charge coûte 1 à 3 % selon la taille, ×0,6 au niveau 2, ×0,15 pour les murs de verre.
  - **Risque** : × (1 + 2 × usure^1,3), soit ×1,5 à 70 %, ×3 à 40 %. Sous 15 %, l'animal perce la clôture dans la journée. Les murs de verre ne cèdent jamais au-dessus de 30 %, et en dessous comptent comme une clôture électrifiée.
  - **Après une évasion**, la clôture reste défoncée (20 %) jusqu'à ce qu'on la répare. Un animal ramené dans son enclos reste groggy 8 h (ni charge ni évasion) : le temps de réparer.
  - **Réparation** : bouton du panneau, court chantier ; une remise à neuf complète coûte 20 % du prix de l'enclos (×1,4 électrifiée, ×2 murs de verre). **Entretien automatique** (case à cocher) : réparée chaque nuit dès qu'elle passe sous 75 %, pour 20 % de plus, compté dans l'entretien du soir.
  - **Ordres de grandeur** (T-Rex seul, 30 jours, sans réparation) : palissade à moitié usée en une semaine, électrifiée en dix jours, murs de verre encore à 60 % après 30 jours (un Spinosaure malheureux les fait céder vers le 40ᵉ jour). Simulation de 40 jours : 50 évasions sans aucune réparation, 6 avec l'entretien automatique.
- **Déroulé** : l'animal enfonce la clôture au plus près (poussière, alarme, tremblement selon le danger) et erre librement dans le parc, hors des enclos, de l'eau et des rochers. Un bandeau rouge reste affiché tant qu'il est libre (un clic le montre), avec une étiquette et un anneau rouge sur l'animal et un point rouge sur la minicarte.
- **Danger** (0 à 1) : petit herbivore 0,08, moyen 0,2, grand 0,35 ; carnivore petit 0,55, moyen 0,75, grand 1 (un bébé compte moitié). Il règle tout le reste :
  - **panique** : les visiteurs à moins de 4 à 20 cases (selon le danger) fuient vers la sortie et perdent de la satisfaction. Tout près de l'animal, ils restent d'abord figés de peur 1 à 2 s ; plus loin, ils réagissent après un délai (la nouvelle circule). Une famille avec de jeunes enfants court moins vite ;
  - **entrées** : réduites (× 1 − danger), et parc fermé au-delà de 0,45 (tous les carnivores) tant que l'animal est libre ;
  - **note** : −0,7 étoile × danger ; **peur** : la fréquentation baisse de 55 % × danger, puis la peur s'estompe (60 % restent chaque lendemain ; affichée dans le résumé du soir) ; la clôture reste à réparer.
- **Carnivore en liberté** : il rugit et flaire pendant 5 s, puis repère les visiteurs à 12 cases et charge (×2,4 à ×3,4 sa vitesse selon sa taille). **S'il atteint un visiteur, la partie est terminée** : les autorités ferment le parc. Une fenêtre l'annonce (jour atteint, gains), seule la nouvelle partie est possible, et elle se réaffiche si l'on recharge la page.
- **Capture** : sélectionner l'animal, puis « 🚁 Capturer et ramener » et cliquer sur un enclos adapté (son enclos d'origine, réparé, a gardé sa place). Même prix qu'un transfert. La vétérinaire part de l'entrée et le rejoint en 4 s au plus, ajuste sa route s'il bouge, et tire dès qu'elle est à moins de 7 cases ; l'animal s'immobilise, s'endort, l'hélicoptère le ramène. Mesuré : un joueur qui lance la capture dans les 3 s n'a jamais perdu de visiteur ; à 10 s, c'est parfois trop tard. Dans une simulation de 40 jours avec un joueur qui capture aussitôt : 6 à 7 évasions, aucune attaque.
- Pendant qu'un animal est libre, on ne peut ni le vendre, ni démolir ou déplacer son enclos.

## Passerelles d'observation, aires de jeux et transferts

- **Passerelle d'observation** : outil « Passerelle d'observation » de l'onglet Chemins. On clique d'un côté de l'enclos, puis de l'autre (sur l'enclos ou à côté : le tracé s'arrête juste devant les clôtures ; au doigt, un toucher de plus pour confirmer). C'est un chemin surélevé, en ligne droite, d'une case de large, qui traverse un enclos terrestre ou un lagon, ou plusieurs enclos collés, sans interruption, sur 2 à 20 cases. Un escalier à chaque bout, posé sur une case de chemin hors de l'enclos (créée au besoin, au prix d'un chemin). La volière est exclue (son filet). Prix : 1 200 € + 340 € par case. Démolition entière (outil Démolir ou panneau, remboursement habituel) ; démolir l'enclos la démonte aussi. On ne peut pas retirer seul le chemin au pied de l'escalier. Un enclos survolé ne se déplace pas.
- **Hauteur** : le tablier passe à 1,75 case au-dessus du sol de l'enclos, au-dessus de presque tous les dinosaures (le Brachiosaure garde la tête au-dessus). L'escalier monte du milieu de la case de chemin jusqu'à 0,6 case à l'intérieur de l'enclos, au-dessus de la clôture. Les arbres et rochers de l'enclos évitent son tracé. Le tablier se prend seulement par ses escaliers, dans son axe.
- **Visiteurs** : quand ils vont voir un enclos survolé, 6 sur 10 environ montent sur la passerelle. Ceux qui passent dessus s'arrêtent souvent pour regarder. D'en haut, la vue rapporte 50 % de satisfaction en plus ; les visiteurs préfèrent les enclos survolés (×1,3). L'attractivité du parc gagne 15 % de celle des enclos survolés (une fois par enclos). Pas de déchets sur le tablier.
- **Aires de jeux** (onglet Services) : Balançoires (700 €, 2 × 2), Toboggan (1 100 €, 2 × 3), Dino à grimper (2 400 €, 3 × 3 : faux sauropode avec filet d'escalade et queue-toboggan). Gratuites pour les visiteurs. L'envie de jouer des enfants monte de 16 points par heure de jeu ; au-delà de 55, la famille va à l'aire la plus proche, en préférant celle qu'elle n'a pas encore essayée. Les enfants jouent (2 à 5 à la fois selon le jeu et le niveau, les autres attendent avec leurs parents), les parents regardent depuis l'allée ; toute la famille gagne de la satisfaction (+8 à +24 selon le jeu et le niveau, un peu plus avec plusieurs enfants). Trois niveaux : sol en sable puis souple, banc, fleurs, plus d'enfants à la fois.
- **Transfert d'un dinosaure** : bouton « 🚁 Transférer » dans la fiche de l'animal, puis clic sur le nouvel enclos (les enclos possibles sont en vert ; la fenêtre de confirmation prévient s'il y a un prédateur ou des mâles rivaux). Coût : 500 € + 4 % du prix de l'animal. La place est réservée tout de suite à l'arrivée. Déroulé (≈ 30 s de jeu) : une vétérinaire part de l'entrée, rejoint l'enclos et s'approche (si l'animal est sous une passerelle d'observation, il avance d'abord à découvert) ; elle vise et tire une fléchette ; l'animal titube et s'endort ; l'hélicoptère arrive, descend un câble et un filet, soulève l'animal, l'emporte, le dépose doucement et repart ; l'animal se réveille. Un dinosaure volant se pose, un nageur remonte à la surface (la vétérinaire tire depuis le bord). Pendant un transfert, on ne peut ni vendre l'animal ni démolir, déplacer ou réunir les deux enclos. Une sauvegarde au milieu d'un transfert le termine : l'animal est dans son nouvel enclos au chargement.

## Passerelles, enclos réunis et combats entre mâles

- **Passerelle** : outil « Passerelle » de l'onglet Enclos (clic sur un enclos, puis sur le second ; au doigt, un toucher de plus pour confirmer), ou bouton dans le panneau de l'enclos, qui liste les enclos atteignables avec leur prix (survol = aperçu sur la carte). Elle relie deux **enclos terrestres** dont les côtés se font face (sur leur partie droite, hors des coins arrondis), à **10 cases au plus**, en ligne droite, sur 2 cases de large. C'est un pont surélevé : tablier en bois à parois vitrées, portiques à chaque entrée, piliers jamais posés sur une allée, et une rampe dans chaque enclos. Les **visiteurs passent dessous** : les allées peuvent la croiser, avant ou après sa construction ; aucun bâtiment ne peut se poser dessous. Deux enclos qui se touchent sont reliés par une simple **porte**. Prix : 1 800 € + 520 € par case (porte : 810 €), avec un temps de chantier comme les bâtiments. Démolition : clic avec l'outil Démolir, ou bouton du panneau (remboursement habituel).
- **Traversées** : à chaque nouvelle activité, un dinosaure terrestre a 3 % de chances (davantage si son enclos est presque plein) d'aller dans l'enclos voisin, s'il y a de la place, si l'habitat lui convient (taille de l'enclos) et si aucun prédateur ne l'attend (ou ne serait mis avec des proies). Un petit ne part pas sans sa mère. Il monte la rampe, traverse le tablier et redescend ; sa place est réservée à l'arrivée dès le départ. Une passerelle donne +4 de bonheur (plus d'espace pour se promener), et une passerelle au-dessus d'une allée attire les visiteurs (+14 d'attractivité, si l'un des deux enclos est habité).
- **Enclos réunis** : outil « Réunir » ou bouton du panneau. Deux enclos **terrestres** qui partagent au moins 3 cases de côté n'en forment plus qu'un : la clôture commune est démontée (≈ 900 € + 140 € par case commune), le plus avancé des deux impose son niveau (la mise à niveau de l'autre est comprise dans le prix), la place et l'entretien s'additionnent, et la taille suit la place totale (10 → moyen, 20 → grand : deux enclos moyens réunis accueillent les grandes espèces). La forme reste organique : chaque partie est prolongée sous ses voisines, l'union est lissée et bornée par les emprises. Les volières et lagons ne se réunissent pas (formes de dôme et de bassin). Un enclos agrandi ne se déplace pas ; un enclos relié par une passerelle non plus (il faut d'abord la démolir).
- **Combats entre mâles** : chaque espèce terrestre a un tempérament (de 0,15 pour le Compsognathus à 1 pour le T-Rex ; Pachycephalosaurus 0,9, Triceratops 0,75…) et un style : coups de tête ou de cornes, morsures, coups de queue (Stegosaurus, Ankylosaurus) ou poussées (sauropodes, hadrosaures). Deux mâles adultes ou plus d'une même espèce dans un enclos se battent de temps en temps : 0,16 combat par heure de jeu × tempérament², plus souvent si l'enclos est plein, si une femelle est présente ou s'ils sont malheureux, moins s'ils ont une passerelle. Le combat dure ≈ 8 s : ils se rapprochent, rugissent face à face, puis s'affrontent (tête baissée, gueule ouverte ou queue balancée, poussière, bruit des chocs). Le vaincu bat en retraite en courant, par la passerelle s'il le peut ; le vainqueur rugit. Le vaincu perd 12 de bonheur jusqu'au lendemain et risque une blessure (35 % × tempérament), soignée comme une maladie (même délai de 3 jours). Après un combat, trêve de 5 h. Les rivaux perdent un peu de bonheur en permanence (8 × tempérament). Les visiteurs qui regardent sont ravis. Le panneau de l'enclos signale la rivalité et conseille une passerelle ou un seul mâle.

## Prédation

- **Chasses visibles** : dans un enclos où un prédateur adulte (Velociraptor, Dilophosaurus, Allosaurus, Carnotaurus, Spinosaurus, T-Rex, Mosasaure) vit avec d'autres espèces, il part en chasse en moyenne toutes les 10 h de jeu (0,1 par heure ; ×1,6 aux heures des repas, ×1,3 s'il est malheureux). Une seule chasse à la fois par enclos. Il vise la proie la plus facile, de préférence proche.
- **Déroulé** (≈ 2 à 9 s) : approche lente, puis rugissement et charge à toute vitesse ; la proie s'enfuit en courant, par une passerelle si elle peut (elle s'échappe alors à coup sûr). Si le prédateur la rattrape : assaut (bond, la proie se débat, poussière, bruit de choc). S'il ne la rattrape pas en 9 s, il abandonne.
- **Issue selon la taille** (place occupée) : proie plus petite (moins des trois quarts de la sienne) attrapée à 60 %, de même taille à 25 %, plus grande jamais : elle se défend, repousse le prédateur et peut le blesser (35 % × rapport de taille × 0,6). Un bébé est attrapé à 85 % (30 % s'il est plus de deux fois plus grand que le prédateur). Une proie malade ou blessée : +15 %.
- **Conséquences** : la victime disparaît, −0,35 étoile, le prédateur mange sur place puis reste repu 6 h. Les visiteurs qui regardent sont fascinés si le parc a au moins 3,5 étoiles, effrayés sinon (−5 de satisfaction). Chasse ratée : le prédateur souffle 1 h 30, la proie est secouée jusqu'au lendemain ; notification (au plus une toutes les 6 h par enclos).
- **Deux prédateurs d'espèces différentes** : pas de chasse mais des combats de territoire (même animation que les combats entre mâles) ; le plus grand l'emporte presque toujours, le vaincu peut être blessé ; trêve de 4 h.
- **Lagon** : le Mosasaure chasse sous l'eau, sans poursuite à l'écran (gerbe d'eau, issue immédiate, mêmes chances).
- **Panneau** : l'enclos indique qui chasse qui, à quelle fréquence et avec quelle chance de réussite ; la fiche d'un prédateur explique ce qu'il chasse.
- **Ordres de grandeur** (simulations de 4 jours) : un T-Rex avec trois Compsognathus en attrape trois ; un Allosaurus avec trois Triceratops en attrape deux ou trois ; un Velociraptor avec des Brachiosaures n'en attrape aucun et finit blessé.

## Tablette et téléphone

- **Deux doigts, la carte suit les doigts** : écarter ou rapprocher zoome, tourner fait pivoter la carte, glisser déplace, le tout en même temps. Le geste est résolu exactement en 3D : les deux points du sol saisis restent sous les doigts (rotation et position ajustées ensemble, en tenant compte de la perspective) ; le zoom suit l'écart des doigts à l'écran, pour qu'une rotation pure ne zoome pas. Mesuré : pincement sans aucun glissement, rotation à moins d'une demi-case près sous chaque doigt.
- **Incliner** : deux doigts glissés ensemble vers le haut ou le bas (reconnu dès les premiers pixels : mouvement vertical, écart constant).
- **Un doigt** déplace la vue ; un toucher sélectionne (seuil de 10 px au doigt, pour ne pas confondre avec un déplacement) ; un **appui long** affiche les informations sans sélectionner. Un geste à deux doigts annule l'action à un doigt commencée, et le doigt restant est ignoré jusqu'au relâchement : plus de construction ou de chemin posé par erreur en zoomant.
- **Construire au doigt** : un premier toucher montre l'aperçu (vert ou rouge, avec la raison), un toucher ailleurs le déplace, un toucher sur l'aperçu construit. Idem pour déplacer un bâtiment. La décoration se pose directement. Les chemins se tracent en glissant ; un simple toucher en pose un.
- **Boussole** (3D) : indique le nord ; un toucher remet le nord en haut et redresse la vue.
- **Mise en page** : barre du haut sur deux lignes au téléphone (étoiles remplacées par « ★ 2,1 », visiteurs masqués sous 400 px), compacte sur tablette ; tout ce qui se place sous la barre du haut ou au-dessus de la barre de construction suit leur hauteur réelle. Au téléphone, la minicarte démarre repliée, l'aide d'outil passe au-dessus de la barre de construction avec un bouton « ✕ Annuler » (au lieu de la touche Échap), et au plus trois notifications s'affichent. Téléphone à l'horizontale : barres réduites. Toucher l'onglet ouvert replie la barre de construction.
- **Divers** : zoom de la page bloqué pendant les gestes (Safari), cibles tactiles agrandies, pincement sur pavé tactile (Ctrl + molette) plus fin. Souris et clavier inchangés.
- **Vérifié** en émulation téléphone (375 × 812), tablette (768 × 1024) et téléphone à l'horizontale (812 × 375), avec des gestes simulés.

## Directeur du parc, chantiers, livraisons et naissances

- **Profil du joueur** : à chaque nouvelle partie (et une fois pour les anciennes sauvegardes), une fenêtre demande le nom, le genre (Femme, Homme, Autre) et l'avatar parmi six tenues : garde forestier·ère, paléontologue, vétérinaire, aventurier·ère, scientifique, pilote. Le genre change la coiffure, la silhouette, le nom de la tenue et le titre (« Directrice », « Directeur », ou aucun titre pour « Autre »). Le jeu est en pause pendant le choix. Un badge en haut à gauche affiche l'avatar et le nom ; un clic centre la vue sur lui. « Recommencer » propose le profil précédent.
- **Avatar sur la carte** : il se rend sur place à chaque action (construction, amélioration, déplacement, démolition, soins, améliorations d'un dinosaure, vente, commande d'un dinosaure), par le plus court chemin à pied (8 directions, en évitant l'eau, la roche et les bâtiments, puis lissé). Il accélère sur les longues distances pour qu'un trajet ne dépasse jamais 7 secondes de jeu, et court en se penchant. Sur place : coups de marteau (avec étincelles) sur un chantier, trousse de soins accroupi auprès d'un dinosaure, grands signes à l'hélicoptère. Sans ordre, il va superviser le chantier en cours le plus proche ; sinon il attend, son bloc-notes à la main. Un halo doré et son nom le signalent. L'avatar est **purement visuel** : les actions prennent effet tout de suite, pour qu'un trajet ne puisse jamais faire mourir un dinosaure malade ou rater une journée.
- **Chantiers** : construire ou améliorer prend du temps, en fonction du prix : 0,15 h + 0,16 h par tranche de 1 000 € (au plus 4,5 h de jeu ; une amélioration dure 10 % de plus). Exemples à vitesse normale : décoration ≈ 2 s, petit enclos ≈ 7 s, grand enclos ≈ 34 s, lagon ≈ 45 s. Un bâtiment en chantier sort de terre dans un échafaudage (bâches, planches, panneau), avec poussière, barre de progression et coups de marteau ; il n'est pas utilisable avant la fin (pas de visiteurs, pas de dinosaures). Pendant une amélioration, le bâtiment reste ouvert à son ancien niveau. Un chantier ne peut pas être déplacé.
- **Livraison par hélicoptère** : un dinosaure acheté est d'abord préparé (capture, mise en caisse), d'autant plus longtemps qu'il est cher : 0,3 h + 0,45 h × log10(prix / 500), soit ≈ 20 min de jeu pour un Compsognathus et ≈ 1 h 30 pour un T-Rex. L'hélicoptère arrive alors du côté de la mer, se met en vol stationnaire au-dessus de l'enclos, descend la caisse au bout d'un câble (souffle du rotor qui soulève la poussière), la pose, puis repart. Le dinosaure sort de la caisse. Sa place est réservée dès la commande. Plusieurs commandes pour un même enclos : les hélicoptères se suivent. Si l'enclos est démoli avant la livraison, le prix est remboursé. Le rotor s'entend en 3D (battement des pales, souffle, turbine).
- **Sexe et noms** : chaque dinosaure est mâle ou femelle (les anciens reçoivent un sexe au chargement), avec un nom qui lui va. À l'achat, le sexe est proposé pour former des couples dans l'enclos, et on peut le changer.
- **Reproduction** : un mâle et une femelle adultes de la même espèce, dans le même enclos, en bonne santé et heureux (bonheur moyen ≥ 50), ont un petit au bout de 2 jours (petites espèces), 3 jours (moyennes) ou 4 jours (grandes). La naissance a lieu en journée, à côté de la mère, s'il reste la place d'un adulte ; sinon un message invite à agrandir l'enclos. Le bébé fait 42 % de la taille adulte et grandit chaque jour jusqu'à l'âge adulte (2 à 4 jours). Il occupe la moitié de la place, mange moitié moins, attire un peu plus (+15 %) et vaut 40 % du prix s'il est vendu. Le panneau de l'enclos indique l'état de chaque couple.
- **Sauvegarde** : profil, position de l'avatar, chantiers, livraisons, naissances prévues, sexes et bébés sont enregistrés ; tout reprend où il en était.

## Formes organiques (fin de l'aspect « blocs »)

La grille des cases reste la règle du jeu (placement, chemins, collisions), mais elle n'est plus visible en 3D :
- **Chemins** : chaque case de chemin a un centre « lissé » (lissage laplacien des cases à deux voisins). Les escaliers deviennent des diagonales et les virages s'arrondissent. Le ruban pavé est le contour d'un champ de distance : union lissée de capsules entre ces centres, avec des congés arrondis aux carrefours et des bords légèrement irréguliers. Le contour est tracé par « marching squares » au cinquième de case. Le pavage est fait de pierres irrégulières (cellules de Voronoï dans le shader), avec un liseré sombre et une bande de terre piétinée sur les bords. Les visiteurs marchent sur ces centres lissés.
- **Enclos** : la clôture suit un contour très arrondi et légèrement ondulé, inscrit dans l'emprise (distance signée `DZ.encSDF`). Poteaux, lisses, câbles, vitres, panneaux et passerelle d'observation suivent la courbe. Le sol est aplani à l'intérieur et fondu au-delà, avec des taches de terre et d'herbe. Les angles de l'emprise restent naturels. Les dinosaures (marcheurs, volants, nageurs) restent dans cette forme.
- **Lagons** : bassin naturel aux berges en pente douce, dont la margelle, le garde-corps et les vitres suivent la courbe (rochers épars au niveau 1).
- **Rivages** : une distance signée à l'eau, calculée finement à la génération (mer, lac, rivières, mares), dessine des berges arrondies et des plages qui ne suivent plus la grille.
- **Biomes** : les frontières de couleur sont déformées par du bruit (domain warping) pour ne plus suivre la grille.

## Son et musique

- **Tout est synthétisé en direct** avec la Web Audio API : aucun fichier audio, aucun accès réseau.
- **Son 3D** : l'écouteur suit la caméra ; dinosaures, foule et éclaboussures sont placés dans l'espace (HRTF). La distance atténue et assourdit les sons (filtre d'absorption de l'air), si bien que dézoomer transforme le parc en rumeur lointaine.
- **Voix des 20 espèces**, synthétisées selon un modèle source-filtre, comme une vraie voix : une source vocale riche dont la hauteur tremble au gré d'un bruit lent (et non d'une oscillation régulière, qui sonnait électronique), avec sous-harmonique et souffle, passe dans une « gorge » dont les formants suivent l'ouverture de la gueule, puis un léger grain de saturation et un râle irrégulier. Les grands carnivores inspirent avant de rugir et expirent après ; les herbivores trapus s'ébrouent avant de mugir ; le vélociraptor ronronne en crépitant, aboie et claque des mâchoires ; les reptiles marins s'accompagnent de bulles. Par famille : rugissements gutturaux avec infrabasse, râle et grognement (T-Rex, Spinosaurus, Allosaurus, Carnotaurus), aboiements et cris stridents (Velociraptor), hululements crépitants (Dilophosaurus), gazouillis (Compsognathus), couinements (Dryosaurus, Psittacosaurus), appel de trompe dans une crête creuse simulée par un filtre en peigne (Parasaurolophus), mugissements et ébrouements (Triceratops, Stegosaurus, Ankylosaurus, Pachycephalosaurus), longues plaintes graves comme des chants de baleine (sauropodes), cris perçants (ptérosaures), grondements sous l'eau et chants (reptiles marins). Les dinosaures proches lancent aussi des cris d'humeur au hasard. Pas de bruits de pas : répétés en continu, ils devenaient lassants.
- **Ambiance selon le lieu** autour de la caméra (analysée trois fois par seconde) : vent en rafales et feuillage agité **seulement pendant l'orage** (un souffle permanent devenait vite pénible), vagues qui déferlent près de la mer, glouglous de la rivière, pluie en trois couches avec gouttes individuelles, tonnerre roulant, oiseaux variés (et plus nombreux à l'aube), appels exotiques dans la jungle, mouettes sur la côte, cigales aux heures chaudes, grillons, grenouilles et hiboux la nuit.
- **Visiteurs** : brouhaha de voix synthétiques (hommes, femmes, enfants, syllabes et voyelles variées), proportionnel à la foule proche ; rires d'enfants ; « Ooooh ! » collectif aux rugissements spectaculaires ; cris de peur pendant une évasion.
- **Bruitages retravaillés** : pluie faite d'impacts variés et de gouttes qui tombent dans les flaques (petites bulles), arrivant par vagues avec les rafales ; tonnerre avec crépitement de l'arc quand l'éclair est proche, grondement roulant en deux couches, infrabasse et long écho ; oiseaux en cinq chants (phrase flûtée, gazouillis, trille, roucoulement, appel en deux notes) avec leurs harmoniques ; grenouilles à gorge pulsée, hibou feutré, mouettes rauques ; foule faite d'un murmure de fond et de voix proches qui tremblent et respirent, rires soufflés, « Ooooh ! » répartis dans l'espace ; coups de maillet modélisés sur les vibrations d'une planche, éclaboussure en trois temps (impact, gerbe, gouttes), sirène passée par un haut-parleur. Les niveaux ont été équilibrés par rendu hors ligne.
- **Mixage** : bus musique, effets, ambiance et interface ; réverbération de salle générée (premières réflexions et queue qui s'assombrit) ; compresseur final avec marge contre la saturation. Volumes réglables dans le menu ☰ et conservés.
- **Musique** : six thèmes **originaux** d'esprit « grand film d'aventure », inspirés du style orchestral des films de dinosaures mais sans reprendre aucune mélodie existante (les thèmes de John Williams sont protégés). Un orchestre de synthèse (cordes, cors, cuivres, timbales, harpe, célesta, flûte, chœur, contrebasses, cymbale) joue des partitions écrites dans `js/music.js`, orchestrées automatiquement selon le style :
  - **L'Île des Géants** : thème principal majestueux (si bémol majeur, cors et cordes, timbales) ;
  - **Matin sur le parc** : pastoral, flûte et harpe ;
  - **Expédition** : aventure, ostinato de cordes, cuivres et timbales ;
  - **Nuit tropicale** : mystérieux, célesta, chœur feutré ;
  - **Alerte !** : tension pendant les orages violents et les évasions ;
  - **Émerveillement** : court thème avec chœur à chaque nouvelle espèce ou grand dinosaure.
  Le son de l'orchestre : chaque note est jouée par un pupitre de plusieurs voix légèrement désaccordées, réparties à gauche et à droite avec chacune leur vibrato, sur des spectres d'instruments doux (ondes périodiques calculées, aucune onde carrée ni dent de scie brute). Cordes et chœur montent lentement en legato ; harpe et célesta sont des cordes pincées et des cloches dont chaque harmonique s'éteint à son rythme ; les timbales ont les harmoniques inharmoniques d'une membrane. La musique passe par sa propre salle de concert (réverbération longue de 5 s avec pré-délai) et un filtre qui adoucit les aigus. Les arrangements évitent les ostinatos et roulements trop mécaniques, qui sonnaient « jeu vidéo bon marché ».
  Le chef d'orchestre choisit le thème selon l'heure et les événements, fond les transitions et laisse des silences entre les morceaux pour que l'ambiance respire. Le titre du morceau s'affiche discrètement ; le bouton 🎵 coupe la musique.

## Grande carte (192 × 136 cases)

- **« 30 fois plus grande »** a été compris comme 30 fois la **surface** : 192 × 136 = 26 112 cases contre 864 auparavant (environ 5,5 fois plus large et plus haute). Trente fois dans chaque dimension (plus de 750 000 cases) ne serait ni jouable ni fluide dans un navigateur.
- **Une nouvelle carte à chaque partie** : chaque nouvelle partie tire une graine au hasard, et la graine décide aussi de la disposition du domaine : mer à l'est ou à l'ouest, tracé de la côte et parfois une baie, épaisseur de la chaîne de montagnes au nord, parfois un massif isolé dans les terres, un ou deux lacs, rivière qui descend des montagnes jusqu'au lac puis serpente vers la mer à une hauteur variable, nombre d'étangs, côté de la jungle et quantité de collines. Toujours : montagnes au nord, entrée au sud dans une plaine sèche et plate. Vérifié sur 300 cartes : entrée toujours dégagée, 51 à 73 % de terrain constructible, environ 0,2 s de génération. Le paysage lointain en 3D et l'ambiance sonore suivent le côté de la mer.
- **Anciennes sauvegardes** : elles retrouvent exactement leur carte (génération 1, disposition d'origine : mer à l'est, lac à l'ouest). Les nouvelles parties enregistrent `mapGen: 2`.
- **Biomes** : chaîne de montagnes (sommets enneigés, vallées), mer avec plages, lacs alimentés par une rivière descendue des montagnes, puis une rivière qui serpente jusqu'à la mer, forêts, jungle (côté humide), collines, plaines (autour de l'entrée) et quelques étangs. Le relief (élévation par case) sert au rendu 3D ; les montagnes trop raides sont inconstructibles.
- **Entrée au sud**, au milieu d'une plaine dégagée : le joueur peut s'étendre dans toutes les directions et franchir les rivières par des ponts.
- **Arbres** (environ 5 000 à 7 000) : générés de façon déterministe par case selon le biome. La sauvegarde ne contient que la liste des cases défrichées, ce qui la garde légère (environ 50 Ko).
- **Minicarte** (en haut à droite) : biomes, chemins, bâtiments, dinosaures et cadre de la vue ; un clic y déplace la caméra. Touche `N` pour la réduire. Elle se masque quand le panneau d'informations est ouvert.
- **Échelle du temps** : les distances étant beaucoup plus grandes, une journée dure désormais 4 minutes en vitesse normale, les visiteurs marchent environ 24 cases par heure de jeu, et une vitesse « très rapide » (×8) a été ajoutée.
- **Enclos environ 4 fois plus grands** : petit 6 × 6, moyen 10 × 8, grand 14 × 10, volière 10 × 10, lagon 14 × 10. Ils accueillent un peu plus d'animaux (place 4 / 10 / 20 / 10 / 18) et coûtent un peu plus cher. Les dinosaures y ont beaucoup plus d'espace pour se promener.
- **Nouvelle sauvegarde (v2)** : les parties de l'ancienne petite carte ne peuvent pas être reprises sur la nouvelle ; elles restent dans le navigateur sous l'ancienne clé, sans être effacées.
- **Rendu 3D par tronçons** de 16 × 16 cases : seuls les tronçons visibles sont dessinés et seuls les tronçons modifiés sont reconstruits. Les arbres proches sont détaillés, les arbres lointains passent à une version simplifiée. La caméra va du gros plan (2 unités) à la vue de tout le domaine (175 unités), avec un paysage prolongé au-delà des bords et la mer jusqu'à l'horizon.

## Rendu 3D (WebGL 2)

- **Aucune bibliothèque** (pas de Three.js) : la contrainte initiale « sans dépendance externe ni accès réseau » est conservée. Le moteur 3D est écrit à la main dans `js/r3d/`, et le jeu s'ouvre toujours en double-cliquant sur `index.html`.
- **3D uniquement** : l'ancien rendu 2D (vue de dessus, sprites dessinés) a été supprimé pour alléger le jeu : moins de scripts à charger, une seule version de chaque nouveauté à dessiner. Ce que la 3D en utilisait encore a été regroupé dans `js/r3d/art.js` : apparence de chaque espèce (`DZ.DINO_ART`), couleur de la lumière selon l'heure, bulles d'humeur. Sans WebGL 2, le jeu ne démarre pas et l'écran de chargement explique pourquoi.
- **Coordonnées de l'interface** : `ui.js` parle en « pixels monde » (case × 48) ; le moteur convertit (écran ↔ carte, déplacement de la caméra, zoom, sélection).
- **Repère** : 1 case = 1 unité, x vers la droite, z vers le bas de la carte, y vers le haut.
- **Caméra orbitale** : glisser pour déplacer, molette pour zoomer de 2,2 à 42 unités (du gros plan sur un dinosaure à tout le parc), avec zoom fluide centré sur le curseur. L'inclinaison suit le zoom (rasante de près, plongeante de loin). Clic droit glissé ou `Ctrl` + glisser pour tourner et incliner, `[` `]` pour pivoter de 45°, `Début` pour recentrer.
- **Terrain** : maillage en relief (3 sommets par case) avec lit de rivière creusé ; le rivage est l'intersection naturelle entre le terrain et le plan d'eau. Une jungle vallonnée de 12 cases entoure le parc pour cacher les bords.
- **Matériaux procéduraux dans le shader** : écailles de la peau, herbe, dalles de pierre, bois, roche, feuillage, vitres éclairées la nuit. Les enseignes (« SOUVENIRS », « DINOZOO »…) viennent d'un atlas de textures dessiné une fois en 2D.
- **Lumière** : soleil qui se lève à l'est et se couche à l'ouest, ombres par carte d'ombre filtrée (PCF 3×3), ciel dégradé avec soleil et étoiles, brouillard, lumière ambiante ciel/sol, jusqu'à 16 lampes proches éclairant réellement la scène la nuit, plus des halos additifs.
- **Instanciation** : arbres (par espèce et variante), touffes d'herbe, visiteurs (corps et jambes animées, couleurs de vêtements, de peau et de cheveux par instance).
- **Dinosaures 3D** : les proportions, couleurs et attributs viennent des définitions de `DZ.DINO_ART` (`js/r3d/art.js`). Chaque pièce est un « loft » (sections elliptiques le long d'un axe) avec motif de peau ; tête et mâchoire séparées, yeux, dents, cornes, collerette, plaques, voile, massue, plumes. Animation : marche avec appuis alternés, rebond, queue qui ondule de côté, tête qui regarde autour, repas, repos, rugissement mâchoire ouverte, vol à battements d'ailes, nage ondulante sous l'eau.
- **Calque 2D** par-dessus la scène pour les bulles d'humeur, icônes, textes « +N € », pluie, éclairs, rayons de soleil et vignettage.
- **Vignettes du catalogue** rendues en 3D hors écran (cadrage automatique sur la boîte englobante).
- **Qualité** : élevée (ombres 2048, densité d'herbe et de jungle maximale), moyenne (ombres 1024, résolution 85 %), basse (sans ombres, résolution 70 %, moins de détails). Mesuré à 120 images/s (plafond de l'écran) sur un parc complet de 18 dinosaures et des centaines de visiteurs.

## Classement en ligne

- `api/scores.mjs` : fonction Vercel sans dépendance, qui parle à Upstash Redis par son API REST (`KV_REST_API_URL`, `KV_REST_API_TOKEN`). Un ensemble trié `dz:scores` (identifiant de partie → gains totaux) et un hachage `dz:run:<id>` par partie (nom, avatar, jour, gains, note, partie perdue). On garde les 1 000 meilleures parties ; la fonction renvoie les 50 premières et le rang de la partie du joueur.
- Chaque partie a un identifiant aléatoire (`s.runId`). Le score part à la fin de chaque journée et à la fin de la partie, en texte brut (pas de requête préalable CORS) : ça marche aussi depuis itch.io et depuis un fichier local. Hors ligne, le jeu continue sans classement.
- Le dépôt est public : n'importe qui peut écrire à l'API. Garde-fous : nom nettoyé (20 caractères), gains au plus 2,5 M€ par jour de jeu, une partie ne recule jamais et ne gagne pas plus que vraisemblable entre deux envois, 40 envois par adresse et par 10 minutes. Ce n'est pas un anti-triche complet.
- Les serveurs locaux (localhost, 127.0.0.1) n'envoient jamais de score : les parties de test ne polluent pas le classement.
- Le joueur peut ne pas participer (case dans la fenêtre du classement, réglage `leaderboard`).

## Langues

- Le texte source est le français. `DZ.L('Texte {0}', x)` renvoie la traduction de `js/lang-en.js` quand le jeu est en anglais. Les phrases accordées (genre, pluriel) ont une clé par variante.
- Les données (espèces, familles, bâtiments, avatars, niveaux d'enclos, noms des nouveaux dinosaures) sont remplacées au démarrage par `DZ.applyLang()`. La page (`index.html`) est traduite par `DZ.translateDom`.
- Nombres : espace et virgule en français, virgule des milliers et point en anglais (`U.fmt`, `U.dec`, `U.money` : « 12 000 € » / « €12,000 »).
- La langue se choisit dans la fenêtre de la première partie (proposée selon la langue du navigateur), puis dans le menu ; en changer sauvegarde et recharge la page.
- Contrôle : en anglais, `DZ.missing` liste les textes passés à `DZ.L` sans traduction.

## Avatars du directeur

- Toujours dessinés en code (`G.avatarMeshes`), mais plus détaillés : torse modelé (taille, poitrine, épaules arrondies), bras en deux segments avec mains (paume, doigts, pouce), jambes avec genoux, chaussures à semelle (bottes ou baskets), visage (yeux avec iris et pupille, paupières, sourcils, cils, nez, bouche, oreilles, menton).
- Tenues : poches à rabat, pattes d'épaule et insigne (garde), gilet et sacoche (paléontologue), blouse longue ouverte à revers et stéthoscope (vétérinaire), bretelles de sac à dos et bandana (aventurier·ère), lunettes (scientifique), combinaison à fermeture éclair, écussons, gants, col fourré et lunettes d'aviateur (pilote). Coiffures : queue-de-cheval, chignon, cheveux longs.
- Proportions et taille d'un visiteur (0,38 de haut, `G.AVATAR_SCALE`) : entrejambe à 46 % de la taille, épaules à 80 %, tête d'environ 13 %. Les jambes sont allongées et la tête réduite autour du menton dans `G.avatarMeshes`, qui renvoie les pivots (`hip`, `shY`) et le sommet de la tête (`top`) utilisés par le rendu de l'avatar, des vétérinaires et des vignettes.

## Vêtements des visiteurs

- Les six modèles Meshy de visiteurs ont des vêtements fixes dans leur texture. Le shader (matériau 16) les recolore : chaque visiteur reçoit un haut (20 couleurs) et un bas (12 couleurs) tirés de son numéro (`R.personTint`), appliqués selon la hauteur du sommet (haut entre 50 % et 80 % de la taille, bas entre 8 % et 48 %) en gardant les plis et les ombres de la texture.
- La peau n'est protégée que sur les bras et le bas des jambes (un tronc beige reste un vêtement), et les cheveux longs sombres dans le dos gardent leur couleur.

## Technique

- **Aucun module ES** : `type="module"` est bloqué en `file://` par la plupart des navigateurs. Les scripts sont donc chargés dans l'ordre et partagent un espace de noms global `DZ`. Le jeu s'ouvre en double-cliquant sur `index.html`.
- **Organisation** :
  - `js/config.js` : toutes les valeurs d'équilibrage (prix, revenus, attractivité, entretien, déblocages, événements) et la lumière du jour ;
  - `js/dinos.js` : données descriptives des espèces (nom, famille, régime, habitat, description) ;
  - `js/game.js`, `js/habitats.js`, `js/amenities.js`, `js/escapes.js`, `js/fences.js` : logique pure, sans DOM ni rendu (testable sous Node) ;
  - `js/r3d/*` : tout l'affichage 3D (voir « Rendu 3D ») ;
  - `js/ui.js`, `js/tutorial.js` : interface ; `js/audio.js` : sons ; `js/save.js` : sauvegarde ; `js/main.js` : démarrage et boucle.
- **Le rendu ne modifie jamais l'état du jeu**. Il écoute les événements du jeu (`spend`, `built`, `roar`…) pour ses effets (pièces, étincelles, tremblement).
- **Carte** : d'abord 36 × 24 cases, puis agrandie à 192 × 136 cases (voir « Grande carte »).
- **Qualité** (élevée / moyenne / basse) : choisie automatiquement au premier lancement, réduite automatiquement si le jeu passe sous ~38 images/s (sauf si le joueur l'a fixée dans le menu).
- **Visiteurs en groupes** : un « agent » est une famille de 1 à 4 personnes qui se déplace ensemble. Au-delà d'un plafond d'agents simultanés (selon la qualité), chaque groupe compte pour plusieurs visiteurs dans les recettes et le compteur : l'économie reste exacte et le jeu reste fluide avec des milliers de visiteurs par jour.
- **Déplacements** : champs de distance (BFS) sur les cases de chemin, un par destination, recalculés seulement quand le réseau change.
- **Sons** : entièrement synthétisés (Web Audio), voir « Son et musique ». Le contexte audio démarre au premier clic ou à la première touche, comme l'exigent les navigateurs.

## Gameplay

- **Temps** : une journée va de 6 h à minuit et dure 4 minutes en vitesse normale (×3 en rapide, ×8 en très rapide). Arrivées de 8 h à 17 h (pic vers midi), fermeture à 19 h 30. Le résumé s'affiche à minuit.
- **Fréquentation** : `(20 + 6 × attractivité^0,74) × facteur de note`. L'attractivité additionne les dinosaures (selon espèce, bonheur, soins, niveau de l'enclos), la diversité (bonus par espèce et par famille), les services et le décor, pondérée par la propreté. La prévision est recalculée chaque heure jusqu'à 17 h, pour qu'une nouveauté rapporte dès le jour même.
- **Rendements décroissants** : chaque individu supplémentaire d'une même espèce attire 20 % de moins que le précédent. Sans cela, entasser des Compsognathus bon marché rapportait plus que tout le reste ; la diversité est désormais récompensée.
- **Billet d'entrée** : 10 € + 3 € par étoile de note.
- **Note du parc** (0 à 5 ★) : moyenne lissée chaque soir de la satisfaction des visiteurs (45 %), de la propreté (15 %), de la diversité (15 %), du bien-être des dinosaures (15 %) et du niveau des enclos (10 %).
- **Visiteurs** : faim, envie d'aller aux toilettes, ennui ; ils choisissent les enclos selon leur attractivité et leur distance, vont au restaurant et aux toilettes quand le besoin presse, achètent des souvenirs après quelques enclos, puis repartent. Humeurs affichées : ravi, affamé, pressé, mécontent, effrayé (le simple « content » n'est pas affiché, pour ne pas encombrer l'écran).
- **Propreté** : après un repas, certains visiteurs jettent des déchets, sauf à portée d'une poubelle (3 cases). Une équipe de nuit en retire environ la moitié.
- **Tailles d'enclos** : petit (6 × 6), moyen (10 × 8), grand (14 × 10). Chaque espèce exige une taille minimale et occupe de la place ; un enclos amélioré offre ×1,5 puis ×2 de place. Les reptiles volants vont en **volière**, les marins en **lagon**.
- **Niveaux** : 3 pour chaque bâtiment améliorable. Enclos : palissade en bois → clôture électrifiée → murs de verre avec passerelle d'observation (volière : filet de corde → arches d'acier → dôme de verre ; lagon : bassin naturel → bassin bétonné → aquarium vitré).
- **Améliorations des dinosaures** : « Habitat enrichi » (+20 % d'attractivité, +12 de bonheur) et « Soins premium » (+15 %, +10 de bonheur, maladies moins fréquentes).
- **Cohabitation** : un prédateur ne cohabite qu'avec sa propre espèce. Un avertissement s'affiche à l'achat et dans le panneau de l'enclos ; tout l'enclos perd 20 de bonheur tant que le conflit dure. La prédation se joue pendant la journée (voir « Prédation »).
- **Compsognathus** : en réalité un petit carnivore, il est rangé ici avec les « petits herbivores » comme demandé, et considéré comme inoffensif (non prédateur).
- **Évasions** : voir « Évasions et fin de partie ».
- **Événements aléatoires** (45 % de chances par jour à partir du jour 3) : forte affluence (×1,6), orage (×0,55, pluie, brume et éclairs l'après-midi), dinosaure malade (à soigner sous 3 jours sinon il meurt), visite d'un critique (la note évolue selon la satisfaction du jour), mécène (don).
- **Jamais bloqué** : l'argent peut passer en négatif à cause de l'entretien, mais les visiteurs continuent à payer. Sous 2 500 €, la « Fondation paléontologique » verse une subvention de 8 000 € (au plus tous les 5 jours).
- **Déplacer** un bâtiment est gratuit (les dinosaures le suivent). **Démolir** rembourse 60 % de l'investissement (construction + améliorations), et 50 % de la valeur des dinosaures revendus.
- **Score** : jour atteint et gains totaux (recettes cumulées). Le meilleur score est conservé dans le navigateur (menu ☰ → Score).

## Équilibrage

Vérifié par une simulation automatique sous Node (un joueur « raisonnable » qui construit, diversifie et améliore) :

- jour 1 : ~180 visiteurs, ~4 000 € de bénéfice. Les premiers dinosaures se rentabilisent en 1 à 2 jours ;
- jours 10 à 20 : 400 à 1 700 visiteurs, 10 000 à 50 000 € par jour. Les grandes espèces demandent d'épargner ;
- toutes les espèces sont débloquées vers le jour 30 (T-Rex : jour 24 et 3,9 ★) ;
- fin de partie : plus de 100 000 € par jour, pour viser le maximum d'argent.

## Sauvegarde

- Sauvegarde automatique dans le `localStorage` chaque heure de jeu, chaque soir, et quand l'onglet est masqué ou fermé. Les visiteurs présents ne sont pas sauvegardés : une partie reprise en cours de journée repart sans visiteurs, et ils reviennent dans l'heure.
- Si le navigateur bloque le `localStorage` (navigation privée stricte), le jeu fonctionne mais ne sauvegarde pas.

## Limites connues

- Les modèles 3D sont entièrement générés par code (pas de modèles sculptés ni de textures photographiques) : ils sont crédibles et animés, mais restent stylisés.
- Les bulles d'humeur sont dessinées sur le calque 2D et ne sont donc pas masquées par les objets placés devant.
- Le jeu est pensé pour la souris et le clavier. Il reste utilisable sur mobile (glisser, pincer pour zoomer), mais l'interface y est plus serrée.
