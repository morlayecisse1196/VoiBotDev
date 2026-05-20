// ─── Données des cartes d'enseignement ────────────────────────────────────────
// frDescription  → affiché en français sur la carte
// pulaarText     → envoyé à POST /api/voice/speak pour synthèse TTS en Pulaar
//                  Rédigé en Pulaar sénégalais simple, phrases courtes,
//                  rythme modéré pour un auditeur non alphabétisé.
// image          → clé sans extension (servie depuis /images/{key}.jpg)

export const DOCUMENT_CARDS = [
  {
    key: 'acte_naissance',
    title: "Acte de Naissance",
    subtitle: "Le premier document officiel d'une personne",
    frDescription:
      "L'acte de naissance est le document officiel qui prouve votre existence et votre identité. " +
      "Sans lui, vous ne pouvez pas obtenir une carte d'identité, un passeport ou scolariser vos enfants. " +
      "Il doit être déclaré à la mairie dans les 45 jours qui suivent la naissance.",
    pulaarText:
      "Takkaare wuurndam ko takaari mawɗo fow. " +
      "Ko ɗum hasnitii ko a wuurii e aduna. " +
      "So a nattii mum, a waawaa naatde ɓiy maa duɗal, ɗum wala pasepoor wala karteyel kisal. " +
      "Nde ɓiy jibinaa, ɗum windanaa to maayirde e balɗe capanɗe nay e joy.",
    image: 'acte_naissance',
    demCode: 'DEM-01',
    category: 'État Civil',
    colorClass: 'from-blue-500 to-blue-600',
    emoji: '👶',
  },
  {
    key: 'acte_mariage',
    title: "Acte de Mariage",
    subtitle: "L'union officielle devant la loi",
    frDescription:
      "L'acte de mariage officialise votre union civile devant la loi sénégalaise. " +
      "Il est nécessaire pour obtenir un livret de famille, pour la succession et pour les droits de votre conjoint. " +
      "Le mariage civil à la mairie est obligatoire avant le mariage religieux.",
    pulaarText:
      "Takkaare dewgal ko takaari hasnitiingo dewgal maa e ley laawol leydi. " +
      "Ko ɗum hasnitii ko a nawi. " +
      "Ko ɗum nanitintaa ɓiɓɓe maa e hakke maɓɓe e ley laawol. " +
      "Dewgal ley maayirde fota waɗeede eeraango dewgal diine.",
    image: 'acte_mariage',
    demCode: 'DEM-03',
    category: 'État Civil',
    colorClass: 'from-purple-500 to-purple-600',
    emoji: '💍',
  },
  {
    key: 'acte_deces',
    title: "Acte de Décès",
    subtitle: "Déclarer le décès d'un proche",
    frDescription:
      "L'acte de décès doit être déclaré à la mairie dans les 45 jours suivant le décès. " +
      "Il est indispensable pour régler les questions d'héritage, fermer les comptes bancaires " +
      "et effectuer les démarches administratives après un deuil.",
    pulaarText:
      "So goɗɗo e galle maa maayii, ɗum windanaa to maayirde e balɗe capanɗe nay e joy. " +
      "Takkaare maayde ko takaari haɓɓata ko foti waɗeede caggal maayde. " +
      "So a nattii mum, a waawaa dillinde ko maayɗo ɗoon yilliino.",
    image: 'acte_deces',
    demCode: 'DEM-04',
    category: 'État Civil',
    colorClass: 'from-red-500 to-red-600',
    emoji: '🕊️',
  },
  {
    key: 'certificat_residence',
    title: "Certificat de Résidence",
    subtitle: "Prouver où vous habitez",
    frDescription:
      "Le certificat de résidence prouve officiellement que vous habitez à une adresse précise. " +
      "Il est obligatoire pour s'inscrire à l'école, ouvrir un compte bancaire, " +
      "voter et effectuer de nombreuses démarches administratives.",
    pulaarText:
      "Sertifika suudu ko takaari hasnitiingo ko a wuuri to wuro ɗoo e ley laawol. " +
      "Ko ɗum naatnitirnoo gaa a naata ɓiy duɗal, wala udditde konte banke. " +
      "Ɗum muɓɓanaa to maayirde wuro maa.",
    image: 'certificat_residence',
    demCode: 'DEM-08',
    category: 'Résidence',
    colorClass: 'from-green-500 to-emerald-600',
    emoji: '🏠',
  },
  {
    key: 'carte_identite',
    title: "Carte Nationale d'Identité",
    subtitle: "Votre identité officielle de citoyen",
    frDescription:
      "La carte nationale d'identité est le document le plus important pour un citoyen sénégalais. " +
      "Elle vous identifie officiellement, vous permet de voyager dans la CEDEAO " +
      "et est requise pour toutes les démarches administratives et les transactions officielles.",
    pulaarText:
      "Karteyel kisal ko takaari mawɗo tigi rigi fow. " +
      "Ko ɗum hasnitii ko a Senegaalnaaɗo. " +
      "Ko ɗum naatnitirnoo e cosgol fow e leyɗe CEDEAO. " +
      "So a nattii mum, a waawaa dillinde mum nder leydi Senegaal.",
    image: 'carte_identite',
    demCode: 'DEM-07',
    category: 'Identité',
    colorClass: 'from-orange-500 to-amber-600',
    emoji: '🪪',
  },
  {
    key: 'certificat_naissance',
    title: "Certificat de Naissance",
    subtitle: "Pour les écoles et les hôpitaux",
    frDescription:
      "Le certificat de naissance est un extrait simplifié de l'acte de naissance. " +
      "Il est demandé par les écoles lors des inscriptions, les hôpitaux, " +
      "et pour certains voyages. Il se retire facilement à la mairie du lieu de naissance.",
    pulaarText:
      "Sertifika jibinde ko coodgal gam takkaare wuurndam. " +
      "Ko ɗum duɗe e hospitaaji mbaɗi fow gaa ɓiy naata. " +
      "Ɗum muɓɓanaa fahin to maayirde ko a jibinaa toon.",
    image: 'certificat_naissance',
    demCode: 'DEM-02',
    category: 'État Civil',
    colorClass: 'from-teal-500 to-cyan-600',
    emoji: '📜',
  },
  {
    key: 'certificat_celibat',
    title: "Certificat de Célibat",
    subtitle: "Prouver que vous êtes non marié",
    frDescription:
      "Le certificat de célibat prouve que vous n'êtes pas marié légalement. " +
      "Il est souvent requis lors d'un mariage à la mairie, pour certaines démarches notariales " +
      "ou pour des visas. Il se demande à la mairie de votre lieu de résidence.",
    pulaarText:
      "Sertifika celibaa ko takaari hasnitiingo ko a dawi taa pati e ley laawol. " +
      "Ko ɗum naatnitirnoo gaa a daw naata dewgal to maayirde. " +
      "Ɗum muɓɓanaa to maayirde wuro maa.",
    image: 'certificat_celibat',
    demCode: 'DEM-05',
    category: 'État Civil',
    colorClass: 'from-pink-500 to-rose-600',
    emoji: '💛',
  },
  {
    key: 'livret_famille',
    title: "Livret de Famille",
    subtitle: "Tous les membres de votre famille",
    frDescription:
      "Le livret de famille regroupe sur un seul document officiel tous les membres de votre famille : " +
      "les parents, les enfants, et les éventuels décès. Il est délivré lors du mariage civil " +
      "et mis à jour à chaque naissance ou décès dans la famille.",
    pulaarText:
      "Kaaɗol galle ko takaari mawɗo mawningo yimɓe galle maa fow e juɓɓule mum en. " +
      "Ko ɗum hasnitii ko baaba e inna e ɓiɓɓe. " +
      "Ɗum muɓɓanaa caggal dewgal to maayirde. " +
      "Nde ɓiy jibinii wala goɗɗo maayii, ɗum updatirnaa toon.",
    image: 'livret_famille',
    demCode: null,
    category: 'État Civil',
    colorClass: 'from-indigo-500 to-violet-600',
    emoji: '👨‍👩‍👧',
  },
  {
    key: 'mairie_exterieur',
    title: "La Mairie — Votre maison",
    subtitle: "Où faire toutes vos démarches",
    frDescription:
      "La mairie est le lieu officiel pour toutes vos démarches administratives au Sénégal. " +
      "Elle est ouverte du lundi au vendredi. Vous pouvez y faire les déclarations de naissance, " +
      "de mariage, de décès, et obtenir tous vos certificats et actes officiels.",
    pulaarText:
      "Maayirde ko suudu leydi. Toon a waawi muɓɓude takkaare maa fow. " +
      "Ko toon a windanaa jibinde, maayde e dewgal. " +
      "Ɗum udditaa Altine haa Aljumaa. " +
      "Natt to maayirde wuro maa fow ko a faɗɗii.",
    image: 'mairie_exterieur',
    demCode: null,
    category: 'Informations',
    colorClass: 'from-slate-600 to-slate-700',
    emoji: '🏛️',
  },
]

export const CATEGORIES = [
  { key: 'all',         label: 'Tout',          emoji: '✨' },
  { key: 'État Civil',  label: 'État Civil',     emoji: '📄' },
  { key: 'Résidence',   label: 'Résidence',      emoji: '🏠' },
  { key: 'Identité',    label: 'Identité',       emoji: '🪪' },
  { key: 'Informations',label: 'Informations',   emoji: 'ℹ️' },
]
