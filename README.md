# Duragri

<Une phrase : un jeu de société qui sensibilise les adolescents à l'agriculture durable, et son application web de comptage de points.>

Projet réalisé dans le cadre du cours LBIRA2230 (Projet interdisciplinaire) - Université Catholique de Louvain, 2025-2026.

**Application en ligne :** [Duragri](https://duragri-admin.github.io/duragri/)

## Le jeu

<En 5 à 10 lignes: le but pédagogique, les équipes, les trois dimensions (environnementale, sociale, économique), les 5 tours de 5 ans, les cartes action, les événements (atouts et contraintes), les jokers.>

Le score final d'une équipe est la moyenne géométrique de ses trois scores :
`score = (environnement x social x économique)^(1/3)`.
Chaque score démarre à 8 et reste borné entre 0 et 20.

## Utiliser l'application

<Les étapes pour l'animateur : choisir le nombre d'équipes et leurs noms, choisir l'option de jokers, saisir les cartes jouées par chaque équipe tour après tour, ajouter l'événement du tour, lire le classement. Mentionner que la partie est sauvegardée dans le navigateur et que « Nouvelle partie » l'efface.>

### Lancer le site en local

Le site est statique (HTML, CSS, JavaScript), sans serveur ni installation. Comme il charge `data/cartes.json` avec `fetch`, il faut le servir en HTTP (ouvrir `index.html` directement ne suffit pas) :

- avec VS CODE : extension **Live Server**, puis "Go Live";
- ou avec Python : `python -m http.server`, puis ouvrir `http://localhost:8000`.

## Structure du dépôt
```
index.html        page unique de l'application
css/style.css     mise en forme
js/rules.js       moteur de règles (calcul des scores, cartes jouables)
js/main.js        interface (affichage, événements, sauvegarde)
data/cartes.json  toutes les cartes du jeu
```

## Les données : `data/cartes.json`

Le contenu du jeu est séparé du code : modifier une carte ne demande pas de toucher au JavaScript.

### Structure du fichier

`meta` (version, source), `dimensions` (les trois axes) et `cartes` (la liste des cartes).

### Champs d'une carte

| Champ | Description |
|---|---|
| `id` | Identifiant unique (nombre). |
| `type` | `action`, `joker`, `atout` ou `contrainte`. |
| `dimension` | `environnement`, `social` ou `economique`. Seulement pour les actions et les jokers. |
| `titre`, `definition` | Textes affichés. |
| `effets` | Effets sur les scores : `tour1` et, si la carte évolue, `tour2`. |
| `prerequis` | Conditions pour jouer la carte (voir plus bas). |
| `exclusions` | Cartes que celle-ci rend injouables (voir plus bas). |
| `effet_special` | Texte d'un effet qui ne se calcule pas (cartes 104, 201, jokers). |
| `justification` | Justification des effets, un texte par axe. |

### Conventions

- Un champ absent signifie « non applicable ». Il n'y a pas de bloc rempli de zéros pour dire « pas d'effet ».
- Un bloc `tour1` ou `tour2` présent doit être complet : les trois axes.
- `tour1` s'applique au tour où la carte est jouée. `tour2`, s'il existe, s'applique au tour suivant et s'ajoute à `tour1`.
- Les effets cumulés d'une carte restent dans l'intervalle [-2, +2] par axe. Exceptions assumées : les contraintes 101 et 102 (économique : -3).
- Les cartes sont rejouables, sauf celles qui figurent dans leur propre liste `exclusions` (par exemple la 46).

### Prérequis

`prerequis` peut contenir :
- `tous` : toutes ces cartes doivent avoir été jouées (ET) ;
- `un_parmi` : au moins une de ces cartes doit avoir été jouée (OU).

Pour une carte **événement**, `prerequis` a un autre sens : l'événement n'affecte que les équipes qui remplissent la condition (la contrainte 101 ne touche que les équipes ayant joué la carte 41 ou 42).

### Exclusions

`exclusions` d'une carte X : liste des cartes que X rend **injouables** pour la suite (le tour en cours et les suivants). Exemple : la conversion au bio (51) exclut les cartes sur les engrais et pesticides (23, 24, 32).

La règle dépend de l'ordre de jeu : la carte 21 exclut la 22, mais la 22 n'exclut pas la 21. Jouer la 22 avant la 21 reste donc possible.

### Jokers

Les jokers (12, 33, 54, un par dimension) permettent de copier une carte d'une autre équipe :
- la carte copiée est une carte **action** de la même dimension que le joker, jouée par une autre équipe à un **tour déjà terminé** ;
- l'équipe doit avoir le droit de jouer la carte copiée ;
- la carte copiée entre dans l'historique de l'équipe : elle compte pour les prérequis et les exclusions ;
- mode d'option : sans joker, un joker par catégorie (chaque joker une seule fois par équipe) ou jokers illimités.

## Le moteur de règles : `js/rules.js`

Il est indépendant de l'interface et ne manipule que des données. Une carte jouée s'écrit `{id, round}`, avec en plus `copyOf` pour un joker.

| Fonction | Rôle |
|---|---|
| `canPlay(card, history, cards)` | Dit si une carte peut être jouée, d'après l'historique de l'équipe. |
| `playedIds(plays)` | Liste des cartes de l'historique, copies de jokers comprises. |
| `addEffects(scores, effects)` | Ajoute des effets à des scores, bornés entre 0 et 20. |
| `roundEffects(plays, cards, round)` | Effets cumulés d'un tour (`tour1` des cartes de ce tour et `tour2` de celles du tour précédent). |
| `scoresByRound(plays, cards)` | Scores au départ puis à la fin de chaque tour. |
| `finalScore(scores)` | Moyenne géométrique des trois scores. |

## Modifier ou ajouter des cartes

<Les étapes : modifier `data/cartes.json`, respecter les conventions ci-dessus, recharger le site en local pour vérifier. Mentionner que les propositions passent par une pull request ou une issue.>

## Licence

Ce projet (jeu, cartes, textes, code et site) est publié sous licence
**Creative Commons Attribution - Pas d'Utilisation Commerciale - Partage dans les Mêmes Conditions 4.0 International** (CC BY-NC-SA 4.0).

Vous êtes libre de partager et d'adapter ce projet, aux conditions suivantes :

- **Attribution** : citez les auteurs (<noms>), donnez un lien vers la licence et indiquez si vous avez modifié le projet.
- **Pas d'utilisation commerciale** : vous ne pouvez pas utiliser ce projet à des fins commerciales.
- **Partage dans les mêmes conditions** : si vous modifiez ou prolongez le projet, vous devez diffuser votre version sous la même licence.

Texte complet : fichier [LICENSE](LICENSE) ou https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr

**Pour citer ce projet :** Jonniaux A., Mullens V., Ntale E., Peters-Dickie P-A., Serckx T., *Duragri : un jeu pour sensibiliser à l'agriculture durable*, 2026, https://github.com/duragri-admin/duragri, CC BY-NC-SA 4.0.

## Auteurs

<Les noms de l'équipe, l'encadrement, et les remerciements.>

