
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
      titleA: "نهتم بما يحتاجه المبنى،", titleB: "من التنظيف إلى التهيئة والصيانة.",
      description: "تنظيف المباني، وأعمال التهيئة، والصيانة التقنية، وخدمات للمشاريع العقارية؛ يحدد نطاق كل عمل بحسب الموقع وما يحتاجه.",
      trust: "نحدد الأعمال المطلوبة قبل البدء، وفق طبيعة الموقع ونطاق الاتفاق.",
      servicesEyebrow: "ماذا نقدم", servicesTitle: "أعمال المباني، من الداخل إلى المرافق",
      servicesText: "تنظيف الغرف والمساحات المشتركة، وتجديد الداخل، ومتابعة مرافق المبنى.",
      sectorsEyebrow: "نعمل مع", sectorsTitle: "نعمل في مواقع مختلفة",
      sectorsText: "لكل موقع استخدامه ومتطلباته؛ لذلك يُحدد نطاق العمل مع العميل قبل التنفيذ.",
      aboutEyebrow: "عن DMC Group", aboutTitle: "خدمات مرتبطة باحتياجات المبنى",
      aboutText: "تجمع DMC Group بين خدمات التنظيف والبناء والتهيئة والصيانة. يبدأ العمل بتحديد المطلوب، ثم توضيح نطاقه وما يلزمه من موارد.",
      aboutLink: "تعرف على الشركة",
      closingTitle: "ما الأعمال المطلوبة في موقعك؟",
      closingText: "أرسل نوع الخدمة وموقع المشروع ووصفاً مختصراً للأعمال لبدء مناقشة الطلب.",
    },
    pages: {
      about: { eyebrow: "من نحن", title: "خدمات للمباني ومرافقها", intro: "تعمل DMC Group في أربعة مجالات: تنظيف المباني، وأعمال البناء والتهيئة، والصيانة التقنية، والخدمات العقارية. تختلف الأعمال المطلوبة من موقع إلى آخر، لذلك يُحدد نطاق كل تدخل وفق حالة المكان والطلب.", sectionTitle: "كيف نعمل", sectionText: "نراجع وصف الموقع والأعمال المطلوبة، ثم نوضح الخدمات التي تدخل ضمن الطلب وما يتطلبه التنفيذ. ويُتفق على التفاصيل قبل بدء العمل، بما يتناسب مع الاختصاصات والموارد المتاحة." },
      services: { eyebrow: "خدماتنا", title: "أعمال محددة بحسب طبيعة الموقع", intro: "تعرّف على نطاق خدمات التنظيف والبناء والتهيئة والصيانة والخدمات العقارية، واختر المجال الأقرب إلى احتياج موقعك." },
      sectors: { eyebrow: "القطاعات التي نخدمها", title: "متطلبات تختلف من موقع إلى آخر", intro: "تختلف أولويات الفندق عن المكتب أو المبنى السكني أو المشروع العقاري. يوضح هذا القسم أنواع المواقع التي يمكن أن تشملها الخدمات." },
      projects: { eyebrow: "أعمالنا", title: "مشاريع DMC Group", intro: "لا توجد حالياً مشاريع منشورة في هذا القسم. ستُضاف الأعمال بعد توثيقها والحصول على موافقة أصحاب المواقع على نشر الصور والتفاصيل." },
      gallery: { eyebrow: "معرض الصور", title: "صور الخدمات والأعمال", intro: "لم تُنشر صور مشاريع فعلية بعد. ستُعرض هنا صور موثقة للخدمات والمواقع بعد اعتمادها." },
      contact: { eyebrow: "اتصل بنا", title: "صف لنا الأعمال المطلوبة", intro: "اذكر بيانات التواصل، واختر الخدمة، وحدد موقع العمل. يمكنك إرفاق صور تساعد على توضيح الحالة أو الأعمال المطلوبة." },
    },
    services: [
      { id: "cleaning", number: "01", title: "خدمات التنظيف", summary: "تنظيف غرف ومرافق ومكاتب، وفق برنامج يحدد مع إدارة الموقع.", items: ["تنظيف غرف النزلاء والحمامات", "تنظيف الممرات وردهات الاستقبال والمساحات المشتركة", "تنظيف المكاتب والمباني السكنية والتجارية", "تنظيف دوري أو عميق وفق برنامج الموقع", "تنظيف المواقع بعد انتهاء البناء أو الترميم", "توفير عمال تنظيف لفترات يومية أو شهرية وفق الاتفاق"] },
      { id: "construction", number: "02", title: "البناء وأشغال التهيئة", summary: "أعمال بناء وترميم وتهيئة داخلية، بحسب البنود المتفق عليها.", items: ["أعمال البناء والترميم", "الدهان وطلاء الأسطح", "إصلاح الجدران والأسقف وترميمها", "تهيئة المساحات الداخلية وتجديدها", "أعمال التشطيب التي تدخل ضمن اختصاصات الفريق والمعدات المتاحة"] },
      { id: "maintenance", number: "03", title: "الصيانة والخدمات التقنية", summary: "صيانة دورية وإصلاحات كهربائية وسباكة ضمن نطاق العمل والاختصاصات المتاحة.", items: ["متابعة دورية للمبنى ومرافقه", "إصلاح الأعطال الكهربائية وأعمال السباكة", "صيانة التجهيزات ضمن الاختصاصات المتاحة", "التدخل عند الأعطال وفق نطاق الاتفاق"] },
      { id: "real-estate", number: "04", title: "الخدمات العقارية", summary: "خدمات مرتبطة بتهيئة العقارات وتجديدها ومرافقها، وفق متطلبات المشروع.", items: ["المشاركة في أعمال التطوير العقاري وفق نطاق المشروع", "متابعة أعمال تهيئة العقارات وتجديدها", "تنسيق خدمات المباني ومرافقها ضمن احتياجات المشروع"] },
    ],
    sectors: [
      { title: "الفنادق والإقامات السياحية", text: "تنظيف الغرف والحمامات والممرات والمساحات المشتركة وفق ساعات التشغيل وطبيعة الإشغال." },
      { title: "المباني السكنية والتجارية", text: "تنظيف المساحات المشتركة ومتابعة مرافق المبنى والمكاتب وفق نطاق الخدمة." },
      { title: "التسيير العقاري", text: "خدمات للمسيرين ومكاتب إدارة الأملاك، تُحدد بحسب مرافق المبنى واحتياجاته." },
      { title: "المشاريع العقارية", text: "أعمال تهيئة وتجديد ومتابعة مرافق، وفق البنود المتفق عليها للمشروع." },
    ],
    principles: [
      { title: "الجودة", text: "تحديد الأعمال ومراجعة تفاصيلها قبل التنفيذ." },
      { title: "الالتزام", text: "توضيح المطلوب وحدود الخدمة والالتزام بما يُتفق عليه." },
      { title: "السلامة", text: "مراعاة سلامة الأشخاص والموقع أثناء تنفيذ الأعمال." },
    ],
    form: { name: "الاسم الكامل", company: "المؤسسة / الشركة", phone: "رقم الهاتف", email: "البريد الإلكتروني", service: "نوع الخدمة", location: "موقع المشروع", details: "تفاصيل الطلب", attachments: "إرفاق صور للموقع (اختياري)", chooseService: "اختر الخدمة", namePlaceholder: "أدخل اسمك", companyPlaceholder: "اسم المؤسسة", phonePlaceholder: "رقم الهاتف", emailPlaceholder: "name@example.com", locationPlaceholder: "المدينة أو عنوان المشروع", detailsPlaceholder: "اشرح احتياجك أو طبيعة الأشغال المطلوبة..." },
    footer: { description: "تنظيف المباني، وأعمال البناء والتهيئة، والصيانة التقنية، وخدمات المشاريع العقارية.", links: "روابط سريعة", rights: "جميع الحقوق محفوظة." },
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
      titleA: "Des services concrets pour vos bâtiments,", titleB: "selon les travaux à réaliser.",
      description: "Nettoyage, travaux de construction et d'aménagement, maintenance technique et services immobiliers : le périmètre est défini selon le site et la demande.",
      trust: "Les travaux sont définis avec le client avant l'intervention, selon le site et le périmètre convenu.",
      servicesEyebrow: "Nos domaines", servicesTitle: "Des interventions pour les bâtiments et leurs équipements",
      servicesText: "Nettoyage des chambres et espaces communs, rénovation intérieure et suivi des installations.",
      sectorsEyebrow: "Nos clients", sectorsTitle: "Des sites aux usages différents",
      sectorsText: "Un hôtel, un bureau, un immeuble ou un projet immobilier n'ont pas les mêmes priorités. Le contenu de l'intervention est défini en fonction du site.",
      aboutEyebrow: "À propos de DMC Group", aboutTitle: "Des services liés aux besoins du bâtiment",
      aboutText: "DMC Group intervient dans quatre domaines : nettoyage, construction et aménagement, maintenance technique et services immobiliers. Chaque demande commence par la définition des travaux et des moyens nécessaires.",
      aboutLink: "Découvrir l'entreprise",
      closingTitle: "Quels travaux souhaitez-vous réaliser ?",
      closingText: "Indiquez le service, le lieu et les travaux envisagés pour commencer l'étude de votre demande.",
    },
    pages: {
      about: { eyebrow: "À propos", title: "Des services pour les bâtiments et leurs installations", intro: "DMC Group intervient dans quatre domaines : nettoyage des bâtiments, construction et aménagement, maintenance technique et services immobiliers. Les travaux varient selon l'état du site et la demande ; leur périmètre est donc défini au cas par cas.", sectionTitle: "Notre méthode", sectionText: "Nous examinons la description du site et les travaux demandés, puis précisons les prestations concernées et les moyens nécessaires. Les détails sont convenus avant le début de l'intervention, selon les compétences et ressources disponibles." },
      services: { eyebrow: "Nos services", title: "Des prestations définies selon le site", intro: "Découvrez les services de nettoyage, de construction et d'aménagement, de maintenance et les prestations immobilières." },
      sectors: { eyebrow: "Secteurs d'activité", title: "Des besoins différents selon le site", intro: "Un hôtel, un bureau, un immeuble résidentiel ou un projet immobilier n'a pas les mêmes priorités. Cette page présente les types de sites concernés par nos prestations." },
      projects: { eyebrow: "Nos réalisations", title: "Projets DMC Group", intro: "Aucun projet n'est publié pour le moment. Les réalisations seront présentées après documentation et accord des propriétaires pour diffuser les photos et les informations." },
      gallery: { eyebrow: "Galerie photos", title: "Photos des services et interventions", intro: "Aucune photo de projet réel n'est publiée pour le moment. Les images documentées seront ajoutées après validation." },
      contact: { eyebrow: "Contact", title: "Décrivez les travaux à prévoir", intro: "Indiquez vos coordonnées, choisissez un service et précisez le lieu. Vous pouvez joindre des photos pour montrer l'état du site ou les travaux envisagés." },
    },
    services: [
      { id: "cleaning", number: "01", title: "Services de nettoyage", summary: "Nettoyage des chambres, installations et bureaux selon un programme défini avec le site.", items: ["Nettoyage des chambres et sanitaires des hôtels", "Nettoyage des couloirs, halls et espaces communs", "Nettoyage des bureaux et des bâtiments résidentiels et commerciaux", "Nettoyage périodique ou approfondi selon le programme du site", "Nettoyage après travaux de construction ou de rénovation", "Mise à disposition d'agents d'entretien à la journée ou au mois, selon accord"] },
      { id: "construction", number: "02", title: "Construction et aménagement", summary: "Construction, rénovation et aménagement intérieur selon les travaux convenus.", items: ["Travaux de construction et de rénovation", "Peinture et application de revêtements", "Réparation et rénovation des murs et plafonds", "Aménagement et rénovation des espaces intérieurs", "Travaux de finition relevant des compétences de l'équipe et des équipements disponibles"] },
      { id: "maintenance", number: "03", title: "Maintenance technique", summary: "Maintenance périodique et réparations électriques ou de plomberie dans le périmètre convenu.", items: ["Suivi périodique des bâtiments et de leurs installations", "Réparation des pannes électriques et interventions de plomberie", "Entretien des équipements relevant des compétences disponibles", "Intervention en cas de panne selon les modalités convenues"] },
      { id: "real-estate", number: "04", title: "Services immobiliers", summary: "Des prestations liées à l'aménagement, à la rénovation et aux installations des projets immobiliers.", items: ["Participation à des opérations de développement immobilier selon le périmètre défini", "Suivi des travaux d'aménagement et de rénovation immobilière", "Prestations liées aux bâtiments et installations selon les besoins du projet"] },
    ],
    sectors: [
      { title: "Hôtels et résidences touristiques", text: "Nettoyage des chambres, sanitaires, couloirs et espaces communs selon les horaires et l'occupation du site." },
      { title: "Bâtiments résidentiels et commerciaux", text: "Nettoyage des espaces communs et suivi des installations et bureaux, selon le périmètre convenu." },
      { title: "Gestion immobilière", text: "Des prestations pour les gestionnaires immobiliers, définies selon les installations et les besoins du bâtiment." },
      { title: "Projets immobiliers", text: "Travaux d'aménagement, de rénovation et suivi des installations selon les prestations convenues." },
    ],
    principles: [
      { title: "Qualité", text: "Définir les travaux et vérifier leurs détails avant intervention." },
      { title: "Engagement", text: "Préciser les prestations et respecter les modalités convenues." },
      { title: "Sécurité", text: "Prendre en compte la sécurité des personnes et du site pendant les travaux." },
    ],
    form: { name: "Nom complet", company: "Établissement / société", phone: "Téléphone", email: "Adresse e-mail", service: "Type de service", location: "Lieu du projet", details: "Détails de la demande", attachments: "Ajouter des photos du site (facultatif)", chooseService: "Choisir un service", namePlaceholder: "Votre nom", companyPlaceholder: "Nom de l'établissement", phonePlaceholder: "Numéro de téléphone", emailPlaceholder: "nom@exemple.com", locationPlaceholder: "Ville ou adresse du projet", detailsPlaceholder: "Décrivez votre besoin ou les travaux souhaités..." },
    footer: { description: "Nettoyage, construction et aménagement, maintenance technique et services immobiliers.", links: "Liens rapides", rights: "Tous droits réservés." },
  },
} as const;

