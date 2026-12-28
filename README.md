# HA Flexfr Sensor Card

Carte capteur illustrée en 3D pour Home Assistant. Un capteur numérique affiche vos vraies mesures sur son écran, devant la pièce floutée. Les portes, les fenêtres et les détecteurs de mouvement ont chacun leur décor, qui suit leur état. L'historique s'ouvre en dessous.

Le jour :

![Six cartes de jour : salon, salle de bain, capteur indisponible, porte, fenêtre et mouvement](docs/jour.png)

La nuit, en thème sombre :

![Les six mêmes cartes de nuit](docs/nuit.png)

Sur téléphone :

<img src="docs/telephone.png" alt="La carte du salon sur téléphone, historique ouvert" width="320">

## Utilisation

- **Toucher le bandeau** ouvre ou ferme les mesures et l'historique.
- **Toucher une mesure** l'affiche sur l'écran du capteur et dans l'historique.
- **24 h et 7 jours** changent la période de l'historique.
- **Glisser le doigt sur la courbe** donne la valeur et l'heure de chaque point.
- **Toucher le titre de l'historique** ouvre la fiche détaillée de Home Assistant.
- Les cinq feuilles de l'écran apparaissent si la carte contient une mesure de COV. Cinq feuilles pleines veulent dire que l'air est excellent, une seule qu'il est mauvais. Les paliers sont ceux de l'agence allemande de l'environnement : 65, 220, 660 et 2200 ppb.
- Le décor passe du jour à la nuit avec l'entité `sun.sun`.
- Un capteur indisponible est affiché en gris, sans aucune valeur.

L'historique vient de l'enregistreur de Home Assistant. Il est limité à la durée que vous y conservez, dix jours par défaut.

La carte fonctionne avec les entités `sensor` et `binary_sensor`, que le capteur soit en Zigbee, en wifi ou en MQTT.

## Installation

### Home Assistant 2026.11 ou plus récent

HACS est intégré à Home Assistant sous le nom de Marketplace.

1. Ouvrez **Paramètres > Marketplace**.
2. En haut à droite, choisissez l'ajout par lien GitHub (« Add from link » en anglais).
3. Collez `https://github.com/FR-FVAUTIER/ha-flexfr-sensor-card`. Si un type est demandé, choisissez **Dashboard**.
4. Ouvrez **HA Flexfr Sensor Card** dans la liste, puis installez-la.
5. Rechargez la page du navigateur.

### Versions plus anciennes, avec HACS

1. Ouvrez **HACS**, puis le menu à trois points et **Dépôts personnalisés**.
2. Collez `https://github.com/FR-FVAUTIER/ha-flexfr-sensor-card` avec le type **Dashboard**.
3. Ouvrez **HA Flexfr Sensor Card**, téléchargez-la, puis rechargez la page du navigateur.

## Configuration

Dans votre dashboard, passez en mode édition, ajoutez une carte et cherchez **Flexfr Sensor Card**. Tout se règle dans l'éditeur visuel. En YAML, pour un capteur numérique :

```yaml
type: custom:flexfr-sensor-card
entities:
  - sensor.salon_temperature
  - sensor.salon_humidite
  - sensor.salon_cov
battery: sensor.salon_pile
```

Pour une porte, une fenêtre ou un détecteur de mouvement, une carte par capteur :

```yaml
type: custom:flexfr-sensor-card
entities:
  - binary_sensor.porte_entree
```

| Option | Défaut | Rôle |
|---|---|---|
| `entities` | obligatoire | Les mesures d'un capteur (`sensor`), ou un seul `binary_sensor`. La première mesure s'affiche en grand sur l'écran |
| `name` | nom de la zone, ou de l'entité | Nom affiché |
| `scene` | automatique | Décor. Mesures : `living`, `bedroom`, `kitchen` ou `bathroom`, choisi d'après le nom de la zone. Autres : `door`, `window` ou `motion`, choisi d'après le type du capteur |
| `battery` | aucune | Capteur de pile. Une alerte apparaît sur le bandeau à 15 % ou moins |
| `expanded` | `false` | `true` ouvre l'historique au chargement |
| `animation` | `true` | `false` supprime les animations |

Température, humidité, CO₂, COV, pression, luminosité et particules ont leur couleur et leur icône. Toute autre mesure s'affiche avec le nom de son entité.

## Tests

Testé avec Home Assistant 2026.2.3 et 2026.12.3, avec des capteurs et un historique de test. Les captures montrent ces capteurs.

## Développement

```sh
npm ci
npm run check   # types
npm test        # calculs : états, historique, graphiques, écran
npm run build   # produit dist/ha-flexfr-sensor-card.js
```

`dist/ha-flexfr-sensor-card.js` est versionné, car c'est le fichier que HACS installe. Les images des décors sont calculées par `tools/scenes/render.mjs`.
