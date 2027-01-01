/* Nissae Souss — Suivi des projets : traductions français / arabe
   Les textes français servent de clés. Pour ajouter ou corriger une traduction arabe, modifiez simplement le texte à droite. */
(function () {
  'use strict';

  var LANG = 'fr';
  try {
    LANG = localStorage.getItem('lang') === 'ar' ? 'ar' : 'fr';
  } catch (e) { /* stockage indisponible */ }

  /* ---------- Textes de l'interface ---------- */
  var AR = {
    'Bilan': 'الحصيلة',
    'Mises à jour': 'المستجدات',
    'Dernières mises à jour': 'آخر المستجدات',
    'Projets sans mise à jour depuis {n} h': 'مشاريع بدون تحديث منذ {n} ساعة',
    'Un projet porte déjà ce nom. Choisissez un autre titre.': 'يوجد مشروع بنفس الاسم. اختر عنوانًا آخر.',
    'Bilan d’activité': 'حصيلة الأنشطة',
    'Généré le {d}': 'أُنجز في {d}',
    'Informations': 'معلومات',
    'Dépenses': 'المصاريف',
    'Recettes': 'المداخيل',
    'Solde': 'الرصيد',
    'Votre nom': 'اسمك',
    'Il apparaîtra dans l’historique (décisions, remarques).': 'سيظهر في السجل (القرارات والملاحظات).',
    'Désactivé': 'معطّل',
    'Désactiver': 'تعطيل',
    'Réactiver': 'إعادة التفعيل',
    'Désactiver le compte de {nom} ? Cette personne ne pourra plus se connecter, mais ses projets et ses données sont conservés.': 'هل تريد تعطيل حساب {nom}؟ لن يتمكن من تسجيل الدخول، لكن مشاريعه وبياناته تبقى محفوظة.',
    'Compte réactivé.': 'تمت إعادة تفعيل الحساب.',
    'Compte désactivé.': 'تم تعطيل الحساب.',
    'Nouveaux messages des responsables : {n}': 'رسائل جديدة من المسؤولين: {n}',
    'Ancienne pièce': 'الوثيقة السابقة',
    'Historique des opérations financières ({n})': 'سجل العمليات المالية ({n})',
    'Chaque ajout, modification ou suppression est conservé avec les anciennes valeurs. Une opération supprimée est retirée des totaux mais reste visible ici.': 'يتم الاحتفاظ بكل إضافة أو تعديل أو حذف مع القيم السابقة. العملية المحذوفة تُستبعد من المجاميع لكنها تبقى ظاهرة هنا.',
    'Fermer sans enregistrer ? Ce que vous avez saisi sera perdu.': 'الإغلاق دون حفظ؟ سيتم فقدان ما أدخلته.',
    'Créée': 'أُنشئت',
    'Modifiée': 'عُدّلت',
    'Supprimée': 'حُذفت',
    'Pièce': 'الوثيقة',
    'Ce compte est désactivé. Contactez le bureau.': 'هذا الحساب معطّل. اتصل بالمكتب.',
    'Indiquez votre nom (membre du bureau).': 'أدخل اسمك (عضو المكتب).',
    'Bureau': 'المكتب',
    'DH': 'درهم',
    ' à ': ' في ',
    'aujourd’hui': 'اليوم',
    'hier': 'أمس',
    'il y a plus d’un an': 'منذ أكثر من سنة',
    'Connexion impossible. Vérifiez votre accès à Internet.': 'تعذر الاتصال. تحقق من اتصالك بالإنترنت.',
    'Avancement': 'التقدم',
    'Nissae Souss': 'نساء سوس',
    'Suivi des projets': 'تتبع المشاريع',
    'Tableau de bord': 'لوحة القيادة',
    'Mes projets': 'مشاريعي',
    'Responsables': 'المسؤولون',
    'Activité récente': 'النشاط الأخير',
    'Mon compte': 'حسابي',
    'Déconnexion': 'تسجيل الخروج',
    'Adresse e-mail': 'البريد الإلكتروني',
    'Mot de passe': 'كلمة المرور',
    'Se connecter': 'تسجيل الدخول',
    'Première visite ?': 'زيارتك الأولى؟',
    'Créer mon compte': 'إنشاء حسابي',
    'Code d’accès de l’association': 'رمز الدخول الخاص بالجمعية',
    'Ce code vous a été remis par le bureau.': 'هذا الرمز سلّمه لك المكتب.',
    'Nom complet': 'الاسم الكامل',
    '8 caractères minimum.': '8 أحرف على الأقل.',
    'Déjà un compte ?': 'لديك حساب بالفعل؟',
    'Mot de passe du bureau': 'كلمة مرور المكتب',
    'Accéder à tous les projets': 'الدخول إلى جميع المشاريع',
    'Association pour les femmes et les enfants · Taroudant': 'جمعية من أجل النساء والأطفال · تارودانت',
    'Responsable de projet': 'مسؤول(ة) المشروع',
    'Activités : {n}': 'الأنشطة: {n}',
    'Documents : {n}': 'الوثائق: {n}',
    'Mis à jour {ago}': 'آخر تحديث: {ago}',
    'Vous seul(e) et le bureau voyez ces projets.': 'أنت والمكتب فقط من يرى هذه المشاريع.',
    '+ Nouveau projet': '+ مشروع جديد',
    'Aucun projet pour l’instant': 'لا يوجد أي مشروع حاليًا',
    'Créez votre premier projet pour remplir sa fiche technique, suivre ses activités et son budget.': 'أنشئ مشروعك الأول لملء بطاقته التقنية وتتبع أنشطته وميزانيته.',
    '+ Créer mon projet': '+ إنشاء مشروعي',
    'Vue d’ensemble de tous les projets de l’association.': 'نظرة شاملة على جميع مشاريع الجمعية.',
    'Projets': 'المشاريع',
    'En cours': 'قيد التنفيذ',
    'Terminés': 'المنتهية',
    'Sans mise à jour depuis 30 j': 'دون تحديث منذ 30 يومًا',
    'Budget prévu': 'الميزانية المقررة',
    'Dépensé': 'المصروف',
    'Rechercher un projet…': 'ابحث عن مشروع…',
    'Rechercher': 'بحث',
    'Statut': 'الحالة',
    'Tous les statuts': 'جميع الحالات',
    'Catégorie': 'الفئة',
    'Toutes les catégories': 'جميع الفئات',
    'Responsable': 'المسؤول(ة)',
    'Tous les responsables': 'جميع المسؤولين',
    'Tri': 'الترتيب',
    'Dernière mise à jour': 'آخر تحديث',
    'Les moins à jour d’abord': 'الأقل تحديثًا أولًا',
    'Titre (A–Z)': 'العنوان (أبجديًا)',
    'Aucun projet ne correspond à ces filtres.': 'لا يوجد أي مشروع يطابق هذه التصفية.',
    'Aucun projet n’a encore été créé. Partagez le lien et le code d’accès aux responsables de projet.': 'لم يتم إنشاء أي مشروع بعد. شارك الرابط ورمز الدخول مع مسؤولي المشاريع.',
    'Projet': 'المشروع',
    'Budget (dépensé / prévu)': 'الميزانية (المصروف / المقرر)',
    'Budget': 'الميزانية',
    'Mise à jour': 'التحديث',
    'À relancer': 'يحتاج إلى متابعة',
    'Tous les projets': 'جميع المشاريع',
    'Responsable :': 'المسؤول(ة):',
    '+ Mise à jour': '+ تحديث',
    'Modifier la fiche': 'تعديل البطاقة',
    'Imprimer': 'طباعة',
    'Supprimer': 'حذف',
    'Modifier': 'تعديل',
    'Activités': 'الأنشطة',
    'Ajouter une activité': 'إضافة نشاط',
    '{n} participant(s)': 'المشاركون: {n}',
    'Aucune activité enregistrée.': 'لا توجد أنشطة مسجلة.',
    'Finances': 'المالية',
    'Ajouter une opération': 'إضافة عملية',
    'Recettes': 'المداخيل',
    'Dépenses': 'المصاريف',
    ' ({n} % du budget)': ' ({n}% من الميزانية)',
    'Solde': 'الرصيد',
    'Les dépenses dépassent le budget prévu.': 'المصاريف تتجاوز الميزانية المقررة.',
    'Date': 'التاريخ',
    'Libellé': 'البيان',
    'Montant': 'المبلغ',
    'Justificatif': 'وثيقة الإثبات',
    'Aucune opération enregistrée.': 'لا توجد عمليات مسجلة.',
    'Documents': 'الوثائق',
    'Ajouter un document': 'إضافة وثيقة',
    'Télécharger': 'تحميل',
    'Ko': 'ك.ب',
    'Ouvrir le lien': 'فتح الرابط',
    'Ajouté par {a} le {d}': 'أضافه {a} بتاريخ {d}',
    'Aucun document. Ajoutez la fiche technique, les conventions, les rapports, les factures…': 'لا توجد وثائق. أضف البطاقة التقنية والاتفاقيات والتقارير والفواتير…',
    'Équipe du projet': 'فريق المشروع',
    'Ajouter un membre': 'إضافة عضو',
    'Aucun membre d’équipe renseigné.': 'لم يتم تسجيل أي عضو في الفريق.',
    'Journal de suivi': 'سجل المتابعة',
    '+ Ajouter une mise à jour': '+ إضافة تحديث',
    'Avancement : {n} %': 'التقدم: {n}%',
    'Aucune mise à jour. Le responsable y raconte l’avancement du projet.': 'لا توجد تحديثات. يشرح المسؤول هنا تقدم المشروع.',
    'Remarques du bureau': 'ملاحظات المكتب',
    '+ Ajouter une remarque': '+ إضافة ملاحظة',
    'Aucune remarque pour le moment. Le bureau et le responsable peuvent échanger ici.': 'لا توجد ملاحظات حاليًا. يمكن للمكتب والمسؤول التبادل هنا.',
    'Annuler': 'إلغاء',
    'Session expirée. Veuillez vous reconnecter.': 'انتهت الجلسة. يرجى تسجيل الدخول من جديد.',
    'Titre du projet *': 'عنوان المشروع *',
    'Description': 'الوصف',
    'Objectifs': 'الأهداف',
    'Public cible': 'الفئة المستهدفة',
    'Ex. : femmes rurales, enfants de 6 à 12 ans…': 'مثال: نساء قرويات، أطفال من 6 إلى 12 سنة…',
    'Bénéficiaires prévus': 'المستفيدون المتوقعون',
    'Bénéficiaires atteints': 'المستفيدون الفعليون',
    'Lieu': 'المكان',
    'Date de début': 'تاريخ البداية',
    'Date de fin prévue': 'تاريخ النهاية المتوقع',
    'Budget prévu (DH)': 'الميزانية المقررة (درهم)',
    'Avancement (%)': 'التقدم (%)',
    'Sources de financement': 'مصادر التمويل',
    'Ex. : INDH, commune, dons, cotisations…': 'مثال: المبادرة الوطنية للتنمية البشرية، الجماعة، التبرعات، الاشتراكات…',
    'Partenaires': 'الشركاء',
    'Responsable du projet': 'مسؤول(ة) المشروع',
    'Contact (téléphone / e-mail)': 'التواصل (الهاتف / البريد الإلكتروني)',
    'Contact': 'التواصل',
    'Indicateurs de réussite': 'مؤشرات النجاح',
    'Risques et difficultés': 'المخاطر والصعوبات',
    'Titre de l’activité *': 'عنوان النشاط *',
    'Participants': 'المشاركون',
    'Date de fin': 'تاريخ النهاية',
    'Type': 'النوع',
    'Dépense': 'مصروف',
    'Recette / financement reçu': 'مدخول / تمويل متوصَّل به',
    'Libellé *': 'البيان *',
    'Montant (DH) *': 'المبلغ (درهم) *',
    'Ex. : matériel, transport, formation, subvention…': 'مثال: معدات، نقل، تكوين، دعم…',
    'N° de facture, reçu… (le scan peut être ajouté dans Documents)': 'رقم الفاتورة، الوصل… (يمكن إضافة النسخة الممسوحة في الوثائق)',
    'Nom *': 'الاسم *',
    'Rôle dans le projet': 'الدور في المشروع',
    'Ex. : animatrice, formatrice, bénévole…': 'مثال: منشطة، مكوّنة، متطوعة…',
    'Téléphone': 'الهاتف',
    'E-mail': 'البريد الإلكتروني',
    'Votre message *': 'رسالتك *',
    'Nouveau projet': 'مشروع جديد',
    'Créer le projet': 'إنشاء المشروع',
    'Projet créé.': 'تم إنشاء المشروع.',
    'Modifier la fiche technique': 'تعديل البطاقة التقنية',
    'Enregistrer': 'حفظ',
    'Fiche enregistrée.': 'تم حفظ البطاقة.',
    'Mise à jour du projet': 'تحديث المشروع',
    'Où en est le projet ? *': 'أين وصل المشروع؟ *',
    'Ce qui a été fait, ce qui est prévu, les difficultés…': 'ما تم إنجازه، وما هو مبرمج، والصعوبات…',
    'Avancement global (%)': 'التقدم الإجمالي (%)',
    'Publier la mise à jour': 'نشر التحديث',
    'Mise à jour enregistrée.': 'تم حفظ التحديث.',
    'Supprimer définitivement le projet « {titre} » et toutes ses données ? Cette action est irréversible.': 'هل تريد حذف المشروع « {titre} » وجميع بياناته نهائيًا؟ لا يمكن التراجع عن هذا الإجراء.',
    'Projet supprimé.': 'تم حذف المشروع.',
    'Ajouter : {nom}': 'إضافة: {nom}',
    'Ajouter': 'إضافة',
    'Ajouté.': 'تمت الإضافة.',
    'Modifier : {nom}': 'تعديل: {nom}',
    'Modifications enregistrées.': 'تم حفظ التعديلات.',
    'Supprimer cet élément ?': 'هل تريد حذف هذا العنصر؟',
    'Supprimé.': 'تم الحذف.',
    'Mot de passe actuel': 'كلمة المرور الحالية',
    'Nouveau mot de passe': 'كلمة المرور الجديدة',
    'Changer le mot de passe': 'تغيير كلمة المرور',
    'Mot de passe modifié.': 'تم تغيير كلمة المرور.',
    'Nouveau mot de passe pour {nom}': 'كلمة مرور جديدة لـ {nom}',
    '8 caractères minimum. Communiquez-le à la personne, qui pourra ensuite le changer.': '8 أحرف على الأقل. سلّمها للشخص المعني ليتمكن من تغييرها بعد ذلك.',
    'Réinitialiser': 'إعادة التعيين',
    'Mot de passe réinitialisé.': 'تمت إعادة تعيين كلمة المرور.',
    'Supprimer le compte de {nom} ET tous ses projets ? Action irréversible.': 'هل تريد حذف حساب {nom} وجميع مشاريعه؟ لا يمكن التراجع عن هذا الإجراء.',
    'Compte supprimé.': 'تم حذف الحساب.',
    'Titre du document *': 'عنوان الوثيقة *',
    'Type de document': 'نوع الوثيقة',
    'Lien (Google Drive, OneDrive…)': 'رابط (Google Drive، OneDrive…)',
    'Le lien doit permettre à l’équipe et au bureau d’ouvrir le document.': 'يجب أن يتيح الرابط للفريق وللمكتب فتح الوثيقة.',
    'Ou déposer un fichier ({n} Mo max)': 'أو رفع ملف ({n} ميغابايت كحد أقصى)',
    'PDF, images, Word, Excel, PowerPoint, texte, CSV, ZIP.': 'PDF، صور، Word، Excel، PowerPoint، نص، CSV، ZIP.',
    'Modifier le document': 'تعديل الوثيقة',
    'Document enregistré.': 'تم حفظ الوثيقة.',
    'Responsables de projet': 'مسؤولو المشاريع',
    '{n} compte(s) créé(s) avec le code d’accès.': 'عدد الحسابات المنشأة برمز الدخول: {n}.',
    'Nom': 'الاسم',
    'Inscrit le': 'تاريخ التسجيل',
    'Personne ne s’est encore inscrit.': 'لم يسجل أي شخص بعد.',
    'Les 60 dernières modifications, tous projets confondus.': 'آخر 60 تعديلًا في جميع المشاريع.',
    'Aucune activité pour le moment.': 'لا يوجد نشاط حاليًا.',
    'Projet introuvable.': 'المشروع غير موجود.',
    'Oups': 'عذرًا',
    'Recharger': 'إعادة التحميل',
    'Fiche technique': 'البطاقة التقنية',
    'Équipe': 'الفريق',
    'Suivi': 'المتابعة',
    'activité': 'نشاط',
    'opération': 'عملية',
    'membre': 'عضو',
    'remarque': 'ملاحظة',
    'Une erreur est survenue.': 'حدث خطأ.',

    /* Messages du serveur */
    'Accès réservé au bureau.': 'الوصول مخصص للمكتب فقط.',
    'Adresse e-mail invalide.': 'عنوان البريد الإلكتروني غير صالح.',
    'Ancien mot de passe incorrect.': 'كلمة المرور القديمة غير صحيحة.',
    'Aucun fichier reçu.': 'لم يتم استلام أي ملف.',
    'Aucune modification.': 'لا توجد أي تعديلات.',
    'Base de données non liée (liaison « DB » manquante). Consultez le guide de déploiement.': 'قاعدة البيانات غير مربوطة (الربط « DB » مفقود). راجع دليل النشر.',
    'Cet élément n’est pas modifiable.': 'هذا العنصر غير قابل للتعديل.',
    'Code d’accès de l’association incorrect.': 'رمز دخول الجمعية غير صحيح.',
    'Configuration incomplète : les variables ACCESS_CODE, ADMIN_PASSWORD et SESSION_SECRET sont requises.': 'الإعداد غير مكتمل: المتغيرات ACCESS_CODE وADMIN_PASSWORD وSESSION_SECRET مطلوبة.',
    'E-mail ou mot de passe incorrect.': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    'Erreur interne du serveur.': 'خطأ داخلي في الخادم.',
    'Fichier introuvable.': 'الملف غير موجود.',
    'Fichier trop volumineux (maximum 15 Mo).': 'الملف كبير جدًا (الحد الأقصى 15 ميغابايت).',
    'Introuvable.': 'غير موجود.',
    'La date de fin ne peut pas précéder la date de début.': 'لا يمكن أن يسبق تاريخ النهاية تاريخ البداية.',
    'Le dépôt de fichiers n’est pas activé. Ajoutez plutôt un lien (Google Drive, etc.).': 'رفع الملفات غير مفعّل. أضف رابطًا بدلًا من ذلك (Google Drive، إلخ).',
    'Le mot de passe doit contenir au moins 8 caractères.': 'يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل.',
    'Le nouveau mot de passe doit contenir au moins 8 caractères.': 'يجب أن تحتوي كلمة المرور الجديدة على 8 أحرف على الأقل.',
    'Les projets sont créés par les responsables de projet.': 'المشاريع ينشئها مسؤولو المشاريع.',
    'Membre introuvable.': 'العضو غير موجود.',
    'Mot de passe du bureau incorrect.': 'كلمة مرور المكتب غير صحيحة.',
    'Non applicable au compte du bureau.': 'غير مطبق على حساب المكتب.',
    'Requête invalide.': 'طلب غير صالح.',
    'Requête refusée.': 'تم رفض الطلب.',
    'Route introuvable.': 'المسار غير موجود.',
    'Seul le bureau peut supprimer ce commentaire.': 'المكتب وحده يمكنه حذف هذا التعليق.',
    'Le stockage de fichiers est momentanément indisponible. Réessayez plus tard ou ajoutez un lien.': 'تخزين الملفات غير متاح مؤقتًا. أعد المحاولة لاحقًا أو أضف رابطًا.',
    'Le stockage de fichiers est momentanément indisponible. Réessayez plus tard.': 'تخزين الملفات غير متاح مؤقتًا. أعد المحاولة لاحقًا.',
    'Stockage de fichiers non activé.': 'تخزين الملفات غير مفعّل.',
    'Trop de tentatives. Réessayez dans quelques minutes.': 'محاولات كثيرة. أعد المحاولة بعد بضع دقائق.',
    'Type de fichier non autorisé (PDF, images, Word, Excel, PowerPoint, texte, CSV, ZIP).': 'نوع الملف غير مسموح به (PDF، صور، Word، Excel، PowerPoint، نص، CSV، ZIP).',
    'Un compte existe déjà avec cet e-mail. Connectez-vous.': 'يوجد حساب بهذا البريد الإلكتروني. سجّل الدخول.',
    'Veuillez indiquer un lien ou déposer un fichier.': 'يرجى إدخال رابط أو رفع ملف.',
    'Veuillez saisir votre nom complet.': 'يرجى إدخال اسمك الكامل.',
    'Élément introuvable.': 'العنصر غير موجود.',

    /* Nouveautés : mot de passe oublié, suppression, justificatifs, remarques */
    'Mot de passe oublié ? Contactez le bureau.': 'هل نسيت كلمة المرور؟ تواصل مع المكتب.',
    'Mot de passe oublié ?': 'هل نسيت كلمة المرور؟',
    'Saisissez l’adresse e-mail de votre compte. Nous vous enverrons un lien pour choisir un nouveau mot de passe.': 'أدخل البريد الإلكتروني الخاص بحسابك. سنرسل إليك رابطًا لاختيار كلمة مرور جديدة.',
    'Envoyer le lien': 'إرسال الرابط',
    'Retour à la connexion': 'العودة إلى تسجيل الدخول',
    'Confirmer le mot de passe': 'تأكيد كلمة المرور',
    'Enregistrer le mot de passe': 'حفظ كلمة المرور',
    'Suppression demandée': 'طُلب الحذف',
    'Demandes de suppression en attente : {n}': 'طلبات الحذف قيد الانتظار: {n}',
    'Examiner': 'مراجعة',
    'Voir la pièce': 'عرض الوثيقة',
    'Justificatif manquant': 'وثيقة الإثبات مفقودة',
    'Le responsable demande la suppression de ce projet.': 'يطلب المسؤول حذف هذا المشروع.',
    'Motif :': 'السبب:',
    'Demande du {d}': 'طلب بتاريخ {d}',
    'Approuver et supprimer': 'الموافقة والحذف',
    'Refuser la demande': 'رفض الطلب',
    'Suppression demandée — en attente de la validation du bureau.': 'تم طلب الحذف — في انتظار موافقة المكتب.',
    'Annuler la demande': 'إلغاء الطلب',
    'Le bureau a refusé la demande de suppression.': 'رفض المكتب طلب الحذف.',
    'Réponse du bureau :': 'رد المكتب:',
    'Supprimer définitivement': 'حذف نهائي',
    'Demander la suppression': 'طلب الحذف',
    'Aujourd’hui': 'اليوم',
    'Hier': 'أمس',
    'Messages du bureau': 'رسائل المكتب',
    'Messages du responsable': 'رسائل المسؤول(ة)',
    'Du plus ancien au plus récent': 'من الأقدم إلى الأحدث',
    'Écrire un message…': 'اكتب رسالة…',
    'Envoyer': 'إرسال',
    'Référence du justificatif': 'مرجع وثيقة الإثبات',
    'N° de chèque, de facture, de reçu…': 'رقم الشيك أو الفاتورة أو الوصل…',
    'Pièce justificative (chèque, facture, reçu…) *': 'وثيقة الإثبات (شيك، فاتورة، وصل…) *',
    'Un fichier est déjà joint. Choisissez-en un nouveau seulement pour le remplacer.': 'يوجد ملف مرفق بالفعل. اختر ملفًا جديدًا فقط إذا أردت استبداله.',
    'Photo ou scan : PDF, image… ({n} Mo max)': 'صورة أو نسخة ممسوحة: PDF، صورة… ({n} ميغابايت كحد أقصى)',
    'Lien vers la pièce justificative *': 'رابط وثيقة الإثبات *',
    'Le stockage de fichiers n’est pas activé : collez un lien (Google Drive…).': 'تخزين الملفات غير مفعّل: ألصق رابطًا (Google Drive…).',
    'Demander la suppression du projet': 'طلب حذف المشروع',
    'Motif de la demande *': 'سبب الطلب *',
    'Le bureau examinera votre demande. Le projet reste visible jusqu’à sa décision.': 'سيدرس المكتب طلبك. يبقى المشروع ظاهرًا إلى حين اتخاذ قراره.',
    'Envoyer la demande': 'إرسال الطلب',
    'Demande envoyée au bureau.': 'تم إرسال الطلب إلى المكتب.',
    'Annuler votre demande de suppression ?': 'هل تريد إلغاء طلب الحذف؟',
    'Demande annulée.': 'تم إلغاء الطلب.',
    'Approuver la suppression du projet « {titre} » ? Le projet et toutes ses données seront supprimés définitivement.': 'هل توافق على حذف المشروع « {titre} »؟ سيتم حذف المشروع وجميع بياناته نهائيًا.',
    'Refuser la demande de suppression': 'رفض طلب الحذف',
    'Message au responsable (facultatif)': 'رسالة إلى المسؤول(ة) (اختياري)',
    'Demande refusée.': 'تم رفض الطلب.',
    'Facultatif si un fichier est joint.': 'اختياري إذا تم إرفاق ملف.',
    'Ajoutez un fichier, un lien, ou les deux : au moins l’un des deux est obligatoire.': 'أضف ملفًا أو رابطًا أو كليهما: واحد منهما على الأقل إجباري.',
    'Ajoutez un fichier ou un lien : l’un des deux est obligatoire.': 'أضف ملفًا أو رابطًا: واحد منهما إجباري.',
    'Les deux mots de passe ne sont pas identiques.': 'كلمتا المرور غير متطابقتين.',
    'Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.': 'تم تغيير كلمة المرور. يمكنك الآن تسجيل الدخول.',
    'Si un compte existe avec cette adresse, un e-mail vient d’être envoyé. Le lien est valable 1 heure. Pensez à vérifier vos courriers indésirables.': 'إذا كان هناك حساب بهذا العنوان، فقد تم إرسال رسالة إلكترونية. الرابط صالح لمدة ساعة واحدة. تحقق أيضًا من مجلد الرسائل غير المرغوب فيها.',

    /* Nouveaux messages du serveur */
    'L’envoi d’e-mails n’est pas configuré. Contactez le bureau pour réinitialiser votre mot de passe.': 'إرسال البريد الإلكتروني غير مُعدّ. تواصل مع المكتب لإعادة تعيين كلمة المرور.',
    'Ce lien est invalide ou a expiré. Refaites une demande de réinitialisation.': 'هذا الرابط غير صالح أو انتهت صلاحيته. أعد طلب إعادة التعيين.',
    'La suppression d’un projet doit être approuvée par le bureau. Envoyez une demande de suppression.': 'يجب أن يوافق المكتب على حذف المشروع. أرسل طلب حذف.',
    'Le bureau peut supprimer directement le projet.': 'يمكن للمكتب حذف المشروع مباشرة.',
    'Veuillez indiquer le motif de la demande.': 'يرجى ذكر سبب الطلب.',
    'Une demande de suppression est déjà en attente.': 'يوجد طلب حذف قيد الانتظار بالفعل.',
    'Aucune demande de suppression en attente.': 'لا يوجد طلب حذف قيد الانتظار.',
    'La pièce justificative (chèque, facture, reçu…) est obligatoire : déposez un fichier.': 'وثيقة الإثبات (شيك، فاتورة، وصل…) إجبارية: ارفع ملفًا.',
    'Indiquez un lien vers la pièce justificative (chèque, facture, reçu…).': 'أدخل رابطًا لوثيقة الإثبات (شيك، فاتورة، وصل…).',
    'La pièce justificative (chèque, facture, reçu…) est obligatoire.': 'وثيقة الإثبات (شيك، فاتورة، وصل…) إجبارية.',
    'Ajoutez un fichier ou un lien.': 'أضف ملفًا أو رابطًا.'
  };

  /* ---------- Valeurs enregistrées en français dans la base (catégories, statuts, types, historique) ---------- */
  var VAL = {
    'Compte désactivé': 'تم تعطيل حساب',
    'Compte réactivé': 'تمت إعادة تفعيل حساب',
    'Éducation et soutien scolaire': 'التعليم والدعم المدرسي',
    'Protection de l’enfance': 'حماية الطفولة',
    'Santé et sensibilisation': 'الصحة والتحسيس',
    'Autonomisation économique des femmes': 'التمكين الاقتصادي للنساء',
    'Formation et alphabétisation': 'التكوين ومحو الأمية',
    'Aide sociale et humanitaire': 'المساعدة الاجتماعية والإنسانية',
    'Culture, sport et loisirs': 'الثقافة والرياضة والترفيه',
    'Environnement et développement local': 'البيئة والتنمية المحلية',
    'Campagne / événement': 'حملة / تظاهرة',
    'Autre': 'أخرى',

    'En préparation': 'قيد الإعداد',
    'En cours': 'قيد التنفيذ',
    'En pause': 'متوقف مؤقتًا',
    'Terminé': 'منتهٍ',
    'Annulé': 'ملغى',

    'Prévue': 'مبرمجة',
    'Réalisée': 'منجزة',
    'Reportée': 'مؤجلة',
    'Annulée': 'ملغاة',

    'Fiche technique': 'البطاقة التقنية',
    'Convention / partenariat': 'اتفاقية / شراكة',
    'Budget': 'الميزانية',
    'Rapport d’activité': 'تقرير الأنشطة',
    'Rapport financier': 'التقرير المالي',
    'Liste de bénéficiaires': 'لائحة المستفيدين',
    'Photos / médias': 'صور / وسائط',
    'Facture / justificatif': 'فاتورة / وثيقة إثبات',

    'Nouveau compte': 'حساب جديد',
    'Projet créé': 'تم إنشاء مشروع',
    'Fiche projet modifiée': 'تم تعديل بطاقة المشروع',
    'Projet supprimé': 'تم حذف مشروع',
    'Mot de passe réinitialisé': 'تمت إعادة تعيين كلمة المرور',
    'Compte supprimé': 'تم حذف حساب',
    'Document ajouté': 'تمت إضافة وثيقة',
    'Activité ajouté(e)': 'تمت إضافة نشاط',
    'Activité modifié(e)': 'تم تعديل نشاط',
    'Activité supprimé(e)': 'تم حذف نشاط',
    'Écriture financière ajouté(e)': 'تمت إضافة عملية مالية',
    'Écriture financière modifié(e)': 'تم تعديل عملية مالية',
    'Écriture financière supprimé(e)': 'تم حذف عملية مالية',
    'Document ajouté(e)': 'تمت إضافة وثيقة',
    'Document modifié(e)': 'تم تعديل وثيقة',
    'Document supprimé(e)': 'تم حذف وثيقة',
    'Membre de l’équipe ajouté(e)': 'تمت إضافة عضو إلى الفريق',
    'Membre de l’équipe modifié(e)': 'تم تعديل عضو في الفريق',
    'Membre de l’équipe supprimé(e)': 'تم حذف عضو من الفريق',
    'Mise à jour ajouté(e)': 'تمت إضافة تحديث',
    'Mise à jour modifié(e)': 'تم تعديل تحديث',
    'Mise à jour supprimé(e)': 'تم حذف تحديث',
    'Commentaire ajouté(e)': 'تمت إضافة تعليق',
    'Commentaire modifié(e)': 'تم تعديل تعليق',
    'Commentaire supprimé(e)': 'تم حذف تعليق',
    'Suppression demandée': 'تم طلب حذف مشروع',
    'Suppression approuvée': 'تمت الموافقة على حذف مشروع',
    'Suppression refusée': 'تم رفض طلب حذف مشروع',
    'Demande de suppression annulée': 'تم إلغاء طلب حذف مشروع',
    'Mot de passe réinitialisé par e-mail': 'تمت إعادة تعيين كلمة المرور عبر البريد الإلكتروني'
  };

  /* ---------- Pluriels arabes : [1, 2, 3 à 10, 11 et plus] ---------- */
  var PL = {
    '{n} nouveau(x) message(s)': ['رسالة جديدة', 'رسالتان جديدتان', '{n} رسائل جديدة', '{n} رسالة جديدة'],
    'il y a {n} jours': ['منذ يوم', 'منذ يومين', 'منذ {n} أيام', 'منذ {n} يومًا'],
    'il y a {n} mois': ['منذ شهر', 'منذ شهرين', 'منذ {n} أشهر', 'منذ {n} شهرًا'],
    'Ce projet n’a pas été mis à jour depuis {n} jours.': [
      'لم يتم تحديث هذا المشروع منذ يوم.',
      'لم يتم تحديث هذا المشروع منذ يومين.',
      'لم يتم تحديث هذا المشروع منذ {n} أيام.',
      'لم يتم تحديث هذا المشروع منذ {n} يومًا.'
    ]
  };

  /* ---------- Libellés de champs dans les messages d'erreur du serveur ---------- */
  var LABELS = {
    'Titre du projet': 'عنوان المشروع', 'Catégorie': 'الفئة', 'Statut': 'الحالة', 'Description': 'الوصف',
    'Objectifs': 'الأهداف', 'Public cible': 'الفئة المستهدفة', 'Bénéficiaires prévus': 'المستفيدون المتوقعون',
    'Bénéficiaires atteints': 'المستفيدون الفعليون', 'Lieu': 'المكان', 'Date de début': 'تاريخ البداية',
    'Date de fin': 'تاريخ النهاية', 'Budget prévu': 'الميزانية المقررة', 'Sources de financement': 'مصادر التمويل',
    'Partenaires': 'الشركاء', 'Responsable du projet': 'مسؤول(ة) المشروع', 'Contact': 'التواصل',
    'Indicateurs de réussite': 'مؤشرات النجاح', 'Risques et difficultés': 'المخاطر والصعوبات', 'Progression': 'التقدم',
    'Titre': 'العنوان', 'Type': 'النوع', 'Libellé': 'البيان', 'Montant': 'المبلغ', 'Date': 'التاريخ',
    'Justificatif': 'وثيقة الإثبات', 'Lien': 'الرابط', 'Type de document': 'نوع الوثيقة', 'Nom': 'الاسم',
    'Rôle': 'الدور', 'Téléphone': 'الهاتف', 'E-mail': 'البريد الإلكتروني', 'Message': 'الرسالة',
    'Participants': 'المشاركون', 'Commentaire': 'التعليق', 'Motif': 'السبب', 'Lien du justificatif': 'رابط وثيقة الإثبات'
  };
  function lab(x) { return LABELS[x] || x; }

  var PATTERNS = [
    [/^Fichier trop volumineux \(maximum (\d+) Mo\)\.$/, function (m) { return 'الملف كبير جدًا (الحد الأقصى ' + m[1] + ' ميغابايت).'; }],
    [/^Le champ « (.+) » est obligatoire\.$/, function (m) { return 'الحقل « ' + lab(m[1]) + ' » إجباري.'; }],
    [/^Valeur invalide pour « (.+) »\.$/, function (m) { return 'قيمة غير صالحة للحقل « ' + lab(m[1]) + ' ».'; }],
    [/^« (.+) » est trop long \(maximum (\d+) caractères\)\.$/, function (m) { return '« ' + lab(m[1]) + ' » طويل جدًا (الحد الأقصى ' + m[2] + ' حرفًا).'; }],
    [/^« (.+) » doit être un nombre entier valide\.$/, function (m) { return 'يجب أن يكون « ' + lab(m[1]) + ' » عددًا صحيحًا.'; }],
    [/^« (.+) » doit être un montant valide\.$/, function (m) { return 'يجب أن يكون « ' + lab(m[1]) + ' » مبلغًا صحيحًا.'; }],
    [/^« (.+) » doit être une date valide\.$/, function (m) { return 'يجب أن يكون « ' + lab(m[1]) + ' » تاريخًا صحيحًا.'; }],
    [/^« (.+) » doit être un lien valide commençant par https:\/\/\.$/, function (m) { return 'يجب أن يكون « ' + lab(m[1]) + ' » رابطًا صالحًا يبدأ بـ https://.'; }]
  ];

  /* ---------- API publique ---------- */
  function fill(s, p) {
    return p ? s.replace(/\{(\w+)\}/g, function (m, k) { return p[k] !== undefined ? p[k] : m; }) : s;
  }

  window.getLang = function () { return LANG; };

  window.t = function (key, params) {
    var s = key;
    if (LANG === 'ar') s = AR[key] !== undefined ? AR[key] : VAL[key] !== undefined ? VAL[key] : key;
    return fill(s, params);
  };

  // Valeur enregistrée en français (catégorie, statut, type, action de l'historique)
  window.tv = function (v) {
    if (LANG !== 'ar') return v;
    return VAL[v] !== undefined ? VAL[v] : AR[v] !== undefined ? AR[v] : v;
  };

  // Texte avec nombre (pluriel arabe)
  window.tp = function (key, n) {
    if (LANG === 'ar' && PL[key]) {
      var f = PL[key];
      var r = n % 100;
      var s = n === 1 ? f[0] : n === 2 ? f[1] : r >= 3 && r <= 10 ? f[2] : f[3];
      return s.replace(/\{n\}/g, n);
    }
    return key.replace(/\{n\}/g, n);
  };

  // Message d'erreur du serveur
  window.tErr = function (msg) {
    if (LANG !== 'ar') return msg;
    if (AR[msg] !== undefined) return AR[msg];
    for (var i = 0; i < PATTERNS.length; i++) {
      var m = msg.match(PATTERNS[i][0]);
      if (m) return PATTERNS[i][1](m);
    }
    return msg;
  };

  // Détail de l'historique (ex. « Nom (2 projet(s)) »)
  window.tdet = function (s) {
    if (LANG !== 'ar') return s;
    var D = { 'Type': 'النوع', 'Libellé': 'البيان', 'Catégorie': 'الفئة', 'Montant': 'المبلغ', 'Date': 'التاريخ', 'Référence': 'المرجع', 'Lien': 'الرابط', 'Pièce': 'الوثيقة' };
    return String(s)
      .replace(/\((\d+) projet\(s\)\)$/, '(المشاريع: $1)')
      .replace(/(^| ; |— )(Type|Libellé|Catégorie|Montant|Date|Référence|Lien|Pièce) : /g, function (m, a, k) { return a + D[k] + ' : '; })
      .replace('Pièce remplacée (l’ancienne est conservée)', 'تم استبدال الوثيقة (السابقة محفوظة)')
      .replace('aucun changement de valeur', 'لا تغيير في القيم');
  };

  function applyDir() {
    var h = document.documentElement;
    h.lang = LANG;
    h.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    document.title = LANG === 'ar' ? 'نساء سوس — تتبع المشاريع' : 'Nissae Souss — Suivi des projets';
  }

  window.setLangPref = function (l) {
    LANG = l === 'ar' ? 'ar' : 'fr';
    try { localStorage.setItem('lang', LANG); } catch (e) { /* ignoré */ }
    applyDir();
  };

  applyDir();
})();