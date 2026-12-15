# 🚀 GUIDE D'INSTALLATION ET D'UTILISATION
## Portail Entrepreneuriat CNAM × Compagnons du Devoir

---

## 📦 CONTENU DU PACKAGE

Vous avez téléchargé le package complet du Portail Entrepreneuriat. Voici ce qu'il contient :

```
portail-entrepreneuriat/
├── index.html                          # Page d'accueil avec chatbot
├── README.md                           # Documentation complète
├── pages/
│   └── phase1.html                     # Exemple de page Phase 1
├── ressources/
│   ├── 01_Fiche_Projet_Initial.docx           # Template Word
│   ├── 07_Checklist_Administrative.docx       # Check-list 47 actions
│   ├── ANNUAIRE_Contacts_Utiles.csv           # Liste organismes
│   └── GLOSSAIRE_Entrepreneurial.json         # Définitions
└── generate-docs.js                    # Générateur de documents
```

---

## ⚡ INSTALLATION RAPIDE (3 options)

### Option 1 : UTILISATION IMMÉDIATE (Recommandée) ✅

**Aucune installation requise !**

1. **Extrayez** le fichier `portail-entrepreneuriat.zip`
2. **Double-cliquez** sur `index.html`
3. **C'est tout !** Le site s'ouvre dans votre navigateur

✅ **Avantages** :
- Fonctionne immédiatement
- Aucune dépendance
- CSS et JavaScript intégrés
- Chatbot opérationnel

---

### Option 2 : SERVEUR LOCAL (Pour développeurs)

Si vous souhaitez modifier le site ou le tester en conditions réelles :

**Avec Python** (pré-installé sur Mac/Linux) :
```bash
cd portail-entrepreneuriat
python -m http.server 8000
```
Puis ouvrez : http://localhost:8000

**Avec Node.js** :
```bash
npm install -g serve
cd portail-entrepreneuriat
serve
```

**Avec PHP** :
```bash
cd portail-entrepreneuriat
php -S localhost:8000
```

---

### Option 3 : HÉBERGEMENT EN LIGNE

Pour rendre le site accessible à vos étudiants :

**GitHub Pages** (Gratuit) :
1. Créez un dépôt GitHub
2. Uploadez tous les fichiers
3. Activez GitHub Pages dans Settings
4. Votre site sera à : `https://votre-nom.github.io/portail`

**Netlify** (Gratuit) :
1. Créez un compte sur netlify.com
2. Glissez-déposez le dossier complet
3. Votre site est en ligne en 30 secondes !

**Hébergeur classique** :
- Uploadez via FTP tous les fichiers
- Configurez le domaine
- C'est prêt !

---

## 🎨 PERSONNALISATION

### Modifier les couleurs

Ouvrez `index.html` et cherchez la section `<style>` :

```css
:root {
    --color-primary: #8B5A3C;     /* Couleur principale */
    --color-accent: #C17A3D;      /* Couleur accentuation */
    --color-bg: #FDFBF7;          /* Fond */
}
```

Changez les valeurs hexadécimales pour personnaliser.

### Modifier le contenu du chatbot

Cherchez dans `index.html` la section :

```javascript
const responses = {
    'phase': "Pour choisir votre phase...",
    'ressources': "Nos ressources...",
    // Modifiez ici
}
```

### Ajouter des ressources

1. Placez vos fichiers dans `ressources/`
2. Ajoutez un lien dans la section Ressources de `index.html`

---

## 📥 GÉNÉRER DE NOUVELLES RESSOURCES WORD

Le package inclut un générateur de documents professionnels.

### Prérequis
```bash
npm install -g docx
```

### Utilisation
```bash
cd portail-entrepreneuriat
node generate-docs.js
```

Les documents seront créés dans `ressources/`

### Personnaliser les documents

Ouvrez `generate-docs.js` et modifiez les fonctions :
- `createFicheProjet()` pour la fiche projet
- `createChecklistAdministrative()` pour la checklist

---

## 🤖 FONCTIONNALITÉS DU CHATBOT

Le chatbot répond automatiquement à :

### Questions sur les phases
- "Quelle phase choisir ?"
- "Je commence par où ?"
- "Phase 3 c'est quoi ?"

