
export type Language = "ar" | "fr";

export const content = {
  ar: {
    nav: { home: "الرئيسية", about: "من نحن", services: "خدماتنا", sectors: "القطاعات", projects: "أعمالنا", gallery: "معرض الصور", contact: "اتصل بنا" },
    common: {
      quote: "اطلب عرض سعر", discover: "اكتشف خدماتنا", allServices: "جميع الخدمات", learnMore: "اكتشف المزيد",
      contactTitle: "لنتحدث عن مشروعك", contactText: "أرسل تفاصيل احتياجك، وسنتواصل معك لمناقشة الخدمة الأنسب.",
      noProjectsTitle: "الأعمال قيد الإضافة",
      noProjects: "سيتم عرض الأعمال بعد اعتماد الصور والمعلومات والتأكد من إمكانية نشرها.",
      formPending: "سيتم تفعيل استقبال الطلبات بعد ربط البريد الرسمي ونقطة إرسال آمنة.",
      send: "إرسال طلب عرض السعر", sending: "جارٍ إرسال الطلب...", sent: "تم إرسال طلبك بنجاح. شكراً لثقتك.",
      failed: "تعذر إرسال الطلب حالياً. يرجى المحاولة لاحقاً أو استخدام وسائل الاتصال المباشرة.",
      viewDetails: "عرض التفاصيل",
    },
    home: {
      eyebrow: "DMC GROUP · خدمات المباني والعقارات",
      titleA: "نعتني بالمكان،", titleB: "ونحافظ على قيمته.",
      description: "حلول متكاملة للتنظيف والبناء والصيانة والخدمات العقارية، مصممة لتلبية احتياجات الفنادق والمباني والمشاريع.",
      trust: "خدمات عملية، وتنفيذ يراعي طبيعة كل مساحة واحتياجاتها.",
      servicesEyebrow: "ماذا نقدم", servicesTitle: "خدمات تغطي احتياجات المكان",
      servicesText: "من النظافة اليومية إلى أعمال التهيئة والصيانة، نساعد على الحفاظ على جودة المباني ومرافقها.",
      sectorsEyebrow: "نعمل مع", sectorsTitle: "قطاعات ومساحات متعددة",
      sectorsText: "نكيّف نطاق الخدمة وفق طبيعة المنشأة ومتطلبات المشروع.",
      aboutEyebrow: "عن DMC Group", aboutTitle: "شريك يهتم بالتفاصيل",
      aboutText: "نؤمن أن جودة المكان تبدأ من العناية بتفاصيله، وأن الالتزام والسلامة والتنظيم عناصر أساسية في كل تدخل.",
      aboutLink: "تعرف على الشركة",
      closingTitle: "هل تبحث عن شريك لخدمات مبناك؟",
      closingText: "شاركنا احتياجاتك لنناقش نطاق العمل والحل المناسب.",
    },
    pages: {
      about: { eyebrow: "من نحن", title: "عناية متكاملة بالمباني والمساحات", intro: "تقدم DMC Group خدمات في التنظيف والبناء والتهيئة والصيانة والخدمات العقارية، مع مراعاة طبيعة كل منشأة ومتطلبات كل مشروع.", sectionTitle: "كيف نعمل", sectionText: "نبدأ بفهم احتياجات العميل وطبيعة الموقع، ثم تحديد نطاق التدخل والخدمات المناسبة وفق الإمكانات والاختصاصات المتوفرة." },
      services: { eyebrow: "خدماتنا", title: "حلول عملية لكل مساحة", intro: "مجموعة من الخدمات المترابطة لدعم نظافة المباني وجودة مرافقها وتجديد مساحاتها." },
      sectors: { eyebrow: "القطاعات التي نخدمها", title: "خدمات مصممة لطبيعة كل منشأة", intro: "نراعي اختلاف متطلبات الفنادق والمباني السكنية والتجارية والمشاريع العقارية عند تحديد نطاق العمل." },
      projects: { eyebrow: "أعمالنا", title: "الجودة تظهر في التفاصيل", intro: "مساحة مخصصة لعرض المشاريع والأعمال المنجزة بعد توفر المواد المعتمدة وموافقة أصحابها على النشر." },
      gallery: { eyebrow: "معرض الصور", title: "مساحات العمل والتفاصيل", intro: "لقطات من الخدمات والمساحات والمشاريع التي نعمل عليها. ستُضاف الصور المعتمدة تباعاً." },
      contact: { eyebrow: "اتصل بنا", title: "أخبرنا بما يحتاجه مشروعك", intro: "املأ بيانات الطلب، وحدد الخدمة والموقع، وأضف أي صور تساعد على فهم احتياجك." },
    },
    services: [
      { id: "cleaning", number: "01", title: "خدمات التنظيف", summary: "حلول تنظيف دورية ومتخصصة للفنادق والمباني والمساحات المهنية.", items: ["تنظيف غرف الفنادق والحمامات", "تنظيف الممرات والمناطق المشتركة", "تنظيف المكاتب والمباني السكنية والتجارية", "التنظيف العميق والدوري حسب احتياجات الزبون", "تنظيف ما بعد البناء أو الترميم", "توفير عمال تنظيف بعقود يومية أو شهرية حسب الاتفاق"] },
      { id: "construction", number: "02", title: "البناء وأشغال التهيئة", summary: "أشغال بناء وترميم وتجديد للمساحات الداخلية وفق نطاق المشروع.", items: ["أشغال البناء والترميم", "الدهن والطلاء", "إصلاح وترميم الجدران والأسقف", "تهيئة وتجديد المساحات الداخلية", "أشغال التشطيب حسب اختصاصات الفريق والمعدات المتوفرة"] },
      { id: "maintenance", number: "03", title: "الصيانة والخدمات التقنية", summary: "متابعة وصيانة مرافق المباني للمساعدة على استمرارية تشغيلها.", items: ["الصيانة الدورية والوقائية للمباني", "إصلاح الأعطال الكهربائية والسباكة", "صيانة التجهيزات والمرافق وفق الاختصاصات المتوفرة", "التدخل عند الأعطال الطارئة حسب الاتفاق"] },
      { id: "real-estate", number: "04", title: "الخدمات العقارية", summary: "مرافقة مشاريع التهيئة والتجديد والتطوير العقاري وفق طبيعة كل مشروع.", items: ["المساهمة في مشاريع الترقية والتطوير العقاري", "متابعة أشغال تهيئة وتجديد العقارات", "تقديم خدمات المباني والمرافق للمشاريع العقارية حسب طبيعة المشروع"] },
    ],
    sectors: [
      { title: "الفنادق والإقامات السياحية", text: "تنظيف الغرف والحمامات والممرات والمناطق المشتركة، وفق برنامج يناسب نشاط المنشأة." },
      { title: "المباني السكنية والتجارية", text: "تنظيف وصيانة المساحات والمرافق المشتركة والمكاتب والمباني." },
      { title: "التسيير العقاري", text: "خدمات للمسيرين ومكاتب إدارة الأملاك وفق احتياجات كل مبنى." },
      { title: "المشاريع العقارية", text: "أعمال تهيئة وتجديد وخدمات مرافق بحسب طبيعة المشروع ونطاقه." },
    ],
    principles: [
      { title: "الجودة", text: "الاهتمام بالتفاصيل وجودة إنجاز الخدمة." },
      { title: "الالتزام", text: "وضوح نطاق العمل واحترام ما يتم الاتفاق عليه." },
      { title: "السلامة", text: "مراعاة سلامة الأشخاص والمكان أثناء تنفيذ الأعمال." },
    ],
    form: { name: "الاسم الكامل", company: "المؤسسة / الشركة", phone: "رقم الهاتف", email: "البريد الإلكتروني", service: "نوع الخدمة", location: "موقع المشروع", details: "تفاصيل الطلب", attachments: "إرفاق صور للموقع (اختياري)", chooseService: "اختر الخدمة", namePlaceholder: "أدخل اسمك", companyPlaceholder: "اسم المؤسسة", phonePlaceholder: "رقم الهاتف", emailPlaceholder: "name@example.com", locationPlaceholder: "المدينة أو عنوان المشروع", detailsPlaceholder: "اشرح احتياجك أو طبيعة الأشغال المطلوبة..." },
    footer: { description: "خدمات التنظيف والبناء والصيانة والخدمات العقارية للفنادق والمباني والمشاريع.", links: "روابط سريعة", rights: "جميع الحقوق محفوظة." },
  },
  fr: {
    nav: { home: "Accueil", about: "À propos", services: "Services", sectors: "Secteurs", projects: "Réalisations", gallery: "Galerie photos", contact: "Contact" },
    common: {
      quote: "Demander un devis", discover: "Découvrir nos services", allServices: "Tous les services", learnMore: "En savoir plus",
      contactTitle: "Parlons de votre projet", contactText: "Décrivez votre besoin et nous vous contacterons pour étudier le service adapté.",
      noProjectsTitle: "Réalisations en préparation",
      noProjects: "Les réalisations seront publiées après validation des informations, des visuels et de l'autorisation de diffusion.",
      formPending: "La réception des demandes sera activée après la configuration de l'adresse e-mail officielle et d'un service d'envoi sécurisé.",
      send: "Envoyer la demande de devis", sending: "Envoi en cours...", sent: "Votre demande a bien été envoyée. Merci pour votre confiance.",
      failed: "Votre demande n'a pas pu être envoyée. Veuillez réessayer plus tard ou utiliser les coordonnées directes.",
      viewDetails: "Voir les détails",
    },
    home: {
      eyebrow: "DMC GROUP · Services aux bâtiments et à l'immobilier",
      titleA: "Nous prenons soin des lieux,", titleB: "nous préservons leur valeur.",
      description: "Des solutions de nettoyage, de construction, de maintenance et de services immobiliers adaptées aux hôtels, aux bâtiments et aux projets.",
      trust: "Des prestations concrètes, adaptées à la nature de chaque espace et à ses besoins.",
      servicesEyebrow: "Nos domaines", servicesTitle: "Des services qui répondent aux besoins des lieux",
      servicesText: "Du nettoyage régulier aux travaux d'aménagement et de maintenance, nous contribuons à préserver la qualité des bâtiments et de leurs équipements.",
      sectorsEyebrow: "Nos clients", sectorsTitle: "Des secteurs et des espaces variés",
      sectorsText: "Le périmètre de chaque prestation est défini selon la nature du site et les exigences du projet.",
      aboutEyebrow: "À propos de DMC Group", aboutTitle: "Un partenaire attentif aux détails",
      aboutText: "Nous considérons que la qualité d'un lieu repose sur le soin apporté à ses détails, ainsi que sur l'engagement, la sécurité et l'organisation.",
      aboutLink: "Découvrir l'entreprise",
      closingTitle: "Vous cherchez un partenaire pour votre bâtiment ?",
      closingText: "Présentez-nous vos besoins afin d'étudier le périmètre et la solution adaptés.",
    },
    pages: {
      about: { eyebrow: "À propos", title: "Une approche globale des bâtiments et des espaces", intro: "DMC Group propose des services de nettoyage, de construction, d'aménagement, de maintenance et des services immobiliers, en tenant compte de la nature de chaque établissement et des exigences de chaque projet.", sectionTitle: "Notre méthode", sectionText: "Nous commençons par comprendre les besoins du client et les caractéristiques du site, puis nous définissons le périmètre d'intervention et les prestations adaptées selon les compétences et les moyens disponibles." },
      services: { eyebrow: "Nos services", title: "Des solutions adaptées à chaque espace", intro: "Des prestations complémentaires pour contribuer à la propreté des bâtiments, à la qualité de leurs équipements et à la rénovation de leurs espaces." },
      sectors: { eyebrow: "Secteurs d'activité", title: "Des services adaptés à chaque établissement", intro: "Nous tenons compte des besoins spécifiques des hôtels, des bâtiments résidentiels et commerciaux et des projets immobiliers pour définir le périmètre de chaque intervention." },
      projects: { eyebrow: "Nos réalisations", title: "La qualité se voit dans les détails", intro: "Un espace dédié aux projets réalisés, qui sera alimenté après validation des contenus et accord des propriétaires concernés." },
      gallery: { eyebrow: "Galerie photos", title: "Les espaces et le soin du détail", intro: "Quelques vues des services, des espaces et des projets sur lesquels nous intervenons. Les photos validées seront ajoutées progressivement." },
      contact: { eyebrow: "Contact", title: "Parlez-nous de votre projet", intro: "Renseignez vos coordonnées, précisez le service et le lieu, puis ajoutez des photos utiles à la compréhension de votre besoin." },
    },
    services: [
      { id: "cleaning", number: "01", title: "Services de nettoyage", summary: "Des prestations régulières et spécialisées pour les hôtels, les bâtiments et les espaces professionnels.", items: ["Nettoyage des chambres et des salles de bain des hôtels", "Nettoyage des couloirs et des espaces communs", "Nettoyage des bureaux et des bâtiments résidentiels et commerciaux", "Nettoyage approfondi et périodique selon les besoins du client", "Nettoyage après construction ou rénovation", "Mise à disposition d'agents d'entretien à la journée ou au mois, selon accord"] },
      { id: "construction", number: "02", title: "Construction et aménagement", summary: "Des travaux de construction, de rénovation et de réaménagement selon le périmètre du projet.", items: ["Travaux de construction et de restauration", "Peinture et revêtements", "Réparation et rénovation des murs et plafonds", "Aménagement et rénovation des espaces intérieurs", "Travaux de finition selon les spécialités de l'équipe et les équipements disponibles"] },
      { id: "maintenance", number: "03", title: "Maintenance technique", summary: "Le suivi et l'entretien des équipements des bâtiments pour contribuer à leur bon fonctionnement.", items: ["Maintenance périodique et préventive des bâtiments", "Réparation des pannes électriques et de plomberie", "Maintenance des équipements et installations selon les spécialités disponibles", "Intervention en cas de panne urgente, selon accord"] },
      { id: "real-estate", number: "04", title: "Services immobiliers", summary: "Un accompagnement des projets d'aménagement, de rénovation et de développement immobilier.", items: ["Participation à des projets de promotion et de développement immobilier", "Suivi des travaux d'aménagement et de rénovation des biens", "Services aux bâtiments et aux installations adaptés à la nature du projet"] },
    ],
    sectors: [
      { title: "Hôtels et résidences touristiques", text: "Nettoyage des chambres, salles de bain, couloirs et espaces communs selon le rythme de l'établissement." },
      { title: "Bâtiments résidentiels et commerciaux", text: "Nettoyage et maintenance des espaces, installations communes, bureaux et bâtiments." },
      { title: "Gestion immobilière", text: "Des services destinés aux gestionnaires et administrateurs de biens selon les besoins de chaque bâtiment." },
      { title: "Projets immobiliers", text: "Travaux d'aménagement, de rénovation et services aux installations selon la nature et le périmètre du projet." },
    ],
    principles: [
      { title: "Qualité", text: "Une attention portée aux détails et à la qualité d'exécution." },
      { title: "Engagement", text: "Un périmètre d'intervention clair et le respect des engagements convenus." },
      { title: "Sécurité", text: "La prise en compte de la sécurité des personnes et des lieux pendant les travaux." },
    ],
    form: { name: "Nom complet", company: "Établissement / société", phone: "Téléphone", email: "Adresse e-mail", service: "Type de service", location: "Lieu du projet", details: "Détails de la demande", attachments: "Ajouter des photos du site (facultatif)", chooseService: "Choisir un service", namePlaceholder: "Votre nom", companyPlaceholder: "Nom de l'établissement", phonePlaceholder: "Numéro de téléphone", emailPlaceholder: "nom@exemple.com", locationPlaceholder: "Ville ou adresse du projet", detailsPlaceholder: "Décrivez votre besoin ou les travaux souhaités..." },
    footer: { description: "Nettoyage, construction, maintenance et services immobiliers pour les hôtels, les bâtiments et les projets.", links: "Liens rapides", rights: "Tous droits réservés." },
  },
} as const;

