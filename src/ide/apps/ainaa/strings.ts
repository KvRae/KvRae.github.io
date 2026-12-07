/**
 * Texts in both languages: [Arabic, English].
 * App strings come from res/values-ar and res/values (strings.xml). The sheet's hardcoded Arabic is translated here.
 * Onboarding, "behind the scenes" and activation texts are the mock's own, describing what the app's code does
 * (MyVpnService, MyAccessibilityService, LockOverlayManager, AppDeviceAdminReceiver, BootReceiver, watchdogs).
 */

export type Lang = "ar" | "en";

const T = {
    // Top bar, drawer
    blockApps: ["حجب تطبيق", "Block an app"],
    menu: ["القائمة", "Menu"],
    whoWeAre: ["من نحن", "Who We Are"],
    supportUs: ["ادعمنا", "Support Us"],
    customerService: ["خدمة العملاء", "Customer Service"],
    joinUs: ["إنضم الينا", "Join Us"],
    facebook: ["فيسبوك", "Facebook"],
    whatsapp: ["واتساب", "WhatsApp"],
    youtube: ["يوتيوب", "YouTube"],
    language: ["English", "العربية"],
    languageHint: ["اللغة", "Language"],
    close: ["إغلاق", "Close"],
    // Drawer actions (mock: the app's drawer items have no action yet)
    aboutText: [
        "عينا سلسبيلا تطبيق من مفازة يساعدك على الابتعاد عن المحتوى الضار على هاتفك.",
        "Ainan Salsabila is an app by Mafaza that helps you stay away from harmful content on your phone.",
    ],
    serviceText: ["كيف يمكننا مساعدتك؟", "How can we help?"],
    servicePage: ["صفحة خدمة العملاء", "Customer service page"],
    opensSite: ["يفتح في المتصفح", "Opens in the browser"],

    // Onboarding (mock)
    skip: ["تخطي", "Skip"],
    next: ["التالي", "Next"],
    back: ["رجوع", "Back"],
    getStarted: ["ابدأ الآن", "Get started"],
    ob1Title: ["تصفح أكثر أماناً على الهاتف كله", "Safer browsing on the whole phone"],
    ob1Sub: ["حجب على مستوى DNS", "Filtering at the DNS level"],
    ob1Text: [
        "يوجّه التطبيق هاتفك إلى خوادم DNS للفلترة، فلا تفتح المواقع الضارة في أي متصفح أو تطبيق. اختر الحماية المنخفضة أو العالية.",
        "The app points your phone to filtering DNS servers, so harmful sites don't open in any browser or app. You pick Low or High protection.",
    ],
    ob2Title: ["احجب التطبيقات التي تختارها", "Block the apps you choose"],
    ob2Sub: ["شاشة قفل تغطيها", "A lock screen covers them"],
    ob2Text: [
        "اختر تطبيقاً فيُحجب نهائياً: عند فتحه تظهر شاشة القفل بدلاً منه. ويمكن أيضاً رصد كلمات محظورة على الشاشة.",
        "Pick an app and it is blocked for good: opening it shows a lock screen instead. Blocked words on screen can be caught too.",
    ],
    ob3Title: ["يصعب إيقافها", "Hard to switch off"],
    ob3Sub: ["مصممة للحظات الضعف", "Built for moments of weakness"],
    ob3Text: [
        "يلاحظ التطبيق محاولات تعطيله أو حذفه ويغطي شاشة الإعدادات. ويمكنك تفعيل خاصية عدم الحذف، فلا يُزال إلا عبر خدمة العملاء.",
        "The app notices attempts to disable or uninstall it and covers the settings screen. You can also turn on anti-deletion, so it can only be removed through customer support.",
    ],
    ob4Title: ["جاهز في دقيقة", "Ready in about a minute"],
    ob4Sub: ["ثلاث خطوات", "Three steps"],
    ob4Step1: ["اختر مستوى الحماية", "Choose a protection level"],
    ob4Step2: ["اسمح بالأذونات، ونشرح لك كل إذن", "Allow the permissions, each one explained"],
    ob4Step3: ["أكّد وابدأ الحماية", "Confirm and start protection"],

    // Enable protection
    stayOnSafeSide: ["ابقَ في الجانب الآمن", "Stay on the safe side"],
    chooseLevel: ["اختر مستوى الحماية", "Choose protection level"],
    lowTitle: ["الحماية المنخفضة", "Low Protection"],
    lowText: [
        "تحجب لك فقط الأساسيات التي قد تُزعجك أو تُعدّ غير مناسبة. مع إبقاء معظم المحتوى متاحاً لتصفح أكثر حرية مثل:",
        "Blocks only the essentials that may annoy or be inappropriate while keeping most content accessible for more freedom, such as:",
    ],
    highTitle: ["الحماية العالية", "High Protection"],
    highText: [
        "توفر لك حماية شاملة من معظم أنواع المحتوى غير المرغوب فيه، مما يضمن تجربة تصفح أكثر أماناً وراحة مثل:",
        "Provides full protection against most unwanted or harmful content for a safer, more comfortable browsing experience, such as:",
    ],
    porn: ["الإباحية", "Pornography"],
    gambling: ["القمار", "Gambling"],
    ads: ["الإعلانات", "Ads"],
    jokes: ["المزاح", "Jokes"],
    behavior: ["الأدب غير المناسب", "Improper Behavior"],
    arabicSites: ["المواقع العربية الغير لائقة", "Inappropriate Arabic websites"],
    allLow: ["كل ما في الحماية المنخفضة", "Everything in Low Protection"],
    music: ["الموسيقى", "Music"],
    movies: ["الأفلام", "Movies"],
    tiktok: ["التيك توك", "TikTok"],
    enableProtection: ["تفعيل الحماية", "Enable Protection"],
    pickLevelFirst: ["إختر مستوي الحماية أولاً", "Please select a protection level first"],
    stepLevel: ["المستوى", "Level"],
    stepPermissions: ["الأذونات", "Permissions"],
    stepConfirm: ["التأكيد", "Confirm"],

    // Permissions
    cancel: ["الغاء", "Cancel"],
    ok: ["موافق", "OK"],
    allow: ["سماح", "Allow"],
    behindScenes: ["ماذا يحدث في الخلفية", "What happens in the background"],
    permissionOf: ["إذن", "Permission"],
    of: ["من", "of"],
    notificationTitle: ["إذن الإشعارات", "Notification Permission"],
    notificationText: ["يحتاج هذا التطبيق إلى إذن الإشعارات.", "This app requires notification permission."],
    notificationWhy: [
        "يعرض إشعاراً دائماً «الحماية مفعلة» حتى يُبقي أندرويد خدمات الحماية تعمل في الخلفية.",
        "Shows a permanent “Protection is active” notification, so Android keeps the protection services running in the background.",
    ],
    vpnTitle: ["إذن VPN", "VPN Permission"],
    vpnText: ["يحتاج هذا التطبيق إلى إذن VPN لإنشاء اتصال آمن.", "This app requires VPN permission to establish a secure connection."],
    vpnWhy: [
        "يُنشئ شبكة VPN محلية على الهاتف لا تمر بها بياناتك إلى أي خادم: هي فقط تغيّر خوادم DNS التي يسألها الهاتف، فلا تُفتح المواقع المحجوبة.",
        "Creates a local VPN on the phone. Your traffic isn't sent through any server: it only changes which DNS servers the phone asks, so blocked sites don't resolve.",
    ],
    overlayTitle: ["إذن العرض فوق التطبيقات", "Display Over Apps Permission"],
    overlayText: ["يحتاج هذا التطبيق إلى إذن العرض فوق التطبيقات للظهور فوق التطبيقات الأخرى.", "This app requires permission to display over other apps."],
    overlayWhy: [
        "يسمح للتطبيق برسم شاشة القفل فوق تطبيق محجوب أو فوق صفحة إعدادات تحاول تعطيل الحماية.",
        "Lets the app draw its lock screen on top of a blocked app, or of a settings page that tries to turn protection off.",
    ],
    accessibilityTitle: ["إذن إمكانية الوصول", "Accessibility Permission"],
    accessibilityText: ["يحتاج هذا التطبيق إلى إذن إمكانية الوصول لتوفير ميزات إضافية.", "This app requires accessibility permission to provide additional features."],
    accessibilityWhy: [
        "يقرأ أي تطبيق وأي شاشة مفتوحة، ليكتشف التطبيقات المحجوبة والكلمات المحظورة وشاشات الإعدادات أو الحذف التي تحاول تعطيل التطبيق.",
        "Reads which app and screen are open, to spot blocked apps, blocked words, and the settings or uninstall screens that try to disable the app.",
    ],
    adminTitle: ["تفعيل ميزة المسؤول", "Device Admin"],
    adminText: [
        "يحتاج التطبيق إلى تفعيل ميزة المسؤول عن الجهاز لحظر التطبيقات بشكل فعال. يرجى تفعيل هذه الميزة للاستفادة الكاملة من وظائف التطبيق",
        "Please enable Device Admin to allow app blocking functionality.",
    ],
    notNow: ["ليس الآن", "Not now"],
    permDone: ["تم السماح", "Allowed"],
    permNeeded: ["لا تعمل الحماية بدون هذا الإذن. اضغط «تفعيل الحماية» عندما تكون جاهزاً.", "Protection can't work without this permission. Tap “Enable Protection” when you're ready."],
    adminWhy: [
        "يسجّل التطبيق كمسؤول عن الجهاز، فلا يسمح أندرويد بحذفه قبل إلغاء هذه الميزة، وإلغاؤها يعيدك إلى التطبيق.",
        "Registers the app as a device administrator: Android won't uninstall it until that is switched off, and switching it off brings you back to the app.",
    ],

    // Protection sheet
    enableHigh: ["تفعيل الحماية العالية", "Enable High Protection"],
    enableLow: ["تفعيل الحماية المنخفضة", "Enable Low Protection"],
    youCanAlso: ["يمكنك ايضا:", "You can also:"],
    antiDeletion: ["عدم حذف التطبيق", "Prevent uninstalling the app"],
    antiDeletionText: [
        "هذه الخاصية مصممة لضمان استمراريه الحماية و منع اي مستخدم من تعطيلها بسهولة.",
        "This feature is designed to keep protection running and stop anyone from disabling it easily.",
    ],
    uninstallTitle: ["سيكون من الصعب إزالة التطبيق بالطرق التقليدية (السحب او الحذف المباشر)", "It will be difficult to remove the app using traditional methods (dragging or direct deletion)"],
    uninstallText: [
        "في حال رغبتك بازالة التطبيق مستقبلا، سيتعين عليك التواصل مع خدمة العملاء و اتباع اجراءات التحقق و الفك الخاصة بهم.لذلك، فان موافقتك على تفعيل الحماية تعتبر موافقة صريحة منك على تفعيل خاصية عدم الحذف و الإلتزام بجميع قيود الحماية المترتبة عليها.",
        "If you wish to uninstall the app in the future, you will need to contact customer support and follow their verification and deactivation procedures. Therefore, your agreement to enable protection is considered explicit consent to activate the anti-deletion feature and to comply with all resulting protection restrictions.",
    ],
    confirmNoAdminTitle: ["هل أنت متأكد أنك لا تريد خاصية عدم حذف التطبيق؟", "Are you sure you do not want the anti-deletion feature?"],
    confirmNoAdminText: [
        "في لحظات الضعف، تكون قراراتنا غير صائبة. هذا الإعداد موجود عندما تضعف الإراده. الأفضل أن تأخذ وقتاً للتفكير قبل الموافقة.",
        "In moments of weakness, our decisions may not be right. This setting is here for when willpower falters. It is best to take time to think before agreeing.",
    ],
    undo: ["تراجع", "Cancel"],
    previous: ["السابق", "Back"],
    startProtection: ["بدأ الحماية", "Start protection"],
    step: ["الخطوة", "Step"],

    stepOptions: ["الخيارات", "Options"],
    recommended: ["موصى به", "Recommended"],
    readFirst: ["اقرأ قبل البدء", "Read before you start"],
    waitToRead: ["خذ لحظة للقراءة", "Take a moment to read"],

    // Turning protection off (mock: only through a code from customer service)
    turnOff: ["إيقاف الحماية", "Turn off protection"],
    turnOffCard: ["لا يمكن إيقاف الحماية إلا برمز من خدمة العملاء.", "Protection can only be turned off with a code from customer service."],
    turnOffTitle: ["إيقاف الحماية؟", "Turn off protection?"],
    turnOffText: [
        "هذا مقصود: حتى تحميك في لحظات الضعف، لا تُوقف الحماية إلا برمز لمرة واحدة من خدمة العملاء. راسلهم وسيردّون عليك بالرمز.",
        "This is on purpose: to protect you in moments of weakness, protection only turns off with a one-time code from customer service. Email them and they'll reply with your code.",
    ],
    turnOffStep1: ["أرسل بريداً إلى خدمة العملاء", "Email customer service"],
    turnOffStep2: ["يتحققون من طلبك ويرسلون رمزاً", "They check your request and send a code"],
    turnOffStep3: ["أدخل الرمز هنا لإيقاف الحماية", "Enter the code here to turn protection off"],
    emailSupport: ["مراسلة خدمة العملاء", "Email customer service"],
    keepProtection: ["إبقاء الحماية", "Keep protection"],
    newEmail: ["رسالة جديدة", "New email"],
    to: ["إلى", "To"],
    subject: ["الموضوع", "Subject"],
    mailSubject: ["طلب إيقاف الحماية", "Request to turn off protection"],
    mailBody: ["السلام عليكم، أرغب في إيقاف الحماية على جهازي. برجاء إرسال رمز الإيقاف.", "Hello, I would like to turn off protection on my device. Please send me the deactivation code."],
    deviceId: ["معرّف الجهاز", "Device ID"],
    sendEmail: ["إرسال البريد", "Send email"],
    demoNoSend: ["نسخة تجريبية: لا يُرسل أي بريد، ورد خدمة العملاء محاكاة.", "Demo: no email is sent, and customer service's reply is simulated."],
    emailSent: ["تم إرسال طلبك", "Request sent"],
    enterCode: ["أدخل الرمز المكوّن من 6 أرقام الذي أرسلته لك خدمة العملاء.", "Enter the 6-digit code customer service sent you."],
    waitingReply: ["في انتظار رد خدمة العملاء…", "Waiting for customer service to reply…"],
    replyFrom: ["رد من خدمة العملاء", "Reply from customer service"],
    yourCode: ["رمز الإيقاف الخاص بك:", "Your deactivation code:"],
    tapToFill: ["اضغط للإدخال", "Tap to fill"],
    wrongCode: ["الرمز غير صحيح، تحقق منه وحاول مرة أخرى.", "That code isn't right. Check it and try again."],
    codeLabel: ["رمز الإيقاف", "Deactivation code"],
    confirmTurnOff: ["تأكيد الإيقاف", "Turn off"],
    resend: ["إعادة الإرسال", "Send again"],
    protectionOff: ["تم إيقاف الحماية", "Protection turned off"],

    // Activation (mock: the steps of AppViewModel.activateProtection)
    activating: ["جاري تفعيل الحماية", "Turning on protection"],
    activatingSub: ["هذا ما يفعله التطبيق الآن على هاتفك", "This is what the app is doing on your phone right now"],
    actSave: ["حفظ مستوى الحماية", "Saving your protection level"],
    actSaveHigh: ["العالية: فلتر CleanBrowsing العائلي", "High: CleanBrowsing family filter"],
    actSaveLow: ["المنخفضة: خوادم DNS للحماية الأساسية", "Low: DNS servers for basic filtering"],
    actAccessibility: ["تشغيل خدمة إمكانية الوصول", "Starting the accessibility service"],
    actAccessibilityDetail: ["تراقب التطبيق والشاشة المفتوحة", "Watches the open app and screen"],
    actVpn: ["تشغيل خدمة VPN", "Starting the VPN service"],
    actVpnDetail: ["VPN محلي 10.0.0.2 · DNS", "Local VPN 10.0.0.2 · DNS"],
    actCheck: ["التأكد من أن الخدمتين تعملان", "Checking both services are running"],
    actCheckDetail: ["إشعار «الحماية مفعلة» ظاهر", "“Protection is active” notification shown"],
    actWatchdog: ["جدولة المراقبة", "Scheduling the watchdogs"],
    actWatchdogDetail: ["تعيد تشغيل الخدمات إن أوقفها أندرويد، وبعد إعادة تشغيل الهاتف", "Restart the services if Android stops them, and after a reboot"],

    // Activated
    activatedTitle: ["مبارك!! تم تفعيل الحماية", "Congratulations! Protection Activated"],
    activatedToast: ["تم تفعيل الحماية بنجاح", "Protection successfully activated"],
    testProtection: ["لإختبار الحماية،\nتأكد من أن تحتوي الصفحة الوهمية على ما يشبه هذه الصوره", "To test the protection,\nmake sure the dummy page contains something similar to this image"],
    foundBug: ["اكتشفت ثغرة او موقع غير محجوب؟", "Found a vulnerability or unblocked site?"],
    tellUs: ["أخبرنا بها", "Tell us"],
    noUpdate: ["لا يوجد تحديث متاح", "No updates available"],
    tapToCheck: ["اضغط للتحقق", "Tap to check"],
    checkingUpdate: ["جاري التحقق من وجود تحديثات", "Checking for updates…"],
    howToKnow: ["كيف أتأكد ان الحماية تعمل؟", "How do I know protection is active?"],
    tapHere: ["اضغط هنا", "Tap here"],
    runningNow: ["ما يعمل الآن", "Running now"],
    runDns: ["فلتر DNS", "DNS filter"],
    runWatcher: ["مراقبة التطبيقات والشاشات", "App and screen watcher"],
    runBlocked: ["التطبيقات المحجوبة", "Blocked apps"],
    runAntiDeletion: ["عدم الحذف", "Anti-deletion"],
    on: ["يعمل", "On"],
    off: ["متوقف", "Off"],
    levelHigh: ["العالية", "High"],
    levelLow: ["المنخفضة", "Low"],

    // Dialogs
    betaTitle: ["هذا إصدار تجريبي", "Beta Version"],
    betaText: [
        "يرجى ملاحظة أن هذا التطبيق في مرحلة التجربة وقد يحتوي على بعض المشاكل. برجاء إبلاغنا عن أي مشكلة تحدث معك، و انتظار الاصدارات القادمة المحسنة بإذن الله.",
        "Please note that this app is in beta and may contain some issues. Report any problems you encounter and stay tuned for future improvements.",
    ],
    blockAppTitle: ["حجب تطبيق معين", "Block a specific app"],
    blockAppText: ["بمجرد حجب برنامج، لن تتمكن من التراجع أو إعادة تشغيله لاحقاً", "Once an app is blocked, it can't be reopened or unblocked later."],
    blocked: ["محجوب", "Blocked"],
    block: ["حجب", "Block"],
    confirm: ["متأكد", "Confirm"],
    confirmBlock: ["تأكيد الحجب", "Confirm block"],
    instagram: ["انستغرام", "Instagram"],
    reportTitle: ["الإبلاغ عن مشكلة", "Report a Problem"],
    name: ["الاسم", "Name"],
    namePlaceholder: ["أحمد محمد", "Ahmed Mohamed"],
    phone: ["رقم الهاتف", "Phone number"],
    email: ["البريد الإلكتروني", "Email"],
    issue: ["وصف المشكلة", "Issue description"],
    issuePlaceholder: ["برجاء وصف المشكلة بدقة", "Please provide clear and concise details about the issue."],
    send: ["إرسال", "Send"],
    contactSoon: ["سنتواصل معك عبر البريد الإلكتروني أو الهاتف في أقرب وقت.", "We'll contact you by email or phone as soon as possible."],
    reportSent: ["تم إرسال التقرير بنجاح", "Report sent successfully"],
    congrats: ["مبروك تفعيل الحماية!!", "Congratulations! Protection Enabled"],
    howIntro: [
        "إن وجدت الحماية غير مفعلة، يمكنك التواصل مع أحد ممثلي خدمة العملاء للتأكد من أن الحماية تم تفعيلها عن طريق البحث الأمن الخاص بجوجل،",
        "If protection appears inactive, contact support to confirm it's enabled through Safe Search.",
    ],
    tapLink: ["اضغط على الرابط", "Tap the link"],
    howFailed: ["ماذا أفعل إن فشل تفعيل الحماية؟\n1. أغلق المتصفح وافتحه مرة أخرى\n2. أعد تشغيل الهاتف وافتحه مرة أخرى", "If protection activation fails:\n1. Close and reopen your browser\n2. Restart your phone and try again"],
    contactSupport: ["اضغط هنا للتواصل مع أحد ممثلي خدمة العملاء", "Tap here to contact customer support"],
    howOutro: ["إن لم تستطع بعد تفعيل الحماية، يمكنك التواصل مع أحد ممثلي خدمة العملاء عن طريق الرابط التالي", "If you still can't enable protection, you can contact customer support using the link below"],
    okay: ["حسناً", "OK"],

    // Support sheet
    supportText: ["دعمك يساعد علي تطويرنا بشكل مستمر", "Your support helps us develop continuously"],
    amount: ["المبلغ", "Amount"],
    amountPlaceholder: ["المبلغ بالجنية المصري", "Amount in EGP"],
    paymentMethod: ["طريقة الدفع", "Payment Method"],
    vodafone: ["فودافون كاش", "Vodafone Cash"],
    visa: ["فيزا", "Visa"],
    supportDev: ["دعم التطور", "Support Development"],
} satisfies Record<string, [string, string]>;

export type StringKey = keyof typeof T;

export const translate = (lang: Lang) => (key: StringKey) => T[key][lang === "ar" ? 0 : 1];

export const blockConfirmText = (lang: Lang, app: string) => (lang === "ar" ? `هل انت متأكد من انك تريد حجب ${app}` : `Are you sure you want to block ${app}?`);
