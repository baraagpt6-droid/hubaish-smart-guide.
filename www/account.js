'use strict';
(() => {
  const PRODUCTION_WORKER = 'https://hubaish-cms.baraagpt6.workers.dev';
  function resolveWorkerBase(){
    try{
      const localOrigin=(location.hostname==='localhost'&&['https:','http:','capacitor:'].includes(location.protocol));
      if(localOrigin){
        const candidate=localStorage.getItem('hubaish_auth_worker_url')||'';
        const url=new URL(candidate);
        if(url.protocol==='http:'&&['10.0.2.2','127.0.0.1','localhost'].includes(url.hostname)&&url.port==='8787'&&!url.username&&!url.password)return url.origin;
      }
    }catch{}
    return PRODUCTION_WORKER;
  }
  const WORKER = resolveWorkerBase();
  const ACCOUNT_REQUEST_TIMEOUT_MS = 4500;
  const GOOGLE_SIGN_IN_TIMEOUT_MS = 20000;
  async function fetchJSONWithTimeout(url,options={},timeoutMs=ACCOUNT_REQUEST_TIMEOUT_MS){
    const controller=new AbortController();
    const externalSignal=options.signal;
    const abort=()=>controller.abort();
    if(externalSignal){
      if(externalSignal.aborted)controller.abort();
      else externalSignal.addEventListener('abort',abort,{once:true});
    }
    const boundedTimeout=Math.min(ACCOUNT_REQUEST_TIMEOUT_MS,Math.max(1,Number(timeoutMs)||ACCOUNT_REQUEST_TIMEOUT_MS));
    const timer=window.setTimeout(()=>controller.abort(),boundedTimeout);
    try{
      const response=await fetch(url,{...options,signal:controller.signal,cache:options.cache||'no-store'});
      let data={};
      try{data=await response.json();}
      catch(error){
        if(controller.signal.aborted)throw error;
        data={error:'Invalid server response.'};
      }
      return {response,data};
    }catch(error){
      const failure=new Error(t('networkError'));
      failure.code=controller.signal.aborted||error?.name==='AbortError'?'NETWORK_TIMEOUT':'NETWORK_ERROR';
      throw failure;
    }finally{
      window.clearTimeout(timer);
      externalSignal?.removeEventListener?.('abort',abort);
    }
  }
  const SESSION_KEY = 'hubaish_identity_session_v1';
  const USER_KEY = 'hubaish_identity_user_v1';
  const $ = (selector, root=document) => root.querySelector(selector);
  const make = (tag, cls, value) => {
    const el=document.createElement(tag);
    if(cls) el.className=cls;
    if(value!==undefined) el.textContent=String(value);
    return el;
  };
  const COPY = {
    AR: {
      otpRequired:'أدخل رمز التحقق المكوّن من 6 أرقام.',checkEmail:'إن لم يصلك الرمز خلال دقيقة فافحص الرسائل غير المرغوب فيها أو اختر إنشاء حساب جديد.',nameRequired:'الاسم مطلوب.',googleLoading:'يجري الاتصال بحساب Google…',googleCanceled:'ألغيت تسجيل الدخول بحساب Google.',googleTimeout:'انتهت مهلة اختيار حساب Google. تحقق من اتصال الجهاز وحاول مجدداً.',
      account:'الحساب',signIn:'تسجيل الدخول',register:'إنشاء حساب',forgot:'استعادة كلمة المرور',
      google:'تسجيل الدخول بحساب Google',googleSetupRequired:'يلزم إكمال إعداد تسجيل الدخول بحساب Google أولاً.',googleAuthFailed:'تعذر فتح اختيار حساب Google. حاول مرة أخرى.',googleNoCredential:'لم تتم إضافة حساب Google إلى هذا الجهاز. أضف حساباً ثم حاول مرة أخرى.',
      email:'البريد الإلكتروني',name:'الاسم',role:'نوع الحساب',buyer:'مشتري',seller:'بائع',
      sendCode:'إرسال رمز التحقق',verify:'التحقق والمتابعة',code:'رمز التحقق المكون من 6 أرقام',
      changeEmail:'تغيير البريد الإلكتروني',invalidEmail:'أدخل بريداً إلكترونياً صحيحاً.',wrongCode:'رمز التحقق غير صحيح. راجع الرمز وحاول مرة أخرى.',expiredCode:'انتهت صلاحية الرمز. اطلب رمزاً جديداً.',attemptsExceeded:'تجاوزت عدد المحاولات المسموح. اطلب رمزاً جديداً.',cooldown:'انتظر انتهاء العدّاد قبل طلب رمز آخر.',networkError:'تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت وحاول مجدداً.',emailUnavailable:'إرسال البريد غير مفعّل حالياً. يلزم إعداد مزود البريد في Worker.',localTestNotice:'وضع اختبار محلي. سيظهر الرمز على هذا الجهاز ولن يُرسل كبريد.',
      password:'كلمة المرور الجديدة',passwordLogin:'الدخول بكلمة المرور',reset:'تعيين كلمة المرور',
      resend:'إعادة إرسال الرمز',back:'رجوع',close:'إغلاق',logout:'تسجيل الخروج',
      guest:'أنت تتصفح كزائر',guestCopy:'يمكنك استخدام الدليل دون إنشاء حساب.',
      accountReady:'الحساب متصل',upgradeSeller:'ترقية حسابي إلى بائع',sellerUpgradeDone:'تم تفعيل حساب البائع. يمكنك الآن إعداد متجرك.',publishConsent:'أوافق على إرسال المحتوى للمراجعة ونشره للعامة بعد اعتماده.',publishConsentRequired:'وافق على إرسال المحتوى للمراجعة ونشره للعامة بعد اعتماده.',deleteAccount:'حذف حسابي وبياناتي نهائياً',deleteAccountWarning:'سيؤدي هذا الإجراء إلى حذف الحساب وجلسات الدخول والمتجر والمنتجات والخصومات والصور والمفضلة ومقترحات الإعلاميين المرتبطة به. لا يمكن التراجع عن الحذف.',deleteAccountEmail:'اكتب بريد حسابك لتأكيد الحذف',deleteAccountProceed:'تأكيد الحذف النهائي',deleteAccountCancel:'إلغاء الحذف',accountDeleted:'تم حذف الحساب والبيانات المرتبطة به.',favorites:'مزامنة المفضلة',applyJob:'التقديم على وظيفة',
      jobId:'معرّف الوظيفة المنشورة',message:'رسالة التقديم',uploadTourism:'رفع صورة لمعلم سياحي',
      choosePhoto:'اختيار صورة',chooseProduct:'اختر المنتج',discountUntil:'نهاية العرض',upload:'رفع الصورة للمراجعة',shop:'إدارة متجري',shopName:'اسم المتجر',
      uzlah:'العزلة',chooseUzlah:'اختر العزلة',maps:'رابط خرائط Google',contact:'رقم التواصل أو واتساب',shopCategory:'تصنيف المتجر',shopDescription:'نبذة عن المتجر',chooseShopCategory:'اختر تصنيف المتجر',saveShop:'إرسال المتجر للمراجعة',
      product:'إضافة منتج',productName:'اسم المنتج',description:'الوصف',price:'السعر',currency:'العملة',
      productSave:'إرسال المنتج للمراجعة',discount:'إضافة تخفيض',discountTitle:'اسم التخفيض',percent:'نسبة التخفيض %',
      discountSave:'إرسال التخفيض للمراجعة',preview:'معاينة متجري كزائر',returnDashboard:'العودة إلى لوحة البائع',
      pending:'بانتظار موافقة الإدارة',previewNote:'هذه معاينة خاصة بحسابك. لن يظهر المتجر للعامة قبل الموافقة.',
      status:'حالة الحساب',sellerPanel:'لوحة البائع',buyerPanel:'خدمات المشتري',
      localCode:'رمز تجريبي محلي',emailOff:'خدمة البريد الإلكتروني غير مفعّلة على الخادم.',
      wait:'انتظر',minutes:'ثانية قبل طلب رمز جديد.',passwordHint:'كلمة المرور 12 حرفاً على الأقل.',
      loginFirst:'سجّل الدخول أولاً.',success:'تم تحديث الحساب.',
      mapsHint:'رابط Google Maps اختياري ويجب أن يبدأ بـ HTTPS.',imageLimit:'سيتم ضغط الصورة تلقائياً إلى أقل من 180 كيلوبايت.',whatsapp:'واتساب',noProducts:'لم يضف المتجر منتجات معتمدة بعد.',verifiedBadge:'موثّق',
      admin:'لوحة الإدارة',openAdmin:'فتح بوابة المشرفين',shareKnowledge:'شارك بمعرفتك',contributionType:'نوع المساهمة',landmark:'إضافة معلم',figure:'إضافة شخصية',initiative:'إضافة مبادرة',familyProducer:'أسرة منتجة',forgotLink:'نسيت كلمة المرور؟',changePassword:'تغيير كلمة المرور',passwordUpdated:'تم تغيير كلمة المرور بنجاح.',passwordOtpIntro:'سنرسل رمز تحقق إلى بريد حسابك المسجل.',
      existingEmailAccount:'يوجد حساب مسجّل بهذا البريد الإلكتروني مسبقاً — انتقل إلى تبويب تسجيل الدخول.',
    },
    EN: {
      otpRequired:'Enter the six-digit verification code.',checkEmail:'If the code does not arrive within a minute, check spam or choose Create account.',nameRequired:'Enter your name.',googleLoading:'Connecting to Google…',googleCanceled:'Google sign-in was canceled.',googleTimeout:'Google account selection timed out. Check the device connection and try again.',
      account:'Account',signIn:'Sign in',register:'Create account',forgot:'Reset password',
      google:'Sign in with Google',googleSetupRequired:'Google sign-in setup is required before you can continue.',googleAuthFailed:'Google account selection could not be opened. Please try again.',googleNoCredential:'No Google account is added to this device. Add a Google account and try again.',
      email:'Email address',name:'Name',role:'Account type',buyer:'Buyer',seller:'Seller',
      sendCode:'Send verification code',verify:'Verify and continue',code:'Six-digit verification code',
      changeEmail:'Change email address',invalidEmail:'Enter a valid email address.',wrongCode:'The verification code is incorrect.',expiredCode:'The code expired. Request a new code.',attemptsExceeded:'Too many attempts. Request a new code.',cooldown:'Wait for the resend timer before requesting another code.',networkError:'Could not connect to the server. Check your internet connection.',emailUnavailable:'Email delivery is not configured on the Worker.',localTestNotice:'Local test mode. The code is shown on this device and is not emailed.',
      password:'New password',passwordLogin:'Sign in with password',reset:'Set password',
      resend:'Resend code',back:'Back',close:'Close',logout:'Sign out',
      guest:'Browsing as a visitor',guestCopy:'The guide is available without an account.',
      accountReady:'Account connected',upgradeSeller:'Upgrade my account to seller',sellerUpgradeDone:'Seller access is active. You can now set up your shop.',publishConsent:'I agree to submit this content for review and public display after approval.',publishConsentRequired:'Confirm permission for review and publication before submitting.',favorites:'Sync favorites',applyJob:'Apply for a job',
      jobId:'Published job ID',message:'Application message',uploadTourism:'Upload a landmark photo',
      choosePhoto:'Choose photo',chooseProduct:'Choose a product',discountUntil:'Offer ends',upload:'Upload for review',shop:'Manage my shop',shopName:'Shop name',
      uzlah:'Sub-district',chooseUzlah:'Choose a sub-district',maps:'Google Maps link',contact:'Phone or WhatsApp',shopCategory:'Shop category',shopDescription:'About this shop',chooseShopCategory:'Choose a shop category',saveShop:'Submit shop for review',
      product:'Add product',productName:'Product name',description:'Description',price:'Price',currency:'Currency',
      productSave:'Submit product for review',discount:'Add discount',discountTitle:'Discount title',percent:'Discount percent',
      discountSave:'Submit discount for review',preview:'Preview my shop as a visitor',returnDashboard:'Return to seller dashboard',
      pending:'Awaiting administrator approval',previewNote:'This is a private preview. The shop remains hidden until approval.',
      status:'Account status',sellerPanel:'Seller dashboard',buyerPanel:'Buyer tools',
      localCode:'Local test code',emailOff:'Email sign-in is not configured on the server.',
      wait:'Wait',minutes:'seconds before requesting another code.',passwordHint:'Use at least 12 characters.',
      loginFirst:'Sign in first.',success:'Account updated.',
      mapsHint:'Google Maps HTTPS link is optional.',imageLimit:'The image will be compressed below 180 KB.',whatsapp:'WhatsApp',noProducts:'No approved products have been added yet.',verifiedBadge:'Verified',
      admin:'Administration',openAdmin:'Open admin gateway',shareKnowledge:'Share your knowledge',contributionType:'Contribution type',landmark:'Add a landmark',figure:'Add a person',initiative:'Add an initiative',familyProducer:'Home producer',forgotLink:'Forgot password?',changePassword:'Change password',passwordUpdated:'Your password has been changed.',passwordOtpIntro:'A verification code will be sent to your registered email.'
    },
    TR: {
      otpRequired:'6 haneli doğrulama kodunu girin.',checkEmail:'Kod bir dakika içinde gelmezse spam klasörünü kontrol edin veya yeni hesap oluşturun.',nameRequired:'Adınızı girin.',googleLoading:'Google hesabına bağlanılıyor…',googleCanceled:'Google ile oturum açma iptal edildi.',googleTimeout:'Google hesap seçiminin süresi doldu. Bağlantıyı kontrol edip tekrar deneyin.',
      account:'Hesap',signIn:'Giriş yap',register:'Hesap oluştur',forgot:'Şifreyi sıfırla',
      google:'Google ile giriş yap',googleSetupRequired:'Devam etmeden önce Google ile giriş kurulumu tamamlanmalıdır.',googleAuthFailed:'Google hesap seçimi açılamadı. Lütfen tekrar deneyin.',googleNoCredential:'Bu cihaza Google hesabı eklenmemiş. Bir hesap ekleyip tekrar deneyin.',
      email:'E-posta',name:'Ad',role:'Hesap türü',buyer:'Alıcı',seller:'Satıcı',
      sendCode:'Doğrulama kodu gönder',verify:'Doğrula ve devam et',code:'6 haneli doğrulama kodu',
      changeEmail:'E-posta adresini değiştir',invalidEmail:'Geçerli bir e-posta adresi girin.',wrongCode:'Doğrulama kodu yanlış.',expiredCode:'Kodun süresi doldu. Yeni kod isteyin.',attemptsExceeded:'Çok fazla deneme. Yeni kod isteyin.',cooldown:'Yeni kod istemeden önce sayaç bitene kadar bekleyin.',networkError:'Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.',emailUnavailable:'Worker üzerinde e-posta gönderimi yapılandırılmamış.',localTestNotice:'Yerel test modu. Kod bu cihazda gösterilir ve e-posta gönderilmez.',
      password:'Yeni parola',passwordLogin:'Parola ile giriş',reset:'Parolayı ayarla',
      resend:'Kodu yeniden gönder',back:'Geri',close:'Kapat',logout:'Çıkış yap',
      guest:'Ziyaretçi olarak kullanıyorsunuz',guestCopy:'Rehberi hesap açmadan kullanabilirsiniz.',
      accountReady:'Hesap bağlı',favorites:'Favorileri eşitle',applyJob:'İşe başvur',
      jobId:'Yayınlanmış iş kimliği',message:'Başvuru mesajı',uploadTourism:'Tarihi yer fotoğrafı yükle',
      choosePhoto:'Fotoğraf seç',chooseProduct:'Ürün seçin',discountUntil:'İndirim bitişi',upload:'İncelemeye gönder',shop:'Mağazamı yönet',shopName:'Mağaza adı',
      uzlah:'Alt bölge',chooseUzlah:'Alt bölge seçin',maps:'Google Haritalar bağlantısı',contact:'Telefon veya WhatsApp',shopCategory:'Mağaza kategorisi',shopDescription:'Mağaza hakkında',chooseShopCategory:'Mağaza kategorisi seçin',saveShop:'Mağazayı incelemeye gönder',
      product:'Ürün ekle',productName:'Ürün adı',description:'Açıklama',price:'Fiyat',currency:'Para birimi',
      productSave:'Ürünü incelemeye gönder',discount:'İndirim ekle',discountTitle:'İndirim başlığı',percent:'İndirim yüzdesi',
      discountSave:'İndirimi incelemeye gönder',preview:'Mağazamı ziyaretçi olarak önizle',returnDashboard:'Satıcı paneline dön',
      pending:'Yönetici onayı bekleniyor',previewNote:'Bu özel bir önizlemedir. Onaylanana kadar mağaza herkese kapalıdır.',
      status:'Hesap durumu',sellerPanel:'Satıcı paneli',buyerPanel:'Alıcı araçları',
      localCode:'Yerel test kodu',emailOff:'E-posta ile giriş sunucuda yapılandırılmamış.',
      wait:'Bekleyin',minutes:'saniye sonra tekrar kod isteyin.',passwordHint:'En az 12 karakter kullanın.',
      loginFirst:'Önce giriş yapın.',success:'Hesap güncellendi.',
      mapsHint:'Google Maps bağlantısı HTTPS olmalıdır.',imageLimit:'Fotoğraf 180 KB altına sıkıştırılır.',whatsapp:'WhatsApp',noProducts:'Henüz onaylanmış ürün eklenmedi.',verifiedBadge:'Doğrulandı',
      admin:'Yönetim',openAdmin:'Yönetim panelini aç',shareKnowledge:'Bilginizi paylaşın',contributionType:'Katkı türü',landmark:'Yer ekle',figure:'Kişi ekle',initiative:'Girişim ekle',familyProducer:'Ev üreticisi',forgotLink:'Şifrenizi mi unuttunuz?',changePassword:'Şifreyi değiştir',passwordUpdated:'Şifreniz değiştirildi.',passwordOtpIntro:'Kayıtlı e-postanıza doğrulama kodu gönderilecek.'
    },
    FR: {
      otpRequired:'Saisissez le code de vérification à six chiffres.',checkEmail:'Si le code n’arrive pas en une minute, vérifiez les courriers indésirables ou créez un compte.',nameRequired:'Saisissez votre nom.',googleLoading:'Connexion à Google…',googleCanceled:'La connexion Google a été annulée.',googleTimeout:'La sélection du compte Google a expiré. Vérifiez la connexion puis réessayez.',
      account:'Compte',signIn:'Connexion',register:'Créer un compte',forgot:'Réinitialiser le mot de passe',
      google:'Se connecter avec Google',googleSetupRequired:'La configuration de la connexion Google doit être terminée.',googleAuthFailed:'La sélection du compte Google n’a pas pu être ouverte. Réessayez.',googleNoCredential:'Aucun compte Google n’est ajouté à cet appareil. Ajoutez un compte puis réessayez.',
      email:'Adresse e-mail',name:'Nom',role:'Type de compte',buyer:'Acheteur',seller:'Vendeur',
      sendCode:'Envoyer le code',verify:'Vérifier et continuer',code:'Code de vérification à 6 chiffres',
      changeEmail:'Changer l’adresse e-mail',invalidEmail:'Saisissez une adresse e-mail valide.',wrongCode:'Le code de vérification est incorrect.',expiredCode:'Le code a expiré. Demandez-en un nouveau.',attemptsExceeded:'Trop de tentatives. Demandez un nouveau code.',cooldown:'Attendez la fin du compteur avant de demander un autre code.',networkError:'Connexion au serveur impossible. Vérifiez Internet.',emailUnavailable:'L’envoi des e-mails n’est pas configuré sur le Worker.',localTestNotice:'Mode de test local. Le code apparaît sur cet appareil et aucun e-mail n’est envoyé.',
      password:'Nouveau mot de passe',passwordLogin:'Connexion avec mot de passe',reset:'Définir le mot de passe',
      resend:'Renvoyer le code',back:'Retour',close:'Fermer',logout:'Déconnexion',
      guest:'Navigation en visiteur',guestCopy:'Le guide est disponible sans compte.',
      accountReady:'Compte connecté',favorites:'Synchroniser les favoris',applyJob:'Postuler à un emploi',
      jobId:'Identifiant de l’offre publiée',message:'Message de candidature',uploadTourism:'Ajouter une photo touristique',
      choosePhoto:'Choisir une photo',chooseProduct:'Choisir un produit',discountUntil:'Fin de l’offre',upload:'Envoyer pour examen',shop:'Gérer ma boutique',shopName:'Nom de la boutique',
      uzlah:'Sous-district',chooseUzlah:'Choisir un sous-district',maps:'Lien Google Maps',contact:'Téléphone ou WhatsApp',shopCategory:'Catégorie de boutique',shopDescription:'À propos de la boutique',chooseShopCategory:'Choisir une catégorie',saveShop:'Envoyer la boutique pour examen',
      product:'Ajouter un produit',productName:'Nom du produit',description:'Description',price:'Prix',currency:'Devise',
      productSave:'Envoyer le produit pour examen',discount:'Ajouter une remise',discountTitle:'Titre de la remise',percent:'Pourcentage de remise',
      discountSave:'Envoyer la remise pour examen',preview:'Prévisualiser ma boutique comme visiteur',returnDashboard:'Retour au tableau vendeur',
      pending:'En attente de validation administrative',previewNote:'Aperçu privé. La boutique reste masquée avant validation.',
      status:'État du compte',sellerPanel:'Espace vendeur',buyerPanel:'Outils acheteur',
      localCode:'Code de test local',emailOff:'La connexion par e-mail n’est pas configurée sur le serveur.',
      wait:'Patientez',minutes:'secondes avant de demander un autre code.',passwordHint:'12 caractères minimum.',
      loginFirst:'Connectez-vous d’abord.',success:'Compte mis à jour.',
      mapsHint:'Le lien Google Maps doit utiliser HTTPS.',imageLimit:'La photo sera compressée sous 180 Ko.',whatsapp:'WhatsApp',noProducts:'Aucun produit approuvé pour le moment.',verifiedBadge:'Vérifié',
      admin:'Administration',openAdmin:'Ouvrir le portail administrateur',shareKnowledge:'Partager vos connaissances',contributionType:'Type de contribution',landmark:'Ajouter un lieu',figure:'Ajouter une personne',initiative:'Ajouter une initiative',familyProducer:'Producteur familial',forgotLink:'Mot de passe oublié ?',changePassword:'Changer le mot de passe',passwordUpdated:'Votre mot de passe a été modifié.',passwordOtpIntro:'Un code de vérification sera envoyé à votre adresse enregistrée.'
    }
  };
  let config={emailEnabled:false,googleEnabled:false,googleClientId:'',localTestModeAvailable:false};
  let configLoaded=false,configLoadPromise=null;
  const secureSlot=slot=>slot==='session'?'session':slot==='user'?'user':'';
  const androidNative=()=>window.Capacitor?.getPlatform?.()==='android';
  function readAccountStorage(slot){
    const safeSlot=secureSlot(slot);if(!safeSlot)return '';
    try{
      const native=window.HubaishSecureStorage;
      const value=native?.get?.(safeSlot);
      if(typeof value==='string'&&value)return value;
      if(androidNative())return '';
    }catch{if(androidNative())return '';}
    try{return localStorage.getItem(slot==='session'?SESSION_KEY:USER_KEY)||'';}catch{return '';}
  }
  function writeAccountStorage(slot,value){
    const safeSlot=secureSlot(slot);if(!safeSlot)return false;
    try{
      const native=window.HubaishSecureStorage;
      if(native?.put?.(safeSlot,String(value??''))===true){
        try{localStorage.removeItem(slot==='session'?SESSION_KEY:USER_KEY);}catch{}
        return true;
      }
      if(androidNative())return false;
    }catch{if(androidNative())return false;}
    try{localStorage.setItem(slot==='session'?SESSION_KEY:USER_KEY,String(value??''));return true;}catch{return false;}
  }
  function removeAccountStorage(slot){
    const safeSlot=secureSlot(slot);if(!safeSlot)return;
    try{window.HubaishSecureStorage?.remove?.(safeSlot);}catch{}
    try{localStorage.removeItem(slot==='session'?SESSION_KEY:USER_KEY);}catch{}
  }
  let session=readAccountStorage('session');
  const googleNativePending=new Map();
  window.HubaishGoogleSignInResult=result=>{
    const pending=googleNativePending.get(result?.requestId);
    if(!pending)return;
    googleNativePending.delete(result.requestId);
    window.clearTimeout(pending.timer);
    if(googleSignInRequestId===result.requestId)googleSignInRequestId='';
    pending.resolve(result);
  };
  function cancelGoogleSignInPending(errorCode='USER_CANCELED'){
    const requestId=googleSignInRequestId;
    if(!requestId){googleSignInInFlight=false;return;}
    googleSignInRequestId='';
    const pending=googleNativePending.get(requestId);
    if(pending){googleNativePending.delete(requestId);window.clearTimeout(pending.timer);pending.resolve({errorCode});}
    try{window.HubaishGoogleSignIn?.cancel?.(requestId);}catch{}
    googleSignInInFlight=false;
  }
  let otpContext={email:'',purpose:'login',role:'buyer',displayName:''};
  let currentUser=null, adminUser=null, mode='login', resetToken='', resendAt=0, resendTimer=0, googleReady=false;
  let googleSignInInFlight=false, googleSignInRequestId='';
  let dialog=null, panel=null, statusNode=null, otpInputs=[], otpStage=false, passwordMode=false, sellerPreview=false;
  let passwordChangeFlow=false, accountKind='buyer';
  const lang=()=>String(document.documentElement.lang||'ar').toLowerCase().startsWith('en')?'EN':String(document.documentElement.lang||'ar').toLowerCase().startsWith('tr')?'TR':String(document.documentElement.lang||'ar').toLowerCase().startsWith('fr')?'FR':'AR';
  const t=key=>(COPY[lang()]||COPY.AR)[key]||COPY.AR[key]||key;
  function friendlyAuthError(message,httpStatus){
    const raw=String(message||'');
    if(/An account already exists for this email/i.test(raw))return t('existingEmailAccount');
    if(/Name is required|display name is required/i.test(raw))return t('nameRequired');
    if(/role.*invalid|invalid account role/i.test(raw))return t('role')+' غير صالح.';
    if(/failed to fetch|network|offline|load failed|connection/i.test(raw))return t('networkError');
    if(/incorrect|invalid.*code|six-digit code/i.test(raw))return t('wrongCode');
    if(/expired|request a new code/i.test(raw))return t('expiredCode');
    if(/too many.*attempt|attempts|attempt limit/i.test(raw))return t('attemptsExceeded');
    if(/wait one minute|wait before|cooldown|daily email-code limit/i.test(raw))return t('cooldown');
    if(/not configured|email verification is not configured/i.test(raw))return t('emailUnavailable');
    if(/valid email|email address/i.test(raw))return t('invalidEmail');
    if(httpStatus===429)return t('cooldown');
    return raw||t('networkError');
  }
  async function api(path,method='GET',body){
    const request={method,cache:'no-store',headers:{Accept:'application/json',...(body?{'Content-Type':'application/json'}:{}),...(session?{Authorization:'Bearer '+session}:{})},...(body?{body:JSON.stringify(body)}:{})};
    const {response,data}=await fetchJSONWithTimeout(WORKER+path,request,ACCOUNT_REQUEST_TIMEOUT_MS);
    if(!response.ok){
      const failure=new Error(friendlyAuthError(data.error,response.status));
      failure.status=response.status;
      throw failure;
    }
    return data;
  }
  async function refreshIdentityConfig(){
    if(configLoaded)return config;
    if(configLoadPromise)return configLoadPromise;
    configLoadPromise=(async()=>{
      const next=await api('/identity/config');
      config={
        emailEnabled:next.emailEnabled===true,
        googleEnabled:next.googleEnabled===true,
        googleClientId:String(next.googleClientId||''),
        localTestModeAvailable:next.localTestModeAvailable===true
      };
      configLoaded=true;
      return config;
    })();
    try{return await configLoadPromise;}
    catch(error){return config;}
    finally{configLoadPromise=null;}
  }
  function status(message,error=false){
    if(!statusNode)return;
    statusNode.dir=lang()==='AR'?'rtl':'auto';
    statusNode.textContent=message||'';
    statusNode.classList.toggle('is-error',!!error);
    statusNode.classList.toggle('is-success',!error&&!!message);
  }
  function field(label,type='text',name='field',value=''){
    const wrap=make('label','account-field');
    wrap.append(make('span','',label));
    const input=make('input','account-input');
    input.type=type;input.name=name;input.value=value;
    input.autocomplete=type==='email'?'email':type==='password'?'new-password':'off';
    wrap.append(input);
    return {wrap,input};
  }
  function button(label,className='account-action',onClick){
    const b=make('button',className,label);b.type='button';if(onClick)b.addEventListener('click',onClick);return b;
  }
  function setMode(next){
    cancelGoogleSignInPending('MODE_CHANGED');
    mode=next;otpStage=false;resetToken='';passwordMode=false;passwordChangeFlow=false;accountKind='buyer';clearInterval(resendTimer);
    render();
  }
  const accountKindStorageKey=email=>'hubaish.account-kind.v1:'+String(email||'').trim().toLowerCase();
  function rememberedAccountKind(email){
    try{return localStorage.getItem(accountKindStorageKey(email))||'buyer';}catch{return 'buyer';}
  }
  function rememberAccountKind(email,kind){
    try{localStorage.setItem(accountKindStorageKey(email),kind);}catch{}
  }
  function sixDigitControl(){
    const row=make('div','account-otp-grid');row.dir='ltr';row.setAttribute('dir','ltr');
    otpInputs=[];
    for(let i=0;i<6;i++){
      const input=make('input','account-otp-cell');input.type='text';input.inputMode='numeric';input.autocomplete=i===0?'one-time-code':'off';input.maxLength=1;input.setAttribute('aria-label',t('code')+' '+(i+1));
      input.addEventListener('input',()=>{input.value=input.value.replace(/\D/g,'').slice(-1);if(input.value&&otpInputs[i+1])otpInputs[i+1].focus();});
      input.addEventListener('keydown',event=>{if(event.key==='Backspace'&&!input.value&&otpInputs[i-1])otpInputs[i-1].focus();if(event.key==='ArrowLeft'&&otpInputs[i-1])otpInputs[i-1].focus();if(event.key==='ArrowRight'&&otpInputs[i+1])otpInputs[i+1].focus();});
      input.addEventListener('paste',event=>{event.preventDefault();const digits=(event.clipboardData?.getData('text')||'').replace(/\D/g,'').slice(0,6);digits.split('').forEach((digit,index)=>{if(otpInputs[index])otpInputs[index].value=digit;});otpInputs[Math.min(digits.length,5)]?.focus();});
      otpInputs.push(input);row.append(input);
    }
    return row;
  }
  function getCode(){return otpInputs.map(input=>input.value).join('');}
  function startResendTimer(seconds=60){
    resendAt=Date.now()+seconds*1000;
    clearInterval(resendTimer);
    const update=()=>{
      const left=Math.max(0,Math.ceil((resendAt-Date.now())/1000));
      const label=$('#accountResendLabel',dialog);
      if(label)label.textContent=left? t('wait')+' '+left+' '+t('minutes'):t('resend');
      const resend=$('#accountResend',dialog);
      if(resend)resend.disabled=left>0;
      if(!left)clearInterval(resendTimer);
    };
    update();resendTimer=setInterval(update,1000);
  }
  function addHeaderControls(){
    const actions=$('#appHeader .app-header-actions');
    if(!actions||$('#accountHeaderButton'))return;
    const account=button(t('account'),'icon-pill app-header-control account-header-button',openDialog);
    account.id='accountHeaderButton';account.setAttribute('aria-label',t('account')+' / '+t('signIn'));
    account.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.3"></circle><path d="M4.5 20c.6-4 3.1-6 7.5-6s6.9 2 7.5 6"></path></svg><span class="account-header-dot" hidden></span>';
    const updates=$('#updatesCenter',actions);
    const facebook=make('a','icon-pill app-header-control app-header-social');
    facebook.id='hubaishFacebookHeader';facebook.href='https://www.facebook.com/share/g/1JMCzDUsdZ/';facebook.target='_blank';facebook.rel='noopener noreferrer';facebook.setAttribute('aria-label','Facebook Hubaish community');facebook.title='Facebook Hubaish community';
    const oldIcon=$('.hub-community .community-icon svg');
    if(oldIcon)facebook.append(oldIcon);
    else facebook.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-8h2.8l.4-3.1h-3.2V7.8c0-.9.3-1.5 1.6-1.5h1.7V3.5c-.3 0-1.3-.1-2.5-.1-2.6 0-4.3 1.5-4.3 4.4v2.1H7.2V13h2.8v8z"></path></svg>';
    if(oldIcon?.parentElement)oldIcon.parentElement.remove();
    const favorites=$('#favOpenBtn',actions);
    if(favorites)favorites.insertAdjacentElement('afterend',facebook);
    else if(updates)actions.insertBefore(facebook,updates);
    else actions.prepend(facebook);
    facebook.insertAdjacentElement('afterend',account);
  }
  function createDialog(){
    if(dialog)return dialog;
    dialog=make('dialog','account-dialog');dialog.id='hubaishAccountDialog';
    panel=make('section','account-dialog-panel');
    const head=make('header','account-dialog-head');
    const brand=make('div','account-dialog-brand');
    const emblem=make('span','account-emblem');
    emblem.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3"></circle><path d="M4 20c1-4 3.6-6 8-6s7 2 8 6"></path></svg>';
    brand.append(emblem,make('div','',t('account')));
    const close=button('×','account-close',()=>dialog.close());close.setAttribute('aria-label',t('close'));
    head.append(brand,close);
    statusNode=make('p','account-status');statusNode.setAttribute('role','status');statusNode.setAttribute('aria-live','polite');
    panel.append(head,statusNode);
    dialog.append(panel);
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
    dialog.addEventListener('close',()=>{clearInterval(resendTimer);});
    document.body.append(dialog);
    return dialog;
  }
  function render(){
    createDialog();
    panel.querySelectorAll('.account-content').forEach(node=>node.remove());
    status('');
    const content=make('div','account-content');
    panel.append(content);
    if(currentUser&&passwordChangeFlow){renderPasswordChange(content);return;}
    if(currentUser){renderDashboard(content);return;}
    if(adminUser){renderAdminDashboard(content);return;}
    const tabs=make('div','account-tabs');
    [['login','signIn'],['register','register']].forEach(([value,key])=>{
      const active=mode===value||(mode==='reset'&&value==='login');
      const b=button(t(key),'account-tab'+(active?' is-active':''),()=>setMode(value));b.setAttribute('aria-pressed',String(active));tabs.append(b);
    });
    content.append(tabs);
    if(!config.emailEnabled&&!config.localTestModeAvailable){
      content.append(make('p','account-provider-note',t('emailOff')));
    }else if(!config.emailEnabled&&config.localTestModeAvailable){
      content.append(make('p','account-provider-note account-local-test-notice',t('localTestNotice')));
    }
    const googleRow=make('div','account-google-slot');googleRow.id='accountGoogleSlot';
    const google=button(t('google'),'account-google',async()=>{
      if(google.disabled||googleSignInInFlight)return;
      googleSignInInFlight=true;
      google.disabled=true;google.classList.add('is-loading');google.setAttribute('aria-busy','true');google.textContent=t('googleLoading');
      try{await loadGoogle();}
      finally{googleSignInInFlight=false;google.disabled=false;google.classList.remove('is-loading');google.removeAttribute('aria-busy');google.textContent=t('google');}
    });
    google.disabled=false;
    google.setAttribute('aria-label',t('google'));
    googleRow.append(google);content.append(googleRow);
    if(!config.googleEnabled)content.append(make('p','account-provider-small account-google-note',t('googleSetupRequired')));
    content.append(button(t('openAdmin'),'account-admin-access',openAdminPortal));
    if(mode==='register'){
      const name=field(t('name'),'text','displayName');name.input.required=true;name.input.autocomplete='name';
      content.append(name.wrap);
      const roleWrap=make('section','account-field account-kind-group');
      roleWrap.append(make('span','',t('role')));
      const choices=make('div','account-kind-choices');
      [['buyer','buyer'],['seller','seller'],['family','familyProducer']].forEach(([value,key])=>{
        const choice=button(t(key),'account-kind-choice'+(accountKind===value?' is-active':''),()=>{
          accountKind=value;
          choices.querySelectorAll('[data-account-kind]').forEach(node=>{
            const selected=node.dataset.accountKind===accountKind;
            node.classList.toggle('is-active',selected);
            node.setAttribute('aria-pressed',String(selected));
          });
        });
        choice.dataset.accountKind=value;
        choice.setAttribute('aria-pressed',String(accountKind===value));
        choices.append(choice);
      });
      roleWrap.append(choices);
      content.append(roleWrap);
    }
    const email=field(t('email'),'email','email');email.input.required=true;email.input.autocomplete='email';email.input.inputMode='email';email.input.autocapitalize='none';email.input.spellcheck=false;if(mode==='register'&&otpContext?.email)email.input.value=otpContext.email;email.input.addEventListener('input',()=>email.input.setCustomValidity(email.input.value&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.input.value.trim())?t('invalidEmail'):''));content.append(email.wrap);
    if(mode==='login'&&passwordMode){
      const pass=field(t('password'),'password','password');pass.input.autocomplete='current-password';content.append(pass.wrap);
      const forgot=button(t('forgotLink'),'account-link',()=>{mode='reset';otpStage=false;resetToken='';render();});
      forgot.setAttribute('data-account-forgot','true');
      content.append(forgot);
      content.append(button(t('passwordLogin'),'account-action account-action-primary',async()=>{
        try{const result=await api('/identity/auth/password/login','POST',{email:email.input.value,password:pass.input.value});await acceptSession(result);}
        catch(error){status(error.message,true);}
      }));
      content.append(button(t('back'),'account-link',()=>{passwordMode=false;render();}));
      return;
    }
    if(!otpStage){
      const send=button(t('sendCode'),'account-action account-action-primary',async()=>{
        const value=email.input.value.trim().toLowerCase();
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)){status(t('invalidEmail'),true);email.input.focus();return;}
        const payload={email:value,purpose:mode==='reset'?'reset':mode,role:mode==='register'?(accountKind==='buyer'?'buyer':'seller'):'buyer',displayName:content.querySelector('input[name=displayName]')?.value||''};
        try{
          send.disabled=true;const result=await api('/identity/auth/otp/start','POST',payload);
          otpContext=payload;otpStage=true;renderOtpStep(content,value,payload,result);
        }catch(error){send.disabled=!(config.emailEnabled||config.localTestModeAvailable);status(error.message,true);}
      });
      send.disabled=!(config.emailEnabled||config.localTestModeAvailable);
      content.append(send);
      if(mode==='login')content.append(button(t('passwordLogin'),'account-link',()=>{passwordMode=true;render();}));
    }else{
      renderOtpStep(content,otpContext.email||email.input.value,otpContext,null);
    }
  }
  function renderOtpStep(content,email,payload,result){
    otpContext={...otpContext,...payload,email};
    content.replaceChildren();
    if(mode==='reset'&&resetToken){
      content.append(make('p','account-otp-email',email),make('p','account-otp-title',t('passwordHint')));
      const password=field(t('password'),'password','newPassword');password.input.minLength=12;content.append(password.wrap);
      content.append(button(t('reset'),'account-action account-action-primary',async()=>{
        try{if(password.input.value.length<12)throw new Error(t('passwordHint'));await api('/identity/auth/password/reset','POST',{resetToken,password:password.input.value});resetToken='';otpStage=false;otpContext={email:'',purpose:'login',role:'buyer',displayName:''};setMode('login');status(t('success'));}
        catch(error){status(error.message,true);}
      }));
      return;
    }
    content.append(make('p','account-otp-email',email));
    content.append(make('p','account-otp-title',t('code')));
    if(mode==='login'){
      content.append(make('p','account-provider-note account-otp-guidance',t('checkEmail')));
      content.append(button(t('register'),'account-action account-create-new-cta',()=>{
        const rememberedEmail=String(otpContext.email||email||'').trim();
        clearInterval(resendTimer);
        mode='register';otpStage=false;otpInputs=[];passwordMode=false;accountKind='buyer';
        otpContext={email:rememberedEmail,purpose:'register',role:'buyer',displayName:''};
        render();
      }));
    }
    content.append(sixDigitControl());
    if(result?.debugCode){
      const debug=make('div','account-local-code');
      debug.append(make('strong','',t('localCode')),make('code','',result.debugCode));
      content.append(debug);
    }
    content.append(button(t('verify'),'account-action account-action-primary',async()=>{
      try{
        const code=getCode();if(code.length!==6)throw new Error(t('otpRequired'));
        const purpose=mode==='reset'?'reset':mode;
        const result=await api('/identity/auth/otp/verify','POST',{email,purpose,code});
        if(purpose==='reset'){resetToken=result.resetToken;render();status(t('success'));}
        else await acceptSession(result);
      }catch(error){status(error.message,true);}
    }));
    const footer=make('div','account-resend-row');
    const resend=button(t('resend'),'account-link',async()=>{
      try{
        const purpose=mode==='reset'?'reset':mode;
        const result=await api('/identity/auth/otp/start','POST',{...otpContext,email,purpose});
        content.querySelector('.account-local-code')?.remove();
        if(result.debugCode){const debug=make('div','account-local-code');debug.append(make('strong','',t('localCode')),make('code','',result.debugCode));content.insertBefore(debug,footer);}
        startResendTimer(result.resendAfter||60);
      }catch(error){status(error.message,true);}
    });
    resend.id='accountResend';
    const label=make('span','account-resend-label',t('resend'));label.id='accountResendLabel';
    footer.append(resend,label);content.append(footer);
    content.append(button(t('changeEmail'),'account-link',()=>{otpStage=false;otpInputs=[];clearInterval(resendTimer);render();}));
    startResendTimer(result?.resendAfter||60);
  }
  async function acceptSession(result){
    if(!result?.token||!result?.user)throw new Error('Account session could not be verified.');
    session=result.token;currentUser=result.user;
    if(mode==='register')rememberAccountKind(currentUser.email,accountKind);
    else accountKind=rememberedAccountKind(currentUser.email);
    const savedSession=writeAccountStorage('session',session);
    const savedUser=writeAccountStorage('user',JSON.stringify(currentUser));
    if(!savedSession||!savedUser){
      session='';currentUser=null;removeAccountStorage('session');removeAccountStorage('user');
      throw new Error('تعذر حفظ جلسة الحساب بأمان على هذا الجهاز.');
    }
    updateHeader();render();status(t('accountReady'));
  }
  function updateHeader(){
    const account=$('#accountHeaderButton');
    const active=currentUser||adminUser;
    document.dispatchEvent(new CustomEvent('hubaish:account-change',{detail:{
      authenticated:!!active,displayName:String(active?.displayName||active?.username||'').slice(0,120),
      email:String(active?.email||'').slice(0,180),emailVerified:active?.emailVerified===true,role:String(active?.role||''),username:String(active?.username||'').slice(0,80)
    }}));
    if(!account)return;
    const dot=$('.account-header-dot',account);
    if(active){account.setAttribute('aria-label',active.displayName||active.email||active.username);account.title=[active.email,active.displayName||active.username,active.role,active.emailVerified?'بريد موثّق':''].filter(Boolean).join(' · ');if(dot)dot.hidden=false;}
    else{account.setAttribute('aria-label',t('account')+' / '+t('signIn'));account.title=t('account');if(dot)dot.hidden=true;}
    account.classList.toggle('is-authenticated',!!(currentUser||adminUser));
  }
  async function adminApi(path,method='GET',body){
    const token=localStorage.getItem('hubaish_worker_session')||sessionStorage.getItem('hubaish_worker_session')||'';
    const request={method,cache:'no-store',headers:{Accept:'application/json',...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})};
    const {response,data}=await fetchJSONWithTimeout(WORKER+path,request);
    if(!response.ok){
      const failure=new Error(data.error||('HTTP '+response.status));
      failure.status=response.status;
      throw failure;
    }
    return data;
  }
  function renderAdminDashboard(content){
    const userCard=make('div','account-user-card');
    const initial=make('span','account-user-initial',(adminUser.displayName||adminUser.username||'A').slice(0,1).toUpperCase());
    const info=make('div','account-user-copy');info.append(make('strong','',adminUser.displayName||adminUser.username),make('small','',adminUser.username||''));
    const role=make('span','account-role-chip',adminUser.role);
    userCard.append(initial,info,role);content.append(userCard);
    const heading=make('p','account-dashboard-heading','مراجعة طلبات المتاجر والمنتجات والصور');
    content.append(heading);
    const reviewRoot=make('section','account-tools-section');
    const refresh=button('تحديث قوائم المراجعة','account-action',()=>loadAdminReview(reviewRoot));
    reviewRoot.append(refresh);
    const queue=make('div','account-admin-queue');reviewRoot.append(queue);
    content.append(reviewRoot);
    const accountsRoot=make('section','account-tools-section');
    accountsRoot.append(make('h3','account-dashboard-heading','حسابات المشترين والبائعين'));
    const accountList=make('div','account-admin-queue');accountsRoot.append(accountList);
    content.append(accountsRoot);
    loadAdminReview(reviewRoot);
    loadAdminAccounts(accountList);
    content.append(button(t('logout'),'account-action account-action-danger',logout));
  }
  async function loadAdminReview(root){
    const queue=$('.account-admin-queue',root);if(!queue)return;
    queue.replaceChildren(make('p','account-provider-small','جارٍ تحميل الطلبات المعلقة...'));
    try{
      const result=await adminApi('/identity/admin/review');
      queue.replaceChildren();
      if(!result.items?.length){queue.append(make('p','account-provider-note','لا توجد طلبات معلقة حالياً.'));return;}
      result.items.forEach(item=>{
        const card=make('article','account-admin-item');
        const title=item.title||item.name||item.metadata?.title||item.type;
        card.append(make('strong','',title),make('small','account-provider-small',String(item.type)+' · '+(item.location||item.uzlah_name||'')+' · '+item.id));
        if(item.type==='media'){
          const preview=make('img','account-admin-image');preview.alt=title;preview.loading='lazy';card.append(preview);
          adminApi('/identity/media?id='+encodeURIComponent(item.id)).then(image=>{preview.src=image.dataUrl;}).catch(()=>{preview.remove();});
        }
        const actions=make('div','account-admin-actions');
        const approve=button('اعتماد ونشر','account-action account-action-primary',async()=>{
          try{await adminApi('/identity/admin/review','PATCH',{id:item.id,type:item.type,action:'approve',verified:true});await loadAdminReview(root);status('تم الاعتماد.');}
          catch(error){status(error.message,true);}
        });
        const reject=button('رفض','account-action account-action-danger',async()=>{
          try{await adminApi('/identity/admin/review','PATCH',{id:item.id,type:item.type,action:'reject'});await loadAdminReview(root);status('تم الرفض.');}
          catch(error){status(error.message,true);}
        });
        actions.append(approve,reject);card.append(actions);queue.append(card);
      });
    }catch(error){queue.replaceChildren(make('p','account-provider-note',error.message));}
  }
  async function loadAdminAccounts(root){
    try{
      const result=await adminApi('/identity/admin/accounts');
      root.replaceChildren();
      if(!result.users?.length){root.append(make('p','account-provider-note','لا توجد حسابات مسجلة بعد.'));return;}
      result.users.forEach(user=>{
        const row=make('article','account-admin-item');
        row.append(make('strong','',user.display_name||user.email),make('small','account-provider-small',user.email+' · '+user.role+' · '+user.status));
        if(adminUser.role==='super_admin'){
          row.append(button(user.status==='active'?'حظر الحساب':'إعادة تفعيل الحساب','account-action',async()=>{
            try{const status=user.status==='active'?'suspended':'active';await adminApi('/identity/admin/accounts','PATCH',{id:user.id,status});await loadAdminAccounts(root);}
            catch(error){statusNode.textContent=error.message;statusNode.classList.add('is-error');}
          }));
        }
        root.append(row);
      });
    }catch(error){root.replaceChildren(make('p','account-provider-note',error.message));}
  }
  function renderDashboard(content){
    const userCard=make('div','account-user-card');
    const initial=make('span','account-user-initial',(currentUser.displayName||currentUser.email||'U').slice(0,1).toUpperCase());
    const info=make('div','account-user-copy');info.append(make('strong','',currentUser.displayName||currentUser.email),make('small','',currentUser.email));
    accountKind=rememberedAccountKind(currentUser.email);
    const role=make('span','account-role-chip',accountKind==='family'?t('familyProducer'):currentUser.role==='seller'?t('seller'):t('buyer'));
    userCard.append(initial,info,role);content.append(userCard);
    content.append(make('p','account-dashboard-heading',currentUser.role==='seller'?t('sellerPanel'):t('buyerPanel')));
    if(currentUser.role==='seller')renderSellerTools(content);else renderBuyerTools(content);
    content.append(button(t('changePassword'),'account-action',startPasswordChange));
    content.append(button(t('deleteAccount'),'account-action account-action-danger',()=>renderAccountDeleteConfirmation(content)));
    content.append(button(t('logout'),'account-action account-action-danger',logout));
  }
  function renderAccountDeleteConfirmation(content){
    const existing=content.querySelector('.account-delete-confirm');
    if(existing){existing.scrollIntoView({block:'nearest',behavior:'smooth'});return;}
    const panel=make('section','account-delete-confirm');
    const heading=make('h3','',t('deleteAccount'));
    const warning=make('p','account-delete-warning',t('deleteAccountWarning'));
    const label=make('label','account-field');
    label.append(make('span','',t('deleteAccountEmail')));
    const email=make('input','account-input');email.type='email';email.name='confirmDeleteEmail';email.required=true;
    email.autocomplete='email';email.dir='ltr';email.maxLength=254;email.placeholder=currentUser?.email||'';
    label.append(email);
    const message=make('p','account-delete-status');message.setAttribute('role','status');message.setAttribute('aria-live','polite');
    const actions=make('div','account-delete-actions');
    const cancel=button(t('deleteAccountCancel'),'account-action',()=>panel.remove());
    const remove=button(t('deleteAccountProceed'),'account-action account-action-danger',async()=>{
      if(!currentUser?.email||email.value.trim().toLowerCase()!==currentUser.email.toLowerCase()){
        message.textContent='يجب كتابة البريد الإلكتروني المرتبط بالحساب نفسه.';
        email.focus();return;
      }
      remove.disabled=true;remove.textContent='يجري حذف الحساب والبيانات…';message.textContent='يتم حذف الحساب وسجلاته المرتبطة من الخادم.';
      try{
        const result=await api('/identity/account/delete','POST',{confirmEmail:email.value.trim()});
        if(result.deleted!==true)throw new Error('لم يؤكد الخادم اكتمال حذف الحساب.');
        const oldEmail=currentUser.email;
        session='';currentUser=null;otpStage=false;passwordChangeFlow=false;resetToken='';
        removeAccountStorage('session');removeAccountStorage('user');
        try{localStorage.removeItem(accountKindStorageKey(oldEmail));localStorage.removeItem('hubaish.smart-favorites.v1');}catch{}
        updateHeader();mode='login';render();status(t('accountDeleted'));
      }catch(error){
        message.textContent=error.message||'تعذر حذف الحساب الآن.';
        remove.disabled=false;remove.textContent=t('deleteAccountProceed');
      }
    });
    actions.append(cancel,remove);panel.append(heading,warning,label,message,actions);content.append(panel);
    email.focus();panel.scrollIntoView({block:'nearest',behavior:'smooth'});
  }
  function startPasswordChange(){
    passwordChangeFlow=true;mode='reset';otpStage=false;resetToken='';render();
  }
  function renderPasswordChange(content){
    const panel=make('section','account-tools-section');
    panel.append(make('h3','',t('changePassword')));
    panel.append(make('p','account-provider-note',t('passwordOtpIntro')));
    if(resetToken){
      const password=field(t('password'),'password','newPassword');
      password.input.autocomplete='new-password';password.input.minLength=12;
      panel.append(password.wrap);
      panel.append(button(t('reset'),'account-action account-action-primary',async()=>{
        try{
          if(password.input.value.length<12)throw new Error(t('passwordHint'));
          await api('/identity/auth/password/reset','POST',{resetToken,password:password.input.value});
          resetToken='';otpStage=false;passwordChangeFlow=false;
          setMode('login');status(t('passwordUpdated'));
        }catch(error){status(error.message,true);}
      }));
    }else if(otpStage){
      renderOtpStep(panel,currentUser.email,{email:currentUser.email,purpose:'reset',role:currentUser.role==='seller'?'seller':'buyer'},null);
    }else{
      panel.append(make('p','account-otp-email',currentUser.email));
      panel.append(button(t('sendCode'),'account-action account-action-primary',async()=>{
        const payload={email:currentUser.email,purpose:'reset',role:currentUser.role==='seller'?'seller':'buyer'};
        try{
          const result=await api('/identity/auth/otp/start','POST',payload);
          otpContext=payload;otpStage=true;renderOtpStep(panel,currentUser.email,payload,result);
        }catch(error){status(error.message,true);}
      }));
    }
    if(!otpStage&&!resetToken)panel.append(button(t('back'),'account-link',()=>{
      passwordChangeFlow=false;mode='login';render();
    }));
    content.append(panel);
  }
  function makeFieldGroup(parent,labelText,type,name,placeholder=''){
    const item=field(labelText,type,name);item.input.placeholder=placeholder;parent.append(item.wrap);return item.input;
  }
  function renderBuyerTools(content){
    const panel=make('section','account-tools-section');
    panel.append(button(t('upgradeSeller'),'account-action account-action-primary',async event=>{
      try{
        const result=await api('/identity/account/upgrade','POST',{});
        rememberAccountKind(currentUser.email,'seller');
        accountKind='seller';
        await acceptSession(result);
        status(t('sellerUpgradeDone'));
      }catch(error){status(error.message,true);}
    }));
    panel.append(button(t('favorites'),'account-action',syncFavorites));
    const knowledge=make('section','account-tool-form');
    const kindLabel=make('label','account-field');kindLabel.append(make('span','',t('contributionType')));
    const kind=make('select','account-input');
    [['landmark','landmark'],['figure','figure'],['initiative','initiative']].forEach(([value,key])=>{const option=make('option','',t(key));option.value=value;kind.append(option);});
    kindLabel.append(kind);knowledge.append(kindLabel);
    knowledge.append(button(t('shareKnowledge'),'account-action account-action-primary',()=>{
      const trigger=make('button','');trigger.type='button';trigger.dataset.contributionOpen=kind.value;trigger.style.display='none';document.body.append(trigger);trigger.click();trigger.remove();dialog.close();
    }));
    panel.append(knowledge);
    const job=make('form','account-tool-form');
    const jobId=makeFieldGroup(job,t('jobId'),'text','jobId');
    const message=makeFieldGroup(job,t('message'),'text','message');message.maxLength=1500;
    job.append(button(t('applyJob'),'account-action account-action-primary',async()=>{
      try{await api('/identity/buyer/job-applications','POST',{jobId:jobId.value,message:message.value});status(t('success'));}
      catch(error){status(error.message,true);}
    }));
    panel.append(job);
    const tourism=make('form','account-tool-form');
    tourism.append(make('h3','',t('uploadTourism')));
    const file=make('input','account-input');file.type='file';file.accept='image/jpeg,image/png,image/webp';tourism.append(file,make('small','account-provider-small',t('imageLimit')));
    const district=makeFieldGroup(tourism,t('uzlah'),'text','uzlahName');
    tourism.append(button(t('upload'),'account-action account-action-primary',async()=>{
      try{if(!file.files?.[0])throw new Error(t('choosePhoto'));const image=await compressImage(file.files[0]);const result=await api('/identity/media','POST',{mimeType:image.mimeType,dataUrl:image.dataUrl,mediaType:'tourism',uzlahName:district.value});status(t('pending')+' · '+result.id);}
      catch(error){status(error.message,true);}
    }));
    panel.append(tourism);content.append(panel);
  }
  async function syncFavorites(){
    try{
      const saved=JSON.parse(localStorage.getItem('hubaish.smart-favorites.v1')||'[]');
      let count=0;
      for(const item of saved.slice(0,500)){
        if(!item?.id||!item?.title)continue;
        await api('/identity/buyer/favorites','POST',{id:item.id,type:item.kind||'heritage',item:{title:item.title,savedAt:item.savedAt||Date.now()}});
        count++;
      }
      status(t('favorites')+': '+count);
    }catch(error){status(error.message,true);}
  }
  let districtOptionsPromise=null;
  async function loadDistrictOptions(select){
    if(!districtOptionsPromise){districtOptionsPromise=fetchJSONWithTimeout('./data/district-profile.json',{cache:'force-cache'}).then(({response,data})=>{if(!response.ok)throw new Error('District reference is unavailable.');return Array.isArray(data.subDistricts)?data.subDistricts.map(name=>typeof name==='string'?name.trim().slice(0,80):'').filter(Boolean):[];}).catch(()=>[]);}
    const names=await districtOptionsPromise;
    if(!select||!names.length)return;
    const selected=select.value;select.replaceChildren();
    const placeholder=make('option','',t('chooseUzlah'));placeholder.value='';select.append(placeholder);
    names.forEach(name=>{const option=make('option','',name);option.value=name;select.append(option);});
    if(selected&&names.includes(selected))select.value=selected;
  }
  function sellerCategoryOptions(){
    const labels={
      AR:{coffee:'البن',honey:'العسل',food:'المحلات والأسر',craft:'الحرف والمنتجات المحلية',service:'الخدمات',books:'الكتب والمراجع'},
      EN:{coffee:'Coffee',honey:'Honey',food:'Shops and family businesses',craft:'Crafts and local products',service:'Services',books:'Books and references'},
      TR:{coffee:'Kahve',honey:'Bal',food:'Dükkânlar ve aile işletmeleri',craft:'El sanatları ve yerel ürünler',service:'Hizmetler',books:'Kitaplar ve kaynaklar'},
      FR:{coffee:'Café',honey:'Miel',food:'Commerces et familles',craft:'Artisanat et produits locaux',service:'Services',books:'Livres et références'}
    };
    const copy=labels[lang()]||labels.AR;
    return Object.entries(copy);
  }
  function appendSelect(parent,labelText,name,options){
    const wrap=make('label','account-field');
    wrap.append(make('span','',labelText));
    const select=make('select','account-input');select.name=name;
    options.forEach(([value,label])=>{
      const option=make('option','',label);option.value=value;select.append(option);
    });
    wrap.append(select);parent.append(wrap);return select;
  }
  async function loadSellerProducts(select,preferredId=''){
    if(!select)return;
    try{
      const result=await api('/identity/seller/products');
      const products=Array.isArray(result.products)?result.products:[];
      select.replaceChildren();
      const placeholder=make('option','',t('chooseProduct'));placeholder.value='';select.append(placeholder);
      products.forEach(item=>{
        const option=make('option','',(item.title||t('product'))+' · '+(item.status||'pending'));
        option.value=item.id;select.append(option);
      });
      if(preferredId&&products.some(item=>item.id===preferredId))select.value=preferredId;
    }catch(error){status(error.message,true);}
  }
  function renderSellerTools(content){
    const section=make('section','account-tools-section');
    const appendPublishConsent=form=>{
      const label=make('label','account-publish-consent');
      const check=make('input','');check.type='checkbox';check.required=true;
      label.append(check,make('span','',t('publishConsent')));form.append(label);return check;
    };
    const shopForm=make('form','account-tool-form');shopForm.append(make('h3','',t('shop')));
    const shopPublishConsent=appendPublishConsent(shopForm);
    const shopName=makeFieldGroup(shopForm,t('shopName'),'text','name');
    shopName.maxLength=100;shopName.required=true;
    const shopCategory=appendSelect(shopForm,t('shopCategory'),'category',[['',t('chooseShopCategory')],...sellerCategoryOptions()]);shopCategory.required=true;
    const shopDescriptionWrap=make('label','account-field');
    shopDescriptionWrap.append(make('span','',t('shopDescription')));
    const shopDescription=make('textarea','account-input');
    shopDescription.name='description';shopDescription.rows=3;shopDescription.maxLength=1000;
    shopDescriptionWrap.append(shopDescription);shopForm.append(shopDescriptionWrap);
    const uzlah=appendSelect(shopForm,t('uzlah'),'uzlahName',[['',t('chooseUzlah')]]);
    loadDistrictOptions(uzlah);
    const maps=makeFieldGroup(shopForm,t('maps'),'url','mapsUrl');
    maps.placeholder='https://maps.google.com/...';
    const contact=makeFieldGroup(shopForm,t('contact'),'tel','contact');
    contact.dir='ltr';contact.inputMode='tel';contact.maxLength=40;
    const shopPhoto=make('input','account-input');shopPhoto.type='file';shopPhoto.accept='image/jpeg,image/png,image/webp';
    const shopPhotoWrap=make('label','account-field');shopPhotoWrap.append(make('span','',t('choosePhoto')),shopPhoto);shopForm.append(shopPhotoWrap);
    const shopSave=button(t('saveShop'),'account-action account-action-primary',async()=>{
      try{
        if(!shopPublishConsent.checked)throw new Error(t('publishConsentRequired'));
        if(!shopName.value.trim()||!uzlah.value)throw new Error(t('shopName')+' · '+t('uzlah'));
        const images=shopPhoto.files?.[0]?[await uploadMediaFile(shopPhoto.files[0],'shop',uzlah.value)]:[];
        const result=await api('/identity/seller/shop','POST',{
          name:shopName.value.trim(),category:shopCategory.value,description:shopDescription.value,
          uzlahName:uzlah.value,mapsUrl:maps.value.trim(),contact:contact.value.trim(),images,publishConsent:true
        });
        shopId=result.id;status(t('pending')+' · '+result.id);
      }catch(error){status(error.message,true);}
    });
    shopForm.append(shopSave);
    section.append(shopForm);

    const productForm=make('form','account-tool-form');productForm.append(make('h3','',t('product')));
    const productPublishConsent=appendPublishConsent(productForm);
    const title=makeFieldGroup(productForm,t('productName'),'text','title');title.maxLength=120;
    const productDescriptionWrap=make('label','account-field');
    productDescriptionWrap.append(make('span','',t('description')));
    const productDescription=make('textarea','account-input');
    productDescription.name='description';productDescription.rows=3;productDescription.maxLength=1000;
    productDescriptionWrap.append(productDescription);productForm.append(productDescriptionWrap);
    const productCategory=appendSelect(productForm,t('shopCategory'),'category',sellerCategoryOptions().filter(([value])=>value!=='books'));
    const price=makeFieldGroup(productForm,t('price'),'number','price');price.min='0.01';price.step='0.01';price.required=true;
    const currency=appendSelect(productForm,t('currency'),'currency',[['YER','YER'],['SAR','SAR'],['MYR','MYR']]);
    const productPhoto=make('input','account-input');productPhoto.type='file';productPhoto.accept='image/jpeg,image/png,image/webp';
    const productPhotoWrap=make('label','account-field');productPhotoWrap.append(make('span','',t('choosePhoto')),productPhoto);productForm.append(productPhotoWrap);
    const discountProductSelectHolder={value:''};
    productForm.append(button(t('productSave'),'account-action account-action-primary',async()=>{
      try{
        if(!productPublishConsent.checked)throw new Error(t('publishConsentRequired'));
        if(!shopId)throw new Error(t('shop')+': '+t('loginFirst'));
        if(!title.value.trim()||!Number.isFinite(Number(price.value))||Number(price.value)<=0)throw new Error(t('product')+' · '+t('price'));
        const imageIds=productPhoto.files?.[0]?[await uploadMediaFile(productPhoto.files[0],'product',uzlah.value)]:[];
        const result=await api('/identity/seller/products','POST',{
          shopId,title:title.value.trim(),description:productDescription.value,
          category:productCategory.value,price:Number(price.value),currency:currency.value,imageIds,publishConsent:true
        });
        discountProductSelectHolder.value=result.id;
        status(t('pending')+' · '+result.id);
        await loadSellerProducts(discountProductSelect,result.id);
      }catch(error){status(error.message,true);}
    }));
    section.append(productForm);

    const discountForm=make('form','account-tool-form');discountForm.append(make('h3','',t('discount')));
    const discountPublishConsent=appendPublishConsent(discountForm);
    const discountProductSelect=appendSelect(discountForm,t('product'),'productId',[['','...']]);
    const discountTitle=makeFieldGroup(discountForm,t('discountTitle'),'text','title');discountTitle.maxLength=120;
    const percent=makeFieldGroup(discountForm,t('percent'),'number','percent');percent.min='1';percent.max='89';percent.step='1';
    const validUntil=makeFieldGroup(discountForm,t('discountUntil'),'date','validUntil');
    discountForm.append(button(t('discountSave'),'account-action account-action-primary',async()=>{
      try{
        if(!discountPublishConsent.checked)throw new Error(t('publishConsentRequired'));
        if(!discountProductSelect.value)throw new Error(t('chooseProduct'));
        const result=await api('/identity/seller/discounts','POST',{
          productId:discountProductSelect.value,title:discountTitle.value.trim(),
          percent:Number(percent.value),validUntil:validUntil.value||'',publishConsent:true
        });
        status(t('pending')+' · '+result.id);
      }catch(error){status(error.message,true);}
    }));
    section.append(discountForm);
    section.append(button(t('preview'),'account-action',previewShop));
    api('/identity/seller/shop').then(result=>{
      if(!result.shop)return;
      const shop=result.shop;
      shopId=shop.id||'';
      shopName.value=shop.name||'';
      shopCategory.value=shop.category||'coffee';
      shopDescription.value=shop.description||'';
      maps.value=shop.maps_url||shop.mapsUrl||'';
      contact.value=shop.contact||'';
      Promise.resolve(loadDistrictOptions(uzlah)).then(()=>{uzlah.value=shop.uzlah_name||shop.uzlahName||'';});
    }).catch(()=>{});
    loadSellerProducts(discountProductSelect,discountProductSelectHolder.value);
    content.append(section);
  }
  let shopId='';
  const QUICK_SEARCH_COPY={AR:{fort:'حصن بريس',uzlah:'عزلة شباع',mosque:'مسجد بين الدور',village:'مصنعة وحاظة'},EN:{fort:'Hisn Brays Fort',uzlah:'Shaba Sub-district',mosque:'Bayn al-Dur Mosque',village:'Musanna’a Wuhaza'},TR:{fort:'Hisn Brays Kalesi',uzlah:'Shaba Alt Bölgesi',mosque:'Bayn al-Dur Camii',village:'Musanna’a Wuhaza'},FR:{fort:'Fort de Brays',uzlah:'Sous-district de Shaba',mosque:'Mosquée de Bayn al-Dur',village:'Musanna’a Wuhaza'}};
  const QUICK_ACTION_COPY={
    AR:{fab:'فتح القائمة السريعة',close:'إغلاق القائمة السريعة',menu:'الوصول السريع',assistant:'مساعد حبيش الذكي',weather:'الطقس',exchange:'أسعار الصرف',prayer:'مواقيت الصلاة',qibla:'بوصلة القبلة'},
    EN:{fab:'Open quick access',close:'Close quick access',menu:'Quick access',assistant:'Smart Assistant',weather:'Weather',exchange:'Exchange rates',prayer:'Prayer times',qibla:'Qibla compass'},
    TR:{fab:'Hızlı erişimi aç',close:'Hızlı erişimi kapat',menu:'Hızlı erişim',assistant:'Hubaish Akıllı Asistan',weather:'Hava durumu',exchange:'Döviz kurları',prayer:'Namaz vakitleri',qibla:'Kıble pusulası'},
    FR:{fab:'Ouvrir l’accès rapide',close:'Fermer l’accès rapide',menu:'Accès rapide',assistant:'Assistant intelligent Hubaish',weather:'Météo',exchange:'Taux de change',prayer:'Heures de prière',qibla:'Boussole de la qibla'}
  };
  function applyQuickFabLabels(){
    const labels=QUICK_ACTION_COPY[lang()]||QUICK_ACTION_COPY.AR;
    const toggle=$('#hubaishQuickFabToggle'),menu=$('#hubaishQuickFabMenu');
    if(toggle){const opened=$('#hubaishQuickFabWrap')?.classList.contains('is-open');toggle.setAttribute('aria-label',opened?labels.close:labels.fab);toggle.title=opened?labels.close:labels.fab;}
    if(!menu)return;
    menu.setAttribute('aria-label',labels.menu);
    const assistant=menu.querySelector('[data-speed-dial-action="assistant"] .hubaish-speed-dial-title');
    if(assistant)assistant.textContent=labels.assistant;
    menu.querySelectorAll('[data-daily-tool]').forEach(node=>{
      const title=node.querySelector('.hubaish-speed-dial-title');
      if(title&&labels[node.dataset.dailyTool])title.textContent=labels[node.dataset.dailyTool];
    });
  }
  function localizeQuickSearches(){const labels=QUICK_SEARCH_COPY[lang()]||QUICK_SEARCH_COPY.AR;document.querySelectorAll('[data-hubaish-quick]').forEach(node=>{const key=node.dataset.hubaishQuick;if(labels[key])node.textContent=labels[key];});applyQuickFabLabels();}
  async function previewShop(){
    try{
      const result=await api('/identity/seller/shop');
      const shop=result.shop;
      if(!shop){status(t('shop')+': '+t('loginFirst'),true);return;}
      const ownProducts=await api('/identity/seller/products');
      let discounts=[];
      if(shop.status==='approved'){
        const publicResult=await api('/identity/public/shop?id='+encodeURIComponent(shop.id));
        showVisitorPreview(publicResult.shop,publicResult.products,publicResult.discounts,false);
      }else{
        const ownDiscounts=await api('/identity/seller/discounts').catch(()=>({discounts:[]}));
        discounts=ownDiscounts.discounts||[];
        showVisitorPreview({
          ...shop,name:shop.name,category:shop.category,description:shop.description,
          uzlahName:shop.uzlah_name,mapsUrl:shop.maps_url,images:shop.images||[]
        },ownProducts.products||[],discounts,true);
      }
    }catch(error){status(error.message,true);}
  }
  function addPreviewLink(parent,label,url,className='account-preview-action'){
    try{
      const safe=new URL(url);
      if(safe.protocol!=='https:'&&safe.protocol!=='tel:')return null;
      const link=make('a',className,label);link.href=safe.href;
      if(safe.protocol==='https:'){link.target='_blank';link.rel='noopener noreferrer';}
      parent.append(link);return link;
    }catch{return null;}
  }
  async function loadPreviewImage(id,parent,alt,cover=false){
    if(!id||!parent)return;
    try{
      const result=await api('/identity/media?id='+encodeURIComponent(id));
      if(!result.dataUrl)return;
      const image=make('img',cover?'account-preview-cover':'account-preview-product-image');
      image.alt=alt||'';image.loading='lazy';image.decoding='async';image.src=result.dataUrl;
      parent.prepend(image);
    }catch{}
  }
  function mediaIdList(value){
    if(Array.isArray(value))return value.filter(id=>typeof id==='string').slice(0,5);
    if(typeof value==='string'){try{return mediaIdList(JSON.parse(value));}catch{return [];}}
    return [];
  }
  function showVisitorPreview(shop,products,discounts,pending){
    const content=$('.account-content',dialog);if(!content)return;
    content.replaceChildren();
    const card=make('section','account-visitor-preview');
    const heading=make('header','account-preview-heading');
    heading.append(make('span','account-role-chip',pending?t('pending'):t('accountReady')));
    if(shop.verified===true||shop.is_verified===1)heading.append(make('span','account-role-chip account-preview-verified',t('verifiedBadge')+' ✓'));
    heading.append(make('h2','',shop.name||''),make('p','account-preview-location',shop.uzlahName||shop.uzlah_name||''));
    card.append(heading);
    const shopImageIds=mediaIdList(shop.images||shop.images_json);
    if(shopImageIds.length){
      const gallery=make('div','account-preview-shop-gallery');
      card.append(gallery);
      shopImageIds.forEach((id,index)=>loadPreviewImage(id,gallery,(shop.name||'')+' · '+(index+1),index===0));
    }
    if(shop.category)card.append(make('span','account-role-chip account-preview-category',shop.category));
    if(shop.description)card.append(make('p','account-preview-description',shop.description));
    const actions=make('div','account-preview-contact-actions');
    const mapsUrl=shop.mapsUrl||shop.maps_url||'';
    if(mapsUrl&&/^https:\/\/(www\.)?(google\.com|maps\.google\.com|maps\.app\.goo\.gl)\//i.test(mapsUrl)){
      addPreviewLink(actions,t('maps'),mapsUrl);
    }
    const phone=String(shop.contact||'').trim();
    const digits=phone.replace(/[^\d]/g,'');
    if(/^\+?[0-9\s().-]{7,24}$/.test(phone)&&digits.length>=7&&digits.length<=15){
      addPreviewLink(actions,t('contact'),'tel:+'+digits);
      const whatsapp=make('a','account-preview-action account-preview-whatsapp',t('whatsapp'));
      whatsapp.href='https://wa.me/'+digits;whatsapp.target='_blank';whatsapp.rel='noopener noreferrer';actions.append(whatsapp);
    }
    if(actions.childElementCount)card.append(actions);
    const productHeading=make('h3','account-preview-section-title',t('product'));
    card.append(productHeading);
    if(!(products||[]).length)card.append(make('p','account-provider-note',t('noProducts')));
    (products||[]).forEach(product=>{
      const item=make('article','account-preview-product');
      const title=make('h4','',product.title||t('product'));
      const priceLabel=(Number(product.price)||0).toLocaleString(undefined,{maximumFractionDigits:2})+' '+(product.currency||'YER');
      item.append(title,make('strong','account-preview-price',priceLabel));
      if(product.description)item.append(make('p','',product.description));
      const ids=mediaIdList(product.imageIds||product.image_ids_json);
      ids.forEach((id,index)=>loadPreviewImage(id,item,(product.title||'')+' · '+(index+1)));
      card.append(item);
    });
    if((discounts||[]).length){
      const discountHeading=make('h3','account-preview-section-title',t('discount'));
      card.append(discountHeading);
      (discounts||[]).forEach(discount=>{
        const active=discount.status==='approved'||!discount.status;
        const badge=make('span','account-role-chip account-preview-discount',discount.title+' · '+discount.percent+'%');
        if(!active)badge.append(make('small','', ' · '+t('pending')));
        card.append(badge);
      });
    }
    if(pending)card.append(make('p','account-provider-note',t('previewNote')));
    content.append(card,button(t('returnDashboard'),'account-action account-action-primary',()=>render()));
  }
  async function uploadMediaFile(file,mediaType,uzlahName=''){
    const image=await compressImage(file);
    const result=await api('/identity/media','POST',{mimeType:image.mimeType,dataUrl:image.dataUrl,mediaType,uzlahName});
    return result.id;
  }
  async function compressImage(file){
    if(!file.type.startsWith('image/'))throw new Error(t('choosePhoto'));
    const bitmap=await createImageBitmap(file);
    const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const context=canvas.getContext('2d',{alpha:false});context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
    let blob;
    for(const quality of [.82,.72,.62,.52,.42]){
      blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
      if(blob&&blob.size<=180*1024)break;
    }
    if(!blob||blob.size>180*1024)throw new Error(t('imageLimit'));
    const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Image read failed'));reader.readAsDataURL(blob);});
    return {mimeType:'image/webp',dataUrl};
  }
  function logGoogleSignInFailure(errorCode,error){
    const raw=String(errorCode||'UNKNOWN_ERROR');
    const safeCode=/^[A-Z0-9_]{1,48}$/.test(raw)?raw:'UNKNOWN_ERROR';
    console.warn('[HubaishGoogleSignIn] failed',{errorCode:safeCode,statusCode:Number(error?.status)||0});
  }
  async function loadGoogleAndroid(){
    if(typeof window.HubaishGoogleSignIn?.signIn!=='function'){
      logGoogleSignInFailure('BRIDGE_UNAVAILABLE',null);
      status(t('googleAuthFailed'),true);return;
    }
    const requestId='hubaish_google_'+Date.now()+'_'+Math.random().toString(36).slice(2,12);
    googleSignInRequestId=requestId;
    const result=await new Promise(resolve=>{
      const timer=window.setTimeout(()=>cancelGoogleSignInPending('TIMEOUT'),GOOGLE_SIGN_IN_TIMEOUT_MS);
      googleNativePending.set(requestId,{resolve,timer});
      try{window.HubaishGoogleSignIn.signIn(requestId,config.googleClientId);}
      catch{cancelGoogleSignInPending('BRIDGE_UNAVAILABLE');}
    });
    if(!result?.idToken){
      if(result?.errorCode==='MODE_CHANGED')return;
      if(result?.errorCode==='USER_CANCELED'){status(t('googleCanceled'),true);return;}
      logGoogleSignInFailure(result?.errorCode,null);
      if(result?.errorCode==='TIMEOUT')status(t('googleTimeout'),true);
      else if(result?.errorCode==='NO_CREDENTIAL')status(t('googleNoCredential'),true);
      else status(t('googleAuthFailed'),true);
      return;
    }
    try{await acceptSession(await api('/identity/auth/google','POST',{idToken:result.idToken}));}
    catch(error){logGoogleSignInFailure('AUTH_API_ERROR',error);status(error.message||t('googleAuthFailed'),true);}
  }
  async function loadGoogle(){
    if(googleReady)return;
    if(!config.googleEnabled||!config.googleClientId){status(t('googleSetupRequired'),true);return;}
    if(androidNative()){await loadGoogleAndroid();return;}
    const script=make('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.defer=true;
    const scriptTimer=window.setTimeout(()=>{script.remove();status(t('googleSetupRequired'),true);},ACCOUNT_REQUEST_TIMEOUT_MS);
    script.onload=()=>{
      window.clearTimeout(scriptTimer);
      try{
        if(!window.google?.accounts?.id)throw new Error(t('googleSetupRequired'));
        window.google.accounts.id.initialize({client_id:config.googleClientId,callback:async response=>{
          try{await acceptSession(await api('/identity/auth/google','POST',{idToken:response.credential}));}
          catch(error){status(error.message,true);}
        }});
        const slot=$('#accountGoogleSlot',dialog);
        slot.replaceChildren();window.google.accounts.id.renderButton(slot,{theme:'outline',size:'large',shape:'pill',text:'continue_with',width:260,locale:lang().toLowerCase()});
        googleReady=true;
      }catch(error){status(error.message,true);}
    };
    script.onerror=()=>{window.clearTimeout(scriptTimer);status(t('googleSetupRequired'),true);};
    document.head.append(script);
  }
  async function logout(){
    if(adminUser){adminUser=null;localStorage.removeItem('hubaish_worker_session');localStorage.removeItem('hubaish_worker_user');sessionStorage.removeItem('hubaish_worker_session');sessionStorage.removeItem('hubaish_worker_user');updateHeader();render();status(t('guestCopy'));return;}
    try{if(session)await api('/identity/logout','POST',{});}catch{}
    session='';currentUser=null;shopId='';removeAccountStorage('session');removeAccountStorage('user');updateHeader();render();status(t('guestCopy'));
  }
  async function restoreSession(){
    if(!session)session=localStorage.getItem(SESSION_KEY)||'';
    if(session){
      try{
        const result=await api('/identity/me');
        currentUser=result.user;
        writeAccountStorage('session',session);
        writeAccountStorage('user',JSON.stringify(currentUser));
        updateHeader();return;
      }catch(error){
        const transient=error?.code==='NETWORK_TIMEOUT'||error?.code==='NETWORK_ERROR'||!error?.status||error.status>=500;
        if(transient){
          try{currentUser=JSON.parse(readAccountStorage('user')||'null');}catch{currentUser=null;}
          updateHeader();
          return;
        }
        if(error?.status===401||error?.status===403){
          session='';currentUser=null;removeAccountStorage('session');removeAccountStorage('user');
        }
      }
    }
    const token=localStorage.getItem('hubaish_worker_session')||sessionStorage.getItem('hubaish_worker_session')||'';
    if(!token)return;
    try{
      const {response,data}=await fetchJSONWithTimeout(WORKER+'/auth/me',{headers:{Accept:'application/json',Authorization:'Bearer '+token},cache:'no-store'});
      if(response.ok&&data.user&&['super_admin','editor'].includes(data.user.role)){adminUser=data.user;updateHeader();}
    }catch{}
  }
  function openAdminPortal(){
    dialog?.close();
    document.querySelector('[data-tab="more"]')?.click();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(typeof window.switchMoreTab==='function')window.switchMoreTab('admin');
      else document.querySelector('[data-more-tab="admin"]')?.click();
      const card=$('#cloudAdminCard');
      card?.scrollIntoView({behavior:'smooth',block:'start'});
      const username=$('#workerUsername');
      if(username&&card?.contains(username))username.focus({preventScroll:true});
    }));
  }
  function addQuickFab(){
    if($('#hubaishQuickFabWrap'))return;
    const wrap=make('div','hubaish-quick-fab-wrap');wrap.id='hubaishQuickFabWrap';
    const initialLabels=QUICK_ACTION_COPY[lang()]||QUICK_ACTION_COPY.AR;
    const backdrop=button('','hubaish-speed-dial-backdrop',()=>closeQuickFab());backdrop.id='hubaishQuickFabBackdrop';backdrop.hidden=true;backdrop.setAttribute('aria-label',initialLabels.close);backdrop.tabIndex=-1;
    const menu=make('div','hubaish-quick-fab-menu');menu.id='hubaishQuickFabMenu';menu.setAttribute('role','group');menu.setAttribute('aria-label',initialLabels.menu);
    const appendIcon=(item,pathData)=>{
      const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
      icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');icon.setAttribute('focusable','false');
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',pathData);icon.append(path);item.append(icon);
    };
    const makeToolItem=(key,title,iconPath)=>{
      const item=button('','hubaish-speed-dial-item hubaish-speed-dial-tool',()=>{
        closeQuickFab();
        if(typeof window.HubaishOpenDailyTool==='function')window.HubaishOpenDailyTool(key);
        else window.showToast?.('الأداة غير جاهزة حالياً. أعد فتح التطبيق.');
      });
      item.dataset.speedDialAction='tool';item.dataset.dailyTool=key;
      appendIcon(item,iconPath);
      item.append(make('strong','hubaish-speed-dial-title',title));
      return item;
    };
    const makeAssistantItem=(title)=>{
      const item=button('','hubaish-speed-dial-item hubaish-speed-dial-assistant',()=>{
        closeQuickFab();
        if(typeof window.openModal==='function')window.openModal('aiModal');
        else $('#openAiBtn')?.click();
      });
      item.dataset.speedDialAction='assistant';
      appendIcon(item,'M12 2.5 14.5 9l7 3-7 3-2.5 6.5L9.5 15 2.5 12l7-3L12 2.5Z');
      item.append(make('strong','hubaish-speed-dial-title',title));
      return item;
    };
    const labels=QUICK_ACTION_COPY[lang()]||QUICK_ACTION_COPY.AR;
    const toolsGrid=make('div','hubaish-speed-dial-tools-grid');
    toolsGrid.append(makeToolItem('weather',labels.weather,'M6 18h11a4 4 0 0 0 .4-8A5.5 5.5 0 0 0 7 9a4.5 4.5 0 0 0-1 9Z'));
    toolsGrid.append(makeToolItem('exchange',labels.exchange,'M4 7h15m0 0-4-4m4 4-4 4M20 17H5m0 0 4-4m-4 4 4 4'));
    toolsGrid.append(makeToolItem('prayer',labels.prayer,'M4 20h16M6 20V9l6-5 6 5v11m-9-5h6'));
    toolsGrid.append(makeToolItem('qibla',labels.qibla,'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M16.2 7.8l-3 6.4-6.4 3 3-6.4 6.4-3Z'));
    menu.append(toolsGrid,makeAssistantItem(labels.assistant));
    const toggle=button('','hubaish-quick-fab-toggle',()=>setQuickFabOpen(!wrap.classList.contains('is-open')));
    toggle.id='hubaishQuickFabToggle';toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/></svg>';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','hubaishQuickFabMenu');toggle.setAttribute('aria-haspopup','true');toggle.setAttribute('aria-label',labels.fab);toggle.title=labels.fab;
    const navigationReturn=$('#navigationReturn');if(navigationReturn)document.body.append(navigationReturn);
    wrap.append(backdrop,menu,toggle);document.body.append(wrap);applyQuickFabLabels();
    document.addEventListener('click',event=>{
      const path=event.composedPath?.()||[];
      if(wrap.classList.contains('is-open')&&!path.includes(wrap)&&!wrap.contains(event.target))closeQuickFab();
    });
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&wrap.classList.contains('is-open')){event.preventDefault();closeQuickFab(true);}});
    document.addEventListener('focusin',event=>{if(event.target instanceof HTMLElement&&event.target.closest('form')&&event.target.matches('input,textarea,select,[contenteditable="true"]'))syncQuickFabContext();});
    document.addEventListener('focusout',event=>{if(event.target instanceof HTMLElement&&event.target.closest('form'))window.requestAnimationFrame(syncQuickFabContext);});
    const viewport=window.visualViewport;
    if(viewport){const updateKeyboard=()=>{
      const visibleHeight=Math.max(260,Math.round(viewport.height));
      document.documentElement.style.setProperty('--account-viewport-height',visibleHeight+'px');
      document.documentElement.style.setProperty('--account-viewport-offset-top',Math.max(0,Math.round(viewport.offsetTop))+'px');
      document.body.classList.toggle('is-speed-dial-keyboard-open',window.innerHeight-viewport.height>130);syncQuickFabContext();
    };viewport.addEventListener('resize',updateKeyboard,{passive:true});viewport.addEventListener('scroll',updateKeyboard,{passive:true});updateKeyboard();}
    new MutationObserver(scheduleQuickFabContext).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class','open']});
  }
  function setQuickFabOpen(open){const wrap=$('#hubaishQuickFabWrap'),toggle=$('#hubaishQuickFabToggle'),backdrop=$('#hubaishQuickFabBackdrop');if(!wrap||!toggle)return;const next=Boolean(open);wrap.classList.toggle('is-open',next);backdrop.hidden=!next;toggle.innerHTML=next?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/></svg>';toggle.setAttribute('aria-expanded',String(next));toggle.setAttribute('aria-label',(QUICK_ACTION_COPY[lang()]||QUICK_ACTION_COPY.AR)[next?'close':'fab']);toggle.title=toggle.getAttribute('aria-label');if(next){wrap.classList.remove('is-scroll-hidden');toggle.focus({preventScroll:true});}}
  function closeQuickFab(returnFocus=false){if(!$('#hubaishQuickFabWrap')?.classList.contains('is-open'))return false;setQuickFabOpen(false);if(returnFocus)$('#hubaishQuickFabToggle')?.focus({preventScroll:true});return true;}
  window.HubaishCloseQuickFab=closeQuickFab;
  function syncQuickFabContext(){const tab=document.querySelector('.bottom-nav [data-tab].active')?.dataset.tab;const child=(tab==='heritage'&&document.querySelector('#view-heritage #heritageRouteScreens [data-heritage-screen]:not([hidden])'))||(tab==='services'&&document.querySelector('#view-services .ux-services-screen:not([hidden])'))||(tab==='more'&&document.querySelector('#view-more.more-page-open'));const focused=document.activeElement instanceof HTMLElement&&document.activeElement.closest('form')&&document.activeElement.matches('input,textarea,select,[contenteditable="true"]');document.body.classList.toggle('is-speed-dial-context-hidden',Boolean(child||focused||document.body.classList.contains('is-speed-dial-keyboard-open')));}
  let quickFabContextTimer=0;
  function scheduleQuickFabContext(){if(quickFabContextTimer)return;quickFabContextTimer=window.setTimeout(()=>{quickFabContextTimer=0;syncQuickFabContext();},64);}
  function setupFloatingControlsAutoHide(){
    if(window.__hubaishFloatingControlsAutoHide)return;
    window.__hubaishFloatingControlsAutoHide=true;
    let revealTimer=0,scrollFrame=0;
    const controls=()=>[$('#hubaishQuickFabWrap')].filter(Boolean);
    const attachServicesShortcutGuard=()=>{
      const entry=$('#view-services .ux-services-entry');
      if(!entry||entry.dataset.floatingGuardReady==='true')return Boolean(entry);
      entry.dataset.floatingGuardReady='true';
      if(!('IntersectionObserver'in window))return false;
      const observer=new IntersectionObserver(entries=>{
        const visible=entries.some(item=>item.isIntersecting&&item.intersectionRatio>0.02);
        const active=$('#view-services')?.classList.contains('active')===true;
        document.body.classList.toggle('is-services-shortcuts-visible',visible&&active);
        syncQuickFabContext();
      },{threshold:[0,0.02]});
      observer.observe(entry);
      return true;
    };
    if(!attachServicesShortcutGuard()&&'MutationObserver'in window){
      const guardObserver=new MutationObserver(()=>{
        if(attachServicesShortcutGuard())guardObserver.disconnect();
      });
      guardObserver.observe(document.body,{childList:true,subtree:true});
    }
    document.addEventListener('hubaish:tab-change',event=>{
      if(event.detail?.tab!=='services')document.body.classList.remove('is-services-shortcuts-visible');
      syncQuickFabContext();
    });
    const revealFloatingControls=()=>{
      window.clearTimeout(revealTimer);revealTimer=0;
      controls().forEach(node=>node.classList.remove('is-scroll-hidden'));
    };
    const hideFloatingControls=()=>{
      if($('#hubaishQuickFabWrap')?.classList.contains('is-open'))return;
      controls().forEach(node=>node.classList.add('is-scroll-hidden'));
    };
    const onScroll=()=>{
      if(document.body.classList.contains('is-splash-active'))return;
      if(scrollFrame)return;
      scrollFrame=window.requestAnimationFrame(()=>{
        scrollFrame=0;
        hideFloatingControls();
        window.clearTimeout(revealTimer);
        revealTimer=window.setTimeout(revealFloatingControls,760);
      });
    };
    window.addEventListener('scroll',onScroll,{passive:true});
    document.addEventListener('scroll',onScroll,{passive:true,capture:true});
    document.addEventListener('touchmove',onScroll,{passive:true,capture:true});
    document.addEventListener('wheel',onScroll,{passive:true,capture:true});
    window.addEventListener('scrollend',()=>{
      if(document.body.classList.contains('is-splash-active'))return;
      window.clearTimeout(revealTimer);
      revealTimer=window.setTimeout(revealFloatingControls,420);
    },{passive:true});
    window.addEventListener('pageshow',revealFloatingControls,{passive:true});
    syncQuickFabContext();
  }
  function refreshOpenAccountForm(){
    if(!dialog?.open||currentUser||adminUser||otpStage)return;
    const values=new Map([...dialog.querySelectorAll('input[name]')].map(input=>[input.name,input.value]));
    render();
    for(const [name,value] of values){
      const input=dialog.querySelector('input[name="'+CSS.escape(name)+'"]');
      if(input)input.value=value;
    }
  }
  function openDialog(){
    createDialog();render();
    if(typeof dialog.showModal==='function'){if(!dialog.open)dialog.showModal();}else dialog.setAttribute('open','');
    if(!configLoaded){
      window.requestAnimationFrame(()=>{void refreshIdentityConfig().then(()=>{
        if(configLoaded&&dialog?.open)window.requestAnimationFrame(()=>refreshOpenAccountForm());
      });});
    }
  }
  function getCurrentUser(){
    const active=currentUser||adminUser;
    if(!active)return null;
    return Object.freeze({
      displayName:String(active.displayName||active.username||active.email||'').slice(0,120),
      email:String(active.email||'').slice(0,180),
      emailVerified:active.emailVerified===true,
      username:String(active.username||'').slice(0,80),
      role:String(active.role||''),
      type:adminUser?'admin':currentUser?.role==='seller'?'seller':currentUser?'buyer':'guest',
      authenticated:true
    });
  }
  async function authorizedFetchJSON(url,options={},timeoutMs=ACCOUNT_REQUEST_TIMEOUT_MS){
    if(!currentUser||!session){openDialog();throw new Error(t('loginFirst'));}
    const headers=new Headers(options.headers||{});
    headers.set('Authorization','Bearer '+session);
    headers.set('Accept','application/json');
    let timer=0;
    const controller=new AbortController();
    const externalSignal=options.signal;
    const abort=()=>controller.abort();
    if(externalSignal){if(externalSignal.aborted)controller.abort();else externalSignal.addEventListener('abort',abort,{once:true});}
    timer=window.setTimeout(abort,Math.min(ACCOUNT_REQUEST_TIMEOUT_MS,Math.max(1,Number(timeoutMs)||ACCOUNT_REQUEST_TIMEOUT_MS)));
    try{
      let response;
      try{response=await fetch(url,{...options,headers,signal:controller.signal,cache:'no-store'});}
      catch(error){throw new Error(error?.name==='AbortError'?'انتهت مهلة الاتصال. حاول مجدداً.':t('networkError'));}
      const data=await response.json().catch(()=>({error:'Invalid server response.'}));
      if(!response.ok)throw new Error(friendlyAuthError(data.error,response.status));
      return data;
    }finally{
      window.clearTimeout(timer);
      externalSignal?.removeEventListener?.('abort',abort);
    }
  }
  function requireLogin(){if(currentUser&&session)return true;openDialog();return false;}
  window.HUBAISH_WORKER_BASE=WORKER;
  document.dispatchEvent(new CustomEvent('hubaish:worker-base-ready',{detail:{base:WORKER}}));
  window.HubaishAccount=Object.freeze({getCurrentUser,open:openDialog,logout,requireLogin,fetchWithSession:authorizedFetchJSON,getWorkerBase:()=>WORKER});
  function init(){
    addHeaderControls();addQuickFab();setupFloatingControlsAutoHide();localizeQuickSearches();
    updateHeader();
    window.requestAnimationFrame(()=>{
      void refreshIdentityConfig().then(()=>{
        if(configLoaded&&dialog?.open)window.requestAnimationFrame(()=>refreshOpenAccountForm());
      });
      void restoreSession().then(()=>{
        updateHeader();
        if(dialog?.open)render();
        if(currentUser?.role==='buyer')void syncFavorites();
      }).catch(()=>updateHeader());
    });
    window.addEventListener('hubaish:languagechange',()=>{
      updateHeader();localizeQuickSearches();
      if(dialog?.open)render();
    });
    document.addEventListener('hubaish:smart-favorites-change',async event=>{
      if(!event.detail?.id)return;
      if(!currentUser){
        window.showToast?.('سجّل الدخول بالبريد الإلكتروني لمزامنة المفضلة عبر أجهزتك.');
        openDialog();
        return;
      }
      if(currentUser.role!=='buyer')return;
      try{await api('/identity/buyer/favorites','POST',{id:event.detail.id,type:event.detail.kind||'heritage',item:{title:event.detail.title||'',savedAt:Date.now()},remove:!event.detail.saved});}
      catch(error){window.showToast?.(error.message||'تعذر مزامنة المفضلة.');}
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();