// Service-page copy is intentionally separate from the compact service cards.
export const serviceDetails = {
  ar: {
    cleaning: { intro: "خدمات تنظيف منظمة تحافظ على نظافة المساحات وجودة تجربة مستخدميها، مع مراعاة طبيعة كل منشأة وجدول تشغيلها.", overview: "نحدد برنامج التنظيف وفق مساحة الموقع وكثافة الاستخدام وأوقات العمل، سواء تعلق الأمر بفندق أو مكتب أو مبنى سكني أو مساحة تجارية.", sections: [{ title: "تنظيف يومي ودوري", text: "تنظيف الغرف والحمامات والممرات والمناطق المشتركة، مع تنظيم المهام بما ينسجم مع حركة المنشأة." }, { title: "تنظيف متخصص وعميق", text: "معالجة التنظيف العميق والتنظيف بعد البناء أو الترميم، وفق حالة الموقع ونطاق العمل المتفق عليه." }, { title: "فرق عمل مرنة", text: "توفير عمال تنظيف بعقود يومية أو شهرية حسب الاحتياج، مع تحديد المسؤوليات والبرنامج مسبقاً." }], photos: ["تنظيف المساحات الداخلية", "المناطق المشتركة", "تفاصيل النظافة والعناية"] },
    construction: { intro: "أعمال بناء وترميم وتهيئة تساعد على تجديد المساحات وتحسين استخدامها، وفق نطاق واضح ومتطلبات كل مشروع.", overview: "تبدأ الأعمال بفهم حالة الموقع والنتيجة المطلوبة، ثم تحديد مراحل التنفيذ والمواد والأعمال التي تدخل ضمن الاتفاق.", sections: [{ title: "البناء والترميم", text: "أعمال البناء والإصلاح والترميم بما يشمل معالجة الجدران والأسقف والعناصر الداخلية." }, { title: "التهيئة والتجديد", text: "إعادة تهيئة المساحات الداخلية وتجديدها بما يتناسب مع وظيفة المكان واحتياجات مستخدميه." }, { title: "الدهن والتشطيب", text: "أعمال الدهن والطلاء والتشطيبات ضمن الاختصاصات والمعدات المتوفرة للمشروع." }], photos: ["أعمال البناء والترميم", "تهيئة المساحات الداخلية", "الدهن والتشطيبات"] },
    maintenance: { intro: "متابعة تقنية للمباني ومرافقها للمساعدة على استمرارية التشغيل والحد من الأعطال المفاجئة.", overview: "يُحدد نطاق الصيانة بحسب نوع التجهيزات وحالة المبنى وطبيعة الاستخدام، مع تنظيم التدخلات الدورية وطلبات الإصلاح.", sections: [{ title: "الصيانة الوقائية", text: "متابعة دورية للمرافق والتجهيزات بهدف رصد مؤشرات الأعطال ومعالجة الاحتياجات قبل تفاقمها." }, { title: "الكهرباء والسباكة", text: "إصلاح الأعطال الكهربائية وأعمال السباكة ضمن نطاق الاختصاصات والإمكانات المتاحة." }, { title: "التدخل والإصلاح", text: "تنظيم التدخلات عند حدوث الأعطال وفق الأولوية والاتفاق وطبيعة المنشأة." }], photos: ["مرافق المباني", "أعمال الصيانة التقنية", "تفاصيل التجهيزات"] },
    "real-estate": { intro: "مرافقة خدمات المباني ومشاريع التهيئة والتجديد والتطوير العقاري بما يتناسب مع طبيعة كل أصل ومشروع.", overview: "نعمل على تحديد الاحتياجات التشغيلية والفنية للموقع، وربط خدمات التهيئة والمرافق بنطاق المشروع ومتطلباته.", sections: [{ title: "تطوير وتهيئة العقارات", text: "المساهمة في مشاريع الترقية والتطوير العقاري وأعمال تهيئة المساحات بحسب نطاق المشروع." }, { title: "متابعة التجديد", text: "متابعة أعمال تجديد العقارات وتحسين المساحات والمرافق وفق الأولويات المتفق عليها." }, { title: "خدمات المباني", text: "تنسيق خدمات المباني والمرافق للمشاريع العقارية وفق طبيعة الاستخدام والاحتياج." }], photos: ["المشاريع العقارية", "المساحات والتهيئة", "المباني والمرافق"] }
  },
  fr: {
    cleaning: { intro: "Des prestations organisées pour préserver la propreté des espaces et la qualité d'accueil, en tenant compte de chaque établissement et de son rythme d'activité.", overview: "Le programme est défini selon la surface, la fréquentation et les horaires du site : hôtel, bureau, immeuble résidentiel ou espace commercial.", sections: [{ title: "Nettoyage quotidien et périodique", text: "Entretien des chambres, sanitaires, couloirs et espaces communs, avec une organisation adaptée à l'activité du site." }, { title: "Nettoyage spécialisé et approfondi", text: "Nettoyage en profondeur et après travaux, selon l'état du lieu et le périmètre convenu." }, { title: "Équipes flexibles", text: "Mise à disposition d'agents d'entretien à la journée ou au mois, selon les besoins définis." }], photos: ["Entretien des espaces intérieurs", "Espaces communs", "Détails et finitions de propreté"] },
    construction: { intro: "Des travaux de construction, de rénovation et d'aménagement pour renouveler les espaces et améliorer leur usage, selon un périmètre défini.", overview: "Chaque intervention commence par l'analyse du site et du résultat attendu, puis par la définition des étapes, matériaux et travaux convenus.", sections: [{ title: "Construction et rénovation", text: "Travaux de construction, de réparation et de rénovation, notamment des murs, plafonds et éléments intérieurs." }, { title: "Aménagement et réorganisation", text: "Réaménagement et modernisation des espaces intérieurs selon leur fonction et les besoins des utilisateurs." }, { title: "Peinture et finitions", text: "Travaux de peinture, revêtements et finitions selon les compétences et équipements disponibles." }], photos: ["Construction et rénovation", "Aménagement intérieur", "Peinture et finitions"] },
    maintenance: { intro: "Un suivi technique des bâtiments et de leurs installations afin de contribuer à la continuité de fonctionnement et de limiter les pannes imprévues.", overview: "Le périmètre de maintenance dépend des équipements, de l'état du bâtiment et de son utilisation, avec une organisation des contrôles et réparations.", sections: [{ title: "Maintenance préventive", text: "Suivi régulier des installations pour repérer les signes de dysfonctionnement et anticiper les besoins." }, { title: "Électricité et plomberie", text: "Réparation des pannes électriques et interventions de plomberie selon les compétences disponibles." }, { title: "Interventions et réparations", text: "Organisation des interventions selon la priorité, l'accord conclu et la nature de l'établissement." }], photos: ["Installations du bâtiment", "Interventions techniques", "Détails des équipements"] },
    "real-estate": { intro: "Un accompagnement des services aux bâtiments et des projets d'aménagement, de rénovation et de développement immobilier.", overview: "Nous identifions les besoins opérationnels et techniques du site afin d'articuler les services aux bâtiments et les travaux d'aménagement avec les objectifs du projet.", sections: [{ title: "Développement et aménagement", text: "Participation aux projets de promotion et de développement immobilier ainsi qu'aux travaux d'aménagement." }, { title: "Suivi des rénovations", text: "Suivi des travaux de rénovation et d'amélioration des espaces et installations selon les priorités convenues." }, { title: "Services aux bâtiments", text: "Coordination des services aux bâtiments et installations selon la destination et les besoins du projet." }], photos: ["Projets immobiliers", "Espaces et aménagement", "Bâtiments et installations"] }
  }
} as const;

export const gallerySlots = {
  ar: [
    { category: "خدمات التنظيف", title: "العناية بالمساحات" },
    { category: "البناء والتهيئة", title: "أعمال التجديد" },
    { category: "الصيانة التقنية", title: "مرافق المباني" },
    { category: "الخدمات العقارية", title: "المشاريع والمساحات" },
    { category: "خدمات التنظيف", title: "التفاصيل اليومية" },
    { category: "البناء والتهيئة", title: "التشطيبات الداخلية" }
  ],
  fr: [
    { category: "Nettoyage", title: "Soin des espaces" },
    { category: "Construction", title: "Travaux de rénovation" },
    { category: "Maintenance", title: "Installations du bâtiment" },
    { category: "Immobilier", title: "Projets et espaces" },
    { category: "Nettoyage", title: "Le soin au quotidien" },
    { category: "Aménagement", title: "Finitions intérieures" }
  ]
} as const;