// Service-page copy is intentionally separate from the compact service cards.
export const serviceDetails = {
  ar: {
    cleaning: { intro: "خدمات تنظيف منظمة تحافظ على نظافة المساحات وجودة تجربة مستخدميها، مع مراعاة طبيعة كل منشأة وجدول تشغيلها.", overview: "نحدد برنامج التنظيف وفق مساحة الموقع وكثافة الاستخدام وأوقات العمل، سواء تعلق الأمر بفندق أو مكتب أو مبنى سكني أو مساحة تجارية.", sections: [{ title: "تنظيف يومي ودوري", text: "تنظيف الغرف والحمامات والممرات والمناطق المشتركة، مع تنظيم المهام بما ينسجم مع حركة المنشأة." }, { title: "تنظيف متخصص وعميق", text: "معالجة التنظيف العميق والتنظيف بعد البناء أو الترميم، وفق حالة الموقع ونطاق العمل المتفق عليه." }, { title: "فرق عمل مرنة", text: "توفير عمال تنظيف بعقود يومية أو شهرية حسب الاحتياج، مع تحديد المسؤوليات والبرنامج مسبقاً." }], photos: ["تنظيف المساحات الداخلية", "المناطق المشتركة", "تفاصيل النظافة والعناية"] },
    construction: { intro: "أعمال بناء وترميم وتهيئة تساعد على تجديد المساحات وتحسين استخدامها، وفق نطاق واضح ومتطلبات كل مشروع.", overview: "تبدأ الأعمال بفهم حالة الموقع والنتيجة المطلوبة، ثم تحديد مراحل التنفيذ والمواد والأعمال التي تدخل ضمن الاتفاق.", sections: [{ title: "البناء والترميم", text: "أعمال البناء والإصلاح والترميم بما يشمل معالجة الجدران والأسقف والعناصر الداخلية." }, { title: "التهيئة والتجديد", text: "إعادة تهيئة المساحات الداخلية وتجديدها بما يتناسب مع وظيفة المكان واحتياجات مستخدميه." }, { title: "الدهن والتشطيب", text: "أعمال الدهان وطلاء الأسطح والتشطيبات ضمن الاختصاصات والمعدات المتوفرة للمشروع." }], photos: ["أعمال البناء والترميم", "تهيئة المساحات الداخلية", "الدهن والتشطيبات"] },
    maintenance: { intro: "متابعة تقنية للمباني ومرافقها للمساعدة على استمرارية التشغيل والحد من الأعطال المفاجئة.", overview: "يُحدد نطاق الصيانة بحسب نوع التجهيزات وحالة المبنى وطبيعة الاستخدام، مع تنظيم التدخلات الدورية وطلبات الإصلاح.", sections: [{ title: "الصيانة الوقائية", text: "متابعة دورية للمرافق والتجهيزات بهدف رصد مؤشرات الأعطال ومعالجة الاحتياجات قبل تفاقمها." }, { title: "الكهرباء والسباكة", text: "إصلاح الأعطال الكهربائية وأعمال السباكة ضمن نطاق الاختصاصات والإمكانات المتاحة." }, { title: "التدخل والإصلاح", text: "تنظيم التدخلات عند حدوث الأعطال وفق الأولوية والاتفاق وطبيعة المنشأة." }], photos: ["مرافق المباني", "أعمال الصيانة التقنية", "تفاصيل التجهيزات"] },
    "real-estate": { intro: "مرافقة خدمات المباني ومشاريع التهيئة والتجديد والتطوير العقاري بما يتناسب مع طبيعة كل أصل ومشروع.", overview: "نعمل على تحديد الاحتياجات التشغيلية والفنية للموقع، وربط خدمات التهيئة والمرافق بنطاق المشروع ومتطلباته.", sections: [{ title: "تطوير وتهيئة العقارات", text: "المشاركة في أعمال التطوير العقاري وفق نطاق المشروع وأعمال تهيئة المساحات بحسب نطاق المشروع." }, { title: "متابعة التجديد", text: "متابعة أعمال تجديد العقارات وتحسين المساحات والمرافق وفق الأولويات المتفق عليها." }, { title: "خدمات المباني", text: "تنسيق خدمات المباني والمرافق للمشاريع العقارية وفق طبيعة الاستخدام والاحتياج." }], photos: ["المشاريع العقارية", "المساحات والتهيئة", "المباني والمرافق"] }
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