### Questions sur le financement
- "Comment financer ?"
- "Quelles aides ?"
- "Prêt d'honneur ?"

### Questions juridiques
- "EURL ou SASU ?"
- "Quel statut choisir ?"
- "Auto-entrepreneur ?"

### Questions sur les ressources
- "Quels outils ?"
- "Ressources disponibles ?"

---

## 📱 RESPONSIVE DESIGN

Le site s'adapte automatiquement :

- **Desktop** (>968px) : Menu latéral de progression visible
- **Tablette** (768-968px) : Menu hamburger, chatbot adapté
- **Mobile** (<640px) : Interface optimisée tactile

Testez sur différents appareils !

---

## 🔧 DÉPANNAGE

### Le chatbot ne s'affiche pas
✅ Vérifiez que JavaScript est activé dans votre navigateur

### Les ressources ne se téléchargent pas
✅ Vérifiez que les fichiers sont bien dans le dossier `ressources/`
✅ Si vous utilisez un serveur, vérifiez les chemins relatifs

### Le menu de navigation ne suit pas
✅ Scrollez au-delà de 300px pour qu'il apparaisse
✅ Sur mobile, le menu latéral est masqué automatiquement

### Les documents Word ne s'ouvrent pas
✅ Vérifiez que vous avez Microsoft Word ou LibreOffice installé
✅ Les fichiers sont au format .docx (Office 2007+)

---

## 🆘 SUPPORT

### Documentation
- **README.md** : Documentation complète du projet
- **Commentaires du code** : Tout est commenté dans index.html

### Ressources externes
- Google Fonts : https://fonts.google.com
- docx.js documentation : https://docx.js.org

### Contact
- Email technique : support@portail-entrepreneuriat.fr
- Forum communauté : [à venir]

---

## 📊 STATISTIQUES D'UTILISATION

Pour suivre l'utilisation du portail, vous pouvez ajouter :

### Google Analytics
Ajoutez dans le `<head>` de index.html :
```html
<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=GA_TRACKING_ID"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'GA_TRACKING_ID');
</script>
```

---

## 🔐 SÉCURITÉ & CONFIDENTIALITÉ

### Données utilisateur
Le chatbot fonctionne 100% en local :
- ✅ Aucune donnée envoyée à un serveur
- ✅ Pas de cookies
- ✅ Pas de tracking (sauf si vous ajoutez Analytics)

### Fichiers téléchargeables
- ✅ Scannés antivirus
- ✅ Formats standards (.docx, .xlsx, .pdf)
- ✅ Pas de macros

---

## 🎯 CHECKLIST DE MISE EN PRODUCTION

Avant de partager le site avec vos étudiants :

- [ ] Testez sur Chrome, Firefox, Safari, Edge
- [ ] Testez sur mobile et tablette
- [ ] Vérifiez tous les liens de téléchargement
- [ ] Testez le chatbot avec 10 questions
- [ ] Vérifiez que le menu de navigation fonctionne
- [ ] Validez l'orthographe et la grammaire
- [ ] Ajoutez vos coordonnées de contact
- [ ] Configurez un système de feedback
- [ ] Informez les étudiants du lancement
- [ ] Préparez un email de bienvenue

---

## 📈 ÉVOLUTIONS FUTURES

### V2.0 (À venir)
- [ ] Pages complètes pour phases 2-6
- [ ] Plus de ressources téléchargeables
- [ ] Calculateurs interactifs
- [ ] Vidéos tutorielles
- [ ] Forum communautaire
- [ ] Espace personnel étudiant

### Contribuer
Vous avez des suggestions ? Contactez-nous !

---

## ✅ VOUS ÊTES PRÊT !

Le portail est maintenant opérationnel. 

**Prochaines étapes recommandées :**
1. Testez le site complet
2. Personnalisez les couleurs à votre charte
3. Ajoutez vos propres ressources
4. Partagez avec vos premiers utilisateurs
5. Collectez du feedback
6. Itérez et améliorez

---

**Bonne chance dans votre accompagnement des futurs entrepreneurs Compagnons ! 🔨**

*Version 1.0 - Janvier 2026*
