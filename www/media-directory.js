'use strict';
(() => {
  const KEY = 'hubaish_local_media_directory_v1';
  const groupUrl = 'https://www.facebook.com/share/g/1JMCzDUsdZ/';
  const reference = [
    {name:'جروب مديرية حُبيش',url:groupUrl,topic:'ملتقى أبناء مديرية حُبيش لمشاركة الأخبار المحلية والفعاليات والتواصل المجتمعي.',kind:'group',platform:'facebook'},
    {id:'owner-media-reference',name:'محمد أحمد مقبل رفيق',url:'https://www.facebook.com/share/1C1hH3bbDK/',
      topic:'محاسب · مهتم بالسفر والتصوير. حساباته وصفحته معروضة بروابط مستقلة.',
      kind:'page',platform:'facebook',category:'محاسب',badge:'محاسب',links:[
        {platform:'facebook',label:'حساب فيسبوك',url:'https://www.facebook.com/share/1HeEGDocc9/'},
        {platform:'facebook',label:'صفحة فيسبوك',url:'https://www.facebook.com/share/1C1hH3bbDK/'},
        {platform:'instagram',label:'إنستغرام',url:'https://www.instagram.com/2mohammedahmed'}
      ]},
    {id:'judge-ezzadin-amin-marai-alomawi',name:'القاضي الدكتور/ عزالدين أمين مرعي الأموي',
      topic:'قاضٍ وخبير قانوني. روابط التواصل المعتمدة في صفحة واحدة.',
      kind:'page',platform:'facebook',category:'إعلامي',badge:'إعلامي',links:[
        {platform:'facebook',url:'https://www.facebook.com/JudgeEzzadinAlOmawi'},
        {platform:'x',url:'https://x.com/Judge_ALomawi'},
        {platform:'email',url:'mailto:judgealomawi@gmail.com'}
      ]},
    {id:'author-ali-ahmad-qasim',name:'علي أحمد قاسم',aliases:['علي أحمد عبده قاسم','علي احمد عبد قاسم'],
      topic:'أديب وقاص وشاعر وناقد أدبي • 6 كتب منفردة • 5 كتب مشتركة • 4 مشاركات تحكيم',
      kind:'page',platform:'facebook',category:'أديب وناقد',badge:'أديب وناقد',
      photo:'./assets/images/ali-ahmad-qasim/ali-ahmad-qasim-main.webp',
      url:'https://wa.me/967770265454',
      links:[
        {platform:'facebook',label:'فتح فيسبوك',url:'https://www.facebook.com/share/1DW8ZTmvbF/'},
        {platform:'whatsapp',label:'واتساب',url:'https://wa.me/967770265454'}
      ],
      gallery:[
        {src:'./assets/images/ali-ahmad-qasim/ali-ahmad-qasim-side.webp',alt:'صورة جانبية للأديب علي أحمد قاسم',caption:'لقطة جانبية'},
        {src:'./assets/images/ali-ahmad-qasim/ali-ahmad-qasim-alternate.webp',alt:'صورة رسمية للأديب علي أحمد قاسم',caption:'صورة رسمية بديلة'},
        {src:'./assets/images/ali-ahmad-qasim/ali-ahmad-qasim-platform-event.webp',alt:'علي أحمد قاسم على منصة فعالية ثقافية',caption:'مشاركة على المنصة'},
        {src:'./assets/images/ali-ahmad-qasim/ali-ahmad-qasim-group-event.webp',alt:'صورة جماعية من ملتقى النص والنقد',caption:'فعالية ملتقى النص والنقد'}
      ],
      profile:{full_name:'علي أحمد عبده قاسم',
        role:'أديب وقاص وشاعر وناقد أدبي',
        birth_place:'1970 • محافظة إب، اليمن',
        education:'بكالوريوس لغة عربية، جامعة إب 1995',
        journalism:'يكتب في الصحف والمجلات والدوريات اليمنية والعربية',
        memberships:[
          'اتحاد الأدباء والكتاب اليمنيين',
          'نادي القصة اليمني إلمقه',
          'نادي ذمار الأدبي',
          'عضو مؤسس لرابطة إب الأدبية'
        ],
        whatsapp_phone:'+967 770 265 454',
        books_solo:[
          'محاورة النص الأدبي — دار النابغة، مصر (2016).',
          'برق الأماني (مجموعة قصصية في فن الومضة) — دار ديوان العرب، مصر (2018).',
          'تناهيد الغيوم (شعر هايكو) — مكتبة عزيز، صنعاء (2019).',
          'القصة القصيرة جداً في اليمن: ارتباك البدايات ومرحلة النضج (2020).',
          'حداثة النص الأدبي: قراءات في النص القصير جداً — دار ديوان العرب (2022).',
          'فضاءات النص الأدبي — دار العرب للنشر والتوزيع (2024).'
        ],
        books_shared:[
          'دراسات في الأعمال الشعرية الكاملة للدكتور المقالح — اتحاد الأدباء والكتاب اليمنيين (2014).',
          'كنوز الوضمة — مصر (أكثر من 165 قاصاً عربياً).',
          'عالم الهايكو — مجموعة شعرية مشتركة.',
          'سنابل من حبر — الجزائر (أكثر من 145 قاصاً عربياً).',
          'الرواية اليمنية ما بين التحديث والتجريب — نادي القصة، مصر.'
        ],
        judging:[
          'تحكيم القصة القصيرة — مسابقة واحة الكويت.',
          'تحكيم المسابقة العربية — نادي ذمار.',
          'تحكيم القصة القصيرة جداً — رابطة العراق للقصة.',
          'تحكيم القصة القصيرة — رابطة اليمن للقصة.'
        ]
      }},
    {id:'official-hubaish-guide',name:'دليل حبيش الذكي',url:'https://www.facebook.com/share/154riUJN65N/',
      topic:'الحساب الرسمي للدليل. قنواته مجمعة في بطاقة واحدة.',
      kind:'page',platform:'facebook',category:'حساب رسمي',badge:'حساب رسمي للدليل',links:[
        {platform:'whatsapp',label:'قناة واتساب',url:'https://whatsapp.com/channel/0029VbEEnV9DuMRfM2Mn1H1n'},
        {platform:'youtube',label:'يوتيوب',url:'https://youtube.com/@hubaish_district'},
        {platform:'instagram',label:'إنستغرام',url:'https://www.instagram.com/hubaishguide'},
        {platform:'facebook',label:'فيسبوك',url:'https://www.facebook.com/share/154riUJN65N/'}
      ]},
    {id:'founder-sadeq-alnahi',name:'صادق الناهي',url:'https://www.facebook.com/share/1ZoAGWTdq2/',
      topic:'حساب المؤسس الشخصي، مستقل عن الصفحات والقنوات الرسمية لدليل حبيش.',
      kind:'page',platform:'facebook',category:'حساب المؤسس',badge:'حساب المؤسس',links:[
        {platform:'facebook',label:'فيسبوك',url:'https://www.facebook.com/share/1ZoAGWTdq2/'},
        {platform:'instagram',label:'إنستغرام',url:'https://www.instagram.com/sadeq_alnahi'}
      ]},
    {id:'partner-sn-technologies',name:'SN Technologies',url:'https://www.facebook.com/share/1Cmq2koW29/',
      topic:'الشريك التقني للدليل. هذه حسابات SN Technologies وليست حسابات الدليل الرسمية.',
      kind:'page',platform:'facebook',category:'الشريك التقني',badge:'الشريك التقني',links:[
        {platform:'facebook',label:'فيسبوك',url:'https://www.facebook.com/share/1Cmq2koW29/'},
        {platform:'youtube',label:'يوتيوب',url:'https://youtube.com/@sntechnologiesai'}
      ]},
    {id:'page-suwar-min-biladi',name:'صور من بلادي من كل جبل وتل ووادي',
      topic:'الشاعر عبدالعزيز عبدالغني القرشي — صفحة وتوثيق محلي (86,383 متابعاً)',
      kind:'page',platform:'facebook',category:'صفحة مجتمعية',badge:'صفحة مجتمعية',
      url:'https://www.facebook.com/share/1Fc992pD98/',phone:'+967 711 149 888'},
    {id:'media-mohammed-amin-alhumairi',name:'محمد أمين الحميري',
      topic:'بطاقة إعلامية ضمن دليل الشخصيات المحلية.',
      kind:'page',category:'إعلامي',badge:'إعلامي',
      platform:'facebook',url:'https://www.facebook.com/share/14ynrPkW8Wn/',
      links:[{platform:'facebook',label:'فتح فيسبوك',url:'https://www.facebook.com/share/14ynrPkW8Wn/'}]
    },
    {id:'media-mohammed-abdu-qasim-alhaj',name:'محمد عبده قاسم الحاج',aliases:['محمد عبدة قاسم الحاج'],
      topic:'خريج كلية التربية (دبلوم متوسط). عمل في التدريس لمدة 4 سنوات (سنة في مدرسة خالد بن الوليد بحزم العدين، ثم 3 سنوات في مدرسة خالد بن الوليد بذي دومان)، وهو حالياً مغترب في المملكة العربية السعودية.',
      kind:'page',platform:'facebook',category:'إعلامي',badge:'إعلامي',
      url:'https://www.facebook.com/share/1D22i3i3B1/',
      links:[{platform:'facebook',label:'فتح فيسبوك',url:'https://www.facebook.com/share/1D22i3i3B1/'}],
      profile:{
        education:'خريج كلية التربية (دبلوم متوسط)',
        experience:'عمل في التدريس لمدة 4 سنوات (سنة في مدرسة خالد بن الوليد بحزم العدين، ثم 3 سنوات في مدرسة خالد بن الوليد بذي دومان)',
        residence:'مغترب حالياً في المملكة العربية السعودية'
      }
    },
    {id:'media-tariq-ziad-alnamnam',name:'طارق زياد النمنم',
      topic:'إعلامي من حبيش.',
      kind:'page',category:'إعلامي',badge:'إعلامي',phone:'+967 711 308 578',
      links:[{platform:'whatsapp',url:'https://wa.me/967711308578'}]},
    {id:'creator-dhu-alkalaa-alshahab',name:'ذو الكلاع الشهاب',aliases:['ذؤ الكلاع الشهاب'],
      topic:'منشئ محتوى رقمي (6.2K متابعاً)',
      kind:'page',platform:'facebook',category:'صانع محتوى رقمي',badge:'صانع محتوى رقمي',
      links:[
        {platform:'facebook',label:'فيسبوك',url:'https://www.facebook.com/profile.php?id=100008630493905'},
        {platform:'youtube',label:'يوتيوب',url:'https://youtube.com/@-zulkala'}
      ]},
    {id:'craft-soliman-alhaimdi',name:'سليمان هاشم راوش المليحي',aliases:['سليمان هاشم رواش المليحي','سليمان راوش','رواش'],
      topic:'فني دهانات وديكورات حديثة — تشطيبات راقية، ألوان عصرية، وشغل نظيف بإتقان.',location:'قرية مروحة، عزلة شباع، مديرية حبيش',
      serviceArea:'كل محافظة إب — مديرية حبيش وبقية المديريات. يمتد إلى إب، ذمار، صنعاء، عمران',
      kind:'page',platform:'facebook',category:'فني / حرفي',badge:'فني / حرفي',
      phone:'+967 714526883',links:[
        {platform:'tiktok',url:'https://www.tiktok.com/@.soliman75?_r=1&_t=ZS-9CMRZ6iWf92'},
        {platform:'instagram',url:'https://www.instagram.com/slymnrwsh?dmpr=MWpyN3p4dGh5cnRwZw=='},
        {platform:'facebook',url:'https://www.facebook.com/share/1T22KoQ7cy/'}
      ]}
  ];
  let approvedMedia = [], ownRequests = [];
  const workerBase = () => window.HubaishAccount?.getWorkerBase?.() || window.HUBAISH_WORKER_BASE || 'https://hubaish-cms.baraagpt6.workers.dev';
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const svgNS = 'http://www.w3.org/2000/svg';
  let iconSequence = 0;
  const svgNode = (tag, attrs = {}) => {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  };
  function mediaIcon(name) {
    const id = 'hb-media-' + (++iconSequence);
    const svg = svgNode('svg', {viewBox:'0 0 48 48', 'aria-hidden':'true', focusable:'false', class:'hb-media-icon'});
    const defs = svgNode('defs');
    const gradient = (suffix, stops) => {
      const g = svgNode('linearGradient', {id:id + suffix, x1:'0%', y1:'0%', x2:'100%', y2:'100%'});
      for (const [offset, color] of stops) g.append(svgNode('stop', {offset, 'stop-color':color}));
      defs.append(g);
      return 'url(#' + id + suffix + ')';
    };
    const gold = gradient('-gold', [['0%','#fff0ae'],['43%','#e4b95b'],['100%','#a87524']]);
    const emerald = gradient('-emerald', [['0%','#398665'],['55%','#126044'],['100%','#083b2a']]);
    const shadow = svgNode('filter', {id:id + '-shadow', x:'-30%', y:'-30%', width:'160%', height:'160%'});
    shadow.append(svgNode('feDropShadow', {dx:'0', dy:'1.4', stdDeviation:'1.3', 'flood-color':'#082c20', 'flood-opacity':'.36'}));
    defs.append(shadow); svg.append(defs);
    const shape = (tag, attrs) => svg.append(svgNode(tag, attrs));
    const path = (d, fill, extra = {}) => shape('path', {d, fill, ...extra});
    const circle = (cx, cy, r, fill, extra = {}) => shape('circle', {cx, cy, r, fill, ...extra});
    const rim = {stroke:gold, 'stroke-width':'1.7', 'stroke-linejoin':'round', filter:'url(#' + id + '-shadow)'};
    if (name === 'group' || name === 'badge') {
      const outline = {stroke:gold, 'stroke-width':'2.2', 'stroke-linecap':'round',
        'stroke-linejoin':'round', filter:'url(#' + id + '-shadow)'};
      const detail = {stroke:'#f5d992', 'stroke-width':'1.2', 'stroke-linecap':'round'};
      if (name === 'group') {
        circle(24,15,5.5,'none',outline);
        path('M14 36v-3c0-6 4-10 10-10s10 4 10 10v3H14Z','none',outline);
        path('M12 13a4.5 4.5 0 0 0 0 9m24-9a4.5 4.5 0 0 1 0 9M5 34v-3c0-4 3-7 7-7m31 10v-3c0-4-3-7-7-7','none',outline);
        path('M19 32c1-3 3-4 6-4','none',detail);
      } else {
        path('M24 4l5 3 6 1 2 6 4 5-2 6 1 6-5 4-3 5-8 3-8-3-3-5-5-4 1-6-2-6 4-5 2-6 6-1Z','none',outline);
        path('M24 11l9 4v8c0 5-4 10-9 13-5-3-9-8-9-13v-8Z','none',outline);
        path('m19 23 4 4 7-8','none',outline);
      }
      return svg;
    }
    switch (name) {
      case 'facebook':
        circle(24,24,18,emerald,rim);
        path('M27.8 41V26.7h4.8l.8-5.8h-5.6v-3.7c0-1.7.5-2.7 2.9-2.7h3V9.3c-.6-.1-2.4-.3-4.6-.3-4.6 0-7.8 2.8-7.8 8.1v3.8h-5.1v5.8h5.1V41Z',gold);
        break;
      case 'whatsapp': {
        const outline={stroke:gold,'stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round'};
        path('M39 23.5a15 15 0 0 1-22.1 13.2L9 39l2.4-7.5A15 15 0 1 1 39 23.5Z','none',outline);
        path('M18.1 15.8c-.8 0-1.7.5-2.2 1.3-.7 1.1-1 2.1-.8 3.4.6 4.6 6 10.2 10.7 11.1 1.3.3 2.4.1 3.5-.6.8-.5 1.3-1.4 1.2-2.2-.1-.5-.5-.8-1-1.1l-2.8-1.5c-.6-.3-1.1-.3-1.6.2l-1.3 1.2c-1.9-.8-3.6-2.5-4.5-4.4l1.2-1.3c.5-.5.5-1 .2-1.6l-1.4-2.8c-.3-.6-.6-.9-1.2-1Z','none',{...outline,'stroke-width':'2.1'});
        break;
      }
      case 'instagram':
        shape('rect',{x:'7',y:'7',width:'34',height:'34',rx:'11',fill:emerald,stroke:gold,'stroke-width':'2',filter:'url(#' + id + '-shadow)'});
        circle(24,24,8,'none',{stroke:'#f5d992','stroke-width':'2.4'});
        circle(34,14,2.2,gold);
        break;
      case 'youtube':
        shape('rect',{x:'5',y:'11',width:'38',height:'26',rx:'8',fill:emerald,stroke:gold,'stroke-width':'1.8',filter:'url(#' + id + '-shadow)'});
        path('m20 17 12 7-12 7Z',gold);
        break;
      case 'tiktok':
        circle(24,24,18,emerald,rim);
        path('M27 9h5c1 5 4 8 9 9v5c-4 0-7-1-9-4v10c0 6-4 10-10 10a9 9 0 1 1 3-17v6a4 4 0 1 0 2 4Z',gold);
        path('M32 9c1 5 4 8 9 9v5c-5-1-8-3-10-7Z','#25F4EE');
        break;
      case 'phone':
        path('M15 7h6l3 9-4 3c2 5 6 9 11 11l3-4 9 3v6c0 3-2 5-5 5C23 39 9 25 9 10c0-2 2-3 6-3Z',emerald,rim);
        break;
      case 'megaphone':
        path('M5 20v8h7l17 9V11l-17 9H5Z',emerald,{...rim,'stroke-width':'2'});
        path('M12 28l4 10h6l-5-12',gold,rim);
        path('M32 17c3 2 4 4 4 7s-1 5-4 7M35 12c5 3 7 7 7 12s-2 9-7 12','none',{stroke:'#f5d992','stroke-width':'2','stroke-linecap':'round'});
        break;
      case 'group':
        path('M5 34c0-5 3-9 8-10 3-1 6 0 8 2l-2 9H6Z', emerald, rim);
        path('M43 34c0-5-3-9-8-10-3-1-6 0-8 2l2 9h13Z', emerald, rim);
        circle(13,17,5,gold,rim); circle(35,17,5,gold,rim);
        path('M12 40c0-8 5-13 12-13s12 5 12 13Z', emerald, rim);
        circle(24,17,6.5,gold,rim);
        path('M18 36c2-4 4-5 7-5', 'none', {stroke:'#88ba96','stroke-width':'1.4','stroke-linecap':'round'});
        break;
      case 'badge':
        path('M24 4 30 8 38 9 39 17 43 23 39 29 38 37 30 39 24 44 18 39 10 37 9 29 5 23 9 17 10 9 18 8Z', gold, rim);
        path('M24 10 35 14v10c0 7-5 12-11 15-6-3-11-8-11-15V14Z', emerald, {stroke:'#f7d779','stroke-width':'1.3'});
        path('m18 23 4 4 8-9', 'none', {stroke:gold,'stroke-width':'3.3','stroke-linecap':'round','stroke-linejoin':'round'});
        break;
      case 'user':
        circle(24,16,7,'none',{stroke:gold,'stroke-width':'2.4'});
        path('M10 41c1-8 6-12 14-12s13 4 14 12','none',{stroke:gold,'stroke-width':'2.4','stroke-linecap':'round'});
        break;
      case 'add':
        circle(24,24,17,emerald,rim);
        path('M24 15v18M15 24h18', 'none', {stroke:gold,'stroke-width':'3.4','stroke-linecap':'round'});
        break;
      case 'external':
        path('M9 15h17v5H14v15h17V23h5v17H9Z', emerald, rim);
        path('M24 8h15v15h-5v-7L20 30l-4-4 14-13h-6Z', gold, rim);
        break;
      case 'camera':
        path('M6 15h8l4-6h12l4 6h8v23H6Z', emerald, rim);
        circle(24,26,8,gold,rim); circle(24,26,4.5,emerald);
        break;
      case 'save':
        path('M8 6h27l5 6v30H8Z', emerald, rim);
        path('M14 7h19v12H14Z', gold);
        path('M15 26h18v15H15Z', gold);
        break;
      case 'x':
        circle(24,24,18,emerald,rim);
        path('M14 11h6.2l5.5 7.3 6.1-7.3H36l-8 9.5L37 37h-6.2l-6.1-8.1L18 37h-4.4l8.8-10.4L14 11Zm5 3 12 20h2L21 14h-2Z',gold);
        break;
      case 'telegram':
        circle(24,24,18,emerald,rim);
        path('M10 22.5 37 12c1.6-.6 2.4.2 1.9 2.1l-4.6 21.2c-.3 1.5-1.2 1.9-2.5 1.1l-7.2-5.3-3.8 3.7c-.4.4-.8.7-1.6.7l.6-8.1 14.8-13.4c.6-.5-.1-.8-.9-.3L16.4 25.3 9.2 23c-1.5-.5-1.5-1.3.8-2.2Z',gold,rim);
        break;
      case 'email':
        shape('rect',{x:'6',y:'10',width:'36',height:'28',rx:'5',fill:emerald,stroke:gold,'stroke-width':'2'});
        path('m8 13 16 13 16-13', 'none', {stroke:'#fff0ae','stroke-width':'2.4','stroke-linecap':'round','stroke-linejoin':'round'});
        break;
      case 'close':
        path('m15 15 18 18m0-18L15 33', 'none', {stroke:'currentColor','stroke-width':'3.5','stroke-linecap':'round'});
        break;
    }
    return svg;
  }
  const icon = (node, name) => { node.prepend(mediaIcon(name)); return node; };
  function bindExternalDestination(anchor, url) {
    anchor.href = url;
    anchor.rel = 'noopener noreferrer';
    anchor.target = '_blank';
    anchor.addEventListener('click', event => {
      const bridge = window.HubaishExternalLinks;
      if (!window.Capacitor?.isNativePlatform?.() || typeof bridge?.open !== 'function') return;
      event.preventDefault();
      bridge.open(url);
    });
    return anchor;
  }
  const socialPlatform = value => {
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) return '';
      const host = url.hostname.toLowerCase().replace(/^www\./,'');
      if (['facebook.com','m.facebook.com','fb.com'].includes(host)) return 'facebook';
      if (host === 'instagram.com') return 'instagram';
      if (host === 'youtube.com' || host === 'youtu.be') return 'youtube';
      if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) return 'tiktok';
      if (host === 'whatsapp.com' || host === 'whatsapp.net' || host === 'wa.me') return 'whatsapp';
      if (host === 't.me' || host === 'telegram.me') return 'telegram';
      if (host === 'x.com' || host === 'twitter.com') return 'x';
      return '';
    } catch { return ''; }
  };
  const validMailto = value => /^mailto:[A-Z0-9.!#$%&'*+/=?^_\u0060{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i.test(String(value || ''));
  const validUrl = value => Boolean(socialPlatform(value) || validMailto(value));
  const canonical = value => {
    const url = new URL(value);
    url.hostname = url.hostname.toLowerCase().replace(/^www\./,'');
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) if (/^(utm_|fbclid$|ref$|mibextid$)/i.test(key)) url.searchParams.delete(key);
    return url.origin + url.pathname.replace(/\/+$/,'') + url.search;
  };
  const platformNames = {whatsapp:'واتساب',telegram:'تيليغرام',facebook:'فيسبوك',instagram:'إنستغرام',youtube:'يوتيوب',tiktok:'تيك توك',x:'X',email:'البريد الإلكتروني'};
  const platformLabels = row => {
    const values = [row.platform || socialPlatform(row.url), ...(Array.isArray(row.links) ? row.links.map(item => item.platform || socialPlatform(item.url)) : [])];
    return [...new Set(values.filter(Boolean))].map(value => platformNames[value] || 'صفحة محلية').join(' · ') || 'صفحة محلية';
  };
  function destinationPlatformFor(destination) {
    if (validMailto(destination?.url)) return 'email';
    const detected = socialPlatform(destination?.url);
    if (detected) return detected;
    return Object.prototype.hasOwnProperty.call(platformNames,destination?.platform) ? destination.platform : '';
  }
  function isWhatsAppChannel(value) {
    try {
      const url = new URL(String(value || ''));
      return url.hostname.toLowerCase().endsWith('whatsapp.com') && /^\/channel\/[A-Za-z0-9]+\/?$/i.test(url.pathname);
    } catch { return false; }
  }
  const normalize = text => String(text || '').toLocaleLowerCase('ar')
    .replace(/[\u064B-\u065F\u0670ـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').trim();
  const photoValid = value => typeof value === 'string' && (
    (value.length < 100000 && /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(value)) ||
    /^\.\/assets\/images\/ali-ahmad-qasim\/(?:ali-ahmad-qasim-main|ali-ahmad-qasim-side|ali-ahmad-qasim-alternate|ali-ahmad-qasim-group-event|ali-ahmad-qasim-platform-event)\.webp$/.test(value)
  );
  const stored = () => {
    const rows = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(rows)) throw Error('invalid storage');
    return rows;
  };
  const read = () => {
    try {
      return stored().filter(r => r && typeof r.name === 'string' && validUrl(r.url))
        .map(r => ({...r,kind:r.kind || 'page'}));
    } catch { return []; }
  };
  async function refreshRemote() {
    const base = workerBase();
    try {
      const response = await fetch(base + '/identity/public/media-directory', {headers:{Accept:'application/json'},cache:'no-store'});
      if (response.ok) {
        const payload = await response.json();
        approvedMedia = Array.isArray(payload.items) ? payload.items.filter(row => row && typeof row.name === 'string' && validUrl(row.url)) : [];
      }
    } catch {}
    if (window.HubaishAccount?.getCurrentUser?.()) {
      try {
        const payload = await window.HubaishAccount.fetchWithSession(base + '/identity/media-directory', {headers:{Accept:'application/json'}});
        ownRequests = (Array.isArray(payload.items) ? payload.items : []).map(row => ({
          ...row, name:row.display_name || row.name, local:true,
          badge:row.status === 'pending' ? 'بانتظار مراجعة المشرف' : row.status === 'approved' ? 'اقتراح معتمد' : row.status === 'hidden' ? 'مخفي من الدليل' : 'اقتراح مرفوض'
        }));
      } catch {}
    } else ownRequests = [];
    if (dialog) render();
  }
  let dialog, list, search, form, status, add, count, filters, filter = 'all', photo = '', photoVersion = 0;
  const profileLabels = {
    full_name:'الاسم الكامل', bio:'النبذة', slogan:'الشعار', category:'التصنيف',
    contact_page:'صفحة التواصل', instagram_handle:'معرّف إنستغرام',
    background:'الخلفية', role:'المسمى الوظيفي', birth_place:'الميلاد والمنشأ',
    birth:'الميلاد والمنشأ', education:'التعليم', journalism:'النشاط الصحفي',
    memberships:'العضويات', experience:'الخبرة', residence:'الإقامة',
    whatsapp_phone:'رقم واتساب', positions:'المناصب والجهات', services:'الخدمات',
    books_solo:'الكتب المنفردة', books_shared:'الكتب المشتركة', judging:'التحكيم',
    specialties:'التخصصات', interests:'الاهتمامات', vision:'الرؤية',
    profession:'المهنة', hobbies:'الهوايات', phone:'الهاتف', email:'البريد الإلكتروني'
  };
  function showFullProfile(row) {
    const profile = row?.profile && typeof row.profile === 'object' ? row.profile : {};
    if (!Object.keys(profile).length) return;
    const detail = el('dialog','experience-dialog hubaish-profile-dialog');
    detail.dir = 'rtl'; detail.lang = 'ar';
    detail.setAttribute('aria-labelledby','hubaishProfileTitle');
    const panel = el('section','hubaish-profile-panel');
    const head = el('header','hubaish-profile-header');
    const heading = el('h2','','الملف الكامل · ' + row.name);
    heading.id = 'hubaishProfileTitle';
    const close = el('button','experience-dialog-close hubaish-profile-close','×');
    close.type = 'button'; close.setAttribute('aria-label','إغلاق الملف الكامل');
    close.append(el('span','hubaish-profile-close-label','إغلاق'));
    close.addEventListener('click',()=>detail.close());
    head.append(heading,close);
    const intro = el('p','hubaish-profile-intro',row.topic || row.name);
    const content = el('div','hubaish-profile-fields');
    const appendValue = (parent,value,key) => {
      if (value === null || value === undefined || value === '') return false;
      if (Array.isArray(value)) {
        const values = value.filter(item => item !== null && item !== undefined && String(item).trim() !== '');
        if (!values.length) return false;
        const ul = el('ul','hubaish-profile-list');
        values.forEach(item => {
          const li = el('li');
          if (typeof item === 'object' && item) {
            const line = Object.entries(item).filter(([,v]) => v !== null && v !== undefined && String(v).trim() !== '')
              .map(([k,v]) => (profileLabels[k] || k) + ': ' + String(v)).join(' · ');
            if (line) li.textContent = line;
          } else li.textContent = String(item);
          if (li.textContent.trim()) ul.append(li);
        });
        if (!ul.childElementCount) return false;
        parent.append(ul); return true;
      }
      const text = String(value).trim();
      if (!text || /^(?:undefined|null)$/i.test(text)) return false;
      if (/(?:phone|whatsapp|mobile|telephone)/i.test(key) && /^\+?[0-9\s().-]{7,20}$/.test(text)) {
        const bdi = el('bdi','phone-ltr',text); bdi.dir = 'ltr'; parent.append(bdi);
      } else parent.append(el('p','',text));
      return true;
    };
    Object.entries(profile).forEach(([key,value]) => {
      if (value === null || value === undefined || value === '' ||
          /^(?:tier|finance_bucket|internal|private|admin_note)$/i.test(key)) return;
      const field = el('section','hubaish-profile-field');
      field.append(el('h3','',profileLabels[key] || key.replace(/_/g,' ')));
      if (!appendValue(field,value,key)) return;
      content.append(field);
    });
    if (Array.isArray(row.gallery) && row.gallery.length) {
      const galleryRows = row.gallery.filter(item => item && photoValid(item.src));
      if (galleryRows.length) {
        const galleryField = el('section','hubaish-profile-field');
        galleryField.append(el('h3','','معرض الصور والفعاليات'));
        const gallery = el('div','hubaish-profile-gallery');
        galleryRows.forEach(item => {
          const figure = el('figure','');
          const img = el('img','');
          img.src = item.src; img.alt = String(item.alt || row.name); img.loading = 'lazy';
          const caption = el('figcaption','',item.caption || '');
          figure.append(img,caption); gallery.append(figure);
        });
        galleryField.append(gallery); content.append(galleryField);
      }
    }
    if (Array.isArray(row.links) && row.links.length) {
      const field = el('section','hubaish-profile-field');
      field.append(el('h3','','روابط التواصل'));
      const links = el('div','hubaish-profile-links');
      row.links.forEach(item => {
        if (!validUrl(item?.url) && !validMailto(item?.url)) return;
        const a = el('a','hubaish-directory-action',item.label || platformNames[item.platform] || 'فتح الرابط');
        bindExternalDestination(a,item.url);
        links.append(a);
      });
      if (links.childElementCount) { field.append(links); content.append(field); }
    }
    if (!content.childElementCount) content.append(el('p','hubaish-profile-empty','لا توجد تفاصيل إضافية منشورة.'));
    panel.append(head,intro,content);
    detail.append(panel); document.body.append(detail);
    detail.addEventListener('close',()=>detail.remove(),{once:true});
    detail.addEventListener('click',event=>{if(event.target===detail)detail.close()});
    detail.showModal();
  }
  function render() {
    const q = normalize(search.value);
    const rowPlatforms = r => [
      r.platform || socialPlatform(r.url),
      ...(Array.isArray(r.links) ? r.links.map(item => item.platform || socialPlatform(item.url)) : [])
    ].filter(Boolean);
    const dynamicMedia = (window.HubaishLiveAppConfig?.getItems?.('media_directory') || []).map(item => {
      const data = item.data && typeof item.data === 'object' ? item.data : {};
      const links = Array.isArray(item.links) && item.links.length
        ? item.links
        : Array.isArray(data.links) ? data.links : [];
      const firstLink = links.find(link => validUrl(link?.url));
      return {
        id: item.slug || item.id,
        name: data.name || item.title,
        topic: item.summary || item.body || data.topic || '',
        location: data.location || '',
        serviceArea: data.serviceArea || '',
        kind: data.kind === 'group' ? 'group' : 'page',
        platform: data.platform || firstLink?.platform || socialPlatform(firstLink?.url || ''),
        category: data.category || '',
        badge: data.badge || (data.profile_kind === 'merchant_directory' ? 'متجر وخدمات محلية' : data.category || data.profession || 'صفحة إعلامية'),
        phone: data.whatsapp_phone || (Array.isArray(data.contacts) && data.contacts.length ? '' : data.phone || ''),
        contacts: Array.isArray(data.contacts) ? data.contacts.slice(0, 8) : [],
        aliases: Array.isArray(data.aliases) ? data.aliases : [],
        links,
        url: data.url || firstLink?.url || '',
        statusText: data.statusText || '',
        suppressPendingMessage: data.suppressPendingMessage === true,
        profile: data.profile && typeof data.profile === 'object' && !Array.isArray(data.profile) ? data.profile : null
      };
    }).filter(row => row.name && (validUrl(row.url) || row.links.some(link => validUrl(link?.url)) || row.statusText));
    const mergedReference = reference.map(baseRow => {
      const liveRow = dynamicMedia.find(row => row.id === baseRow.id);
      return liveRow ? { ...baseRow, ...liveRow, links: liveRow.links.length ? liveRow.links : baseRow.links } : baseRow;
    });
    const extraMedia = dynamicMedia.filter(row =>
      row.id !== 'ali-ahmed-abd-qasim-poet' && !reference.some(baseRow => baseRow.id === row.id)
    );
    const rows = [...mergedReference, ...extraMedia, ...approvedMedia, ...ownRequests, ...read()].filter(r =>
      (filter === 'all' ||
        (filter === 'local' ? r.local === true :
          filter === 'group' || filter === 'page' ? r.kind === filter :
            rowPlatforms(r).includes(filter))) &&
      normalize([
        r.name,r.topic,r.url,r.badge || '',r.category || '',r.phone || '',
        r.location || '',r.serviceArea || '',r.statusText || '',
        ...(Array.isArray(r.aliases) ? r.aliases : []),
        ...(Array.isArray(r.links) ? r.links.flatMap(item => [item.platform,item.url]) : []),
        platformLabels(r)
      ].join(' ')).includes(q));
    count.textContent = 'النتائج ' + rows.length;
    list.replaceChildren();
    if (!rows.length) {
      const empty = el('div','hubaish-directory-empty');
      empty.append(el('p','','لم نجد نتائج مطابقة. جرّب اسماً آخر أو اعرض الكل.'));
      const reset = el('button','hubaish-outline-action','عرض الكل'); reset.type = 'button';
      reset.onclick = () => { search.value = ''; setFilter('all'); };
      empty.append(reset); list.append(empty); return;
    }
    rows.forEach(row => {
      const card = el('article','hubaish-directory-card' + (row.kind === 'group' ? ' is-group' : ''));
      const head = el('div','hubaish-directory-card-head');
      const mark = el('span','hubaish-directory-mark');
      const markIcon = (row.platform && platformNames[row.platform] ? row.platform : socialPlatform(row.url)) || (row.kind === 'group' ? 'group' : 'badge');
      if (photoValid(row.photo)) {
        const img = el('img'); img.alt = ''; img.loading = 'lazy';
        img.addEventListener('error',() => { if (mark.isConnected) { mark.replaceChildren(); icon(mark,markIcon); } },{once:true});
        mark.append(img); img.src = row.photo;
      } else {
        icon(mark,markIcon);
      }
      const copy = el('div','hubaish-directory-card-copy');
      const badge = el('small','hubaish-directory-badge',
        row.badge || (row.local ? 'اقتراح على هذا الجهاز' : row.kind === 'group' ? 'رابط معتمد في الدليل' : 'مرجع المالك'));
      if (!row.local && row.kind === 'group') badge.title = 'اعتماد الرابط في الدليل لا يعني توثيق الحساب من فيسبوك';
      const platform = el('small','hubaish-directory-platform',platformLabels(row));
      copy.append(badge,platform,el('h3','',row.name),el('p','',row.topic));
      if (row.location) copy.append(el('p','hubaish-directory-location',row.location));
      if (row.serviceArea) copy.append(el('p','hubaish-directory-service-area','نطاق الخدمة: ' + row.serviceArea));
      head.append(mark,copy);

      const actions = el('div','hubaish-directory-card-actions');
      const contactEntries = Array.isArray(row.contacts) ? row.contacts : [];
      for (const entry of contactEntries) {
        const digits = String(entry?.phone || '').replace(/\\D/g,'');
        if (digits.length < 7 || digits.length > 15) continue;
        const label = String(entry?.label || 'اتصال').trim().slice(0, 48);
        const call = el('a','hubaish-directory-action','اتصال · ' + label);
        icon(call,'phone');
        call.href = 'tel:+' + digits;
        call.setAttribute('aria-label','اتصال · ' + label + ' · ' + digits);
        actions.append(call);
      }
      const destinations = Array.isArray(row.links) ? row.links :
        (validUrl(row.url) ? [{platform:row.platform || socialPlatform(row.url),url:row.url}] : []);
      for (const destination of destinations) {
        const destinationPlatform=destinationPlatformFor(destination);
        const phoneDigits = String(row.phone || '').replace(/[^0-9]/g,'');
        const destinationDigits = destinationPlatform === 'whatsapp' ? String(destination.url || '').replace(/[^0-9]/g,'') : '';
        if (destinationPlatform === 'whatsapp' && phoneDigits && destinationDigits.endsWith(phoneDigits)) continue;
        if (!validUrl(destination.url) || !destinationPlatform) continue;
        const curatedLabel = String(destination.label || '').trim();
        const label = row.kind === 'group' ? 'الانضمام إلى الجروب' :
          (curatedLabel && !/^facebook$/i.test(curatedLabel) ? curatedLabel :
            destinationPlatform === 'whatsapp' ? (isWhatsAppChannel(destination.url) ? 'فتح قناة واتساب' : 'واتساب') :
            destinationPlatform === 'email' ? 'إرسال بريد إلكتروني' : 'فتح ' + (platformNames[destinationPlatform] || 'الحساب'));
        const action = el('a',destinations.length === 1 && !row.phone ? 'hubaish-gold-action' : 'hubaish-directory-action',label);
        icon(action,destinationPlatform);
        bindExternalDestination(action,destination.url);
        actions.append(action);
      }
      const phone = String(row.phone || '').replace(/[\s()-]/g,'');
      if (/^\+?[0-9]{7,16}$/.test(phone)) {
        const call = el('a','hubaish-directory-action','اتصال');
        icon(call,'phone'); bindExternalDestination(call,'tel:' + phone); call.setAttribute('aria-label','اتصال بـ ' + row.name);
        actions.append(call);
        const whatsapp = el('a','hubaish-directory-action','واتساب');
        icon(whatsapp,'whatsapp'); bindExternalDestination(whatsapp,'https://wa.me/' + phone.replace(/\D/g,''));
        actions.append(whatsapp);
      }
      if (row.profile && typeof row.profile === 'object' && Object.keys(row.profile).length) {
        const details = el('button','hubaish-directory-action hubaish-profile-open','عرض الملف الكامل');
        details.type = 'button';
        icon(details,'user');
        details.addEventListener('click',()=>showFullProfile(row));
        actions.append(details);
      }
      if (!actions.childElementCount && !row.suppressPendingMessage) {
        actions.append(el('p','hubaish-directory-link-pending',row.statusText || 'رابط الصفحة قيد الإضافة'));
      }
      card.append(head,actions); list.append(card);
    });
  }
  function setFilter(value) {
    filter = value;
    filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.filter === value)));
    render();
  }
  async function readPhoto(file, preview, message, version) {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) {
      message.textContent = 'اختر صورة لا يتجاوز حجمها 8 ميغابايت.'; return;
    }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const size = Math.min(img.width,img.height);
      if (!size) throw Error('image');
      ctx.drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,256,256);
      const result = canvas.toDataURL('image/webp',.78);
      if (!photoValid(result)) throw Error('image');
      if (version !== photoVersion) return;
      photo = result; preview.src = photo; preview.hidden = false;
      message.textContent = 'الصورة جاهزة للحفظ على هذا الجهاز.';
    } catch {
      if (version === photoVersion) message.textContent = 'تعذر قراءة الصورة. جرّب صورة أخرى.';
    } finally { URL.revokeObjectURL(url); }
  }
  function create() {
    if (dialog) return;
    dialog = el('dialog','experience-dialog hubaish-directory-dialog');
    dialog.id = 'hubaishMediaDirectory'; dialog.dir = 'rtl'; dialog.lang = 'ar';
    dialog.setAttribute('aria-labelledby','hubaishMediaTitle');
    const panel = el('section','hubaish-directory-panel');
    const close = el('button','experience-dialog-close hubaish-directory-close'); icon(close,'close');
    close.append(el('span','hubaish-directory-close-label','إغلاق'));
    close.type = 'button'; close.setAttribute('aria-label','إغلاق'); close.onclick = () => dialog.close();
    const title = el('h2','','صفحات وإعلاميو حُبيش'); title.id = 'hubaishMediaTitle';
    const intro = el('p','hubaish-directory-intro','انضم إلى جروب مديرية حُبيش، أو ابحث عن صفحة إعلامية من حُبيش.');
    search = el('input','hubaish-styled-input'); search.type = 'search'; search.placeholder = 'ابحث بالاسم أو التخصص أو العزلة';
    search.setAttribute('aria-label','بحث في صفحات وإعلاميي حُبيش'); search.oninput = render;
    filters = el('div','hubaish-directory-filters'); filters.setAttribute('aria-label','تصفية الدليل');
    for (const [key,label] of [
      ['all','الكل'],['whatsapp','واتساب'],['telegram','تيليغرام'],['facebook','فيسبوك'],['instagram','إنستغرام'],
      ['youtube','يوتيوب'],['tiktok','تيك توك'],['x','X'],['email','البريد'],['group','الجروب'],['page','الصفحات'],['local','اقتراحاتي']
    ]) {
      const b = el('button','',label); b.type = 'button'; b.dataset.filter = key;
      b.setAttribute('aria-pressed',String(key === filter)); b.onclick = () => setFilter(key); filters.append(b);
    }
    count = el('p','hubaish-directory-count'); count.setAttribute('role','status');
    list = el('div','hubaish-directory-grid');
    add = el('button','hubaish-gold-action','أضف أو اقترح صفحة / إعلامياً من حُبيش');
    icon(add,'add'); add.type = 'button'; add.setAttribute('aria-expanded','false');
    form = el('form','hubaish-directory-form'); form.hidden = true;
    form.append(el('p','hubaish-directory-intro','اكتب بيانات الصفحة أو القناة. أرسل الاقتراح للمراجعة، وستبقى لديك نسخة محلية حتى يراجعه المشرف.'));
    const field = (label, name, type, max, help) => {
      const wrap = el('label','',label), input = el('input','hubaish-styled-input');
      input.name = name; input.type = type; input.maxLength = max; input.required = true;
      if (type === 'url') { input.dir = 'ltr'; input.placeholder = 'https://www.facebook.com/…'; }
      wrap.append(input,el('small','hubaish-field-help',help)); form.append(wrap);
    };
    field('اسم الصفحة أو الإعلامي','name','text',120,'مثلاً اسم الصفحة الظاهر على فيسبوك.');
    field('رابط الصفحة أو القناة','url','url',500,'يُقبل رابط HTTPS من فيسبوك أو إنستغرام أو يوتيوب أو واتساب أو تيليغرام.');
    field('التخصص أو العزلة','topic','text',120,'اكتب مجال الإعلام أو اسم العزلة.');
    const consentLabel=el('label','hubaish-directory-consent');
    const consent=el('input');consent.type='checkbox';consent.name='publishConsent';consent.required=true;
    const consentText=el('span','','أوافق على نشر بيانات الصفحة والرابط والصورة المختارة للعامة بعد اعتماد المشرف، وأؤكد أن لدي حق إرسالها.');
    consentLabel.append(consent,consentText);form.append(consentLabel);
    const photoLabel = el('div','hubaish-photo-field');
    photoLabel.append(el('strong','','صورة الحساب الاختيارية'));
    const file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
    file.dataset.skipImageCompression = 'true';
    const preview = el('img','hubaish-photo-preview'); preview.hidden = true; preview.alt = 'معاينة الصورة المحلية';
    const photoStatus = el('small','hubaish-field-help','اختر صورة لديك، حتى 8 ميغابايت.');
    const choosePhoto = el('button','hubaish-outline-action','اختر صورة'); choosePhoto.type = 'button';
    icon(choosePhoto,'camera'); choosePhoto.onclick = () => file.click();
    photoLabel.append(file,choosePhoto,preview,photoStatus); form.append(photoLabel);
    file.onchange = () => {
      const version = ++photoVersion; photo = ''; preview.hidden = true; preview.removeAttribute('src');
      save.disabled = true;
      void readPhoto(file.files?.[0],preview,photoStatus,version).finally(() => {
        if (version === photoVersion) save.disabled = false;
      });
    };
    const save = el('button','hubaish-gold-action','إرسال للمراجعة'); save.type = 'submit'; icon(save,'save');
    const cancel = el('button','hubaish-outline-action','إغلاق النموذج'); cancel.type = 'button';
    cancel.onclick = () => { form.hidden = true; add.setAttribute('aria-expanded','false'); add.focus(); };
    const actions = el('div','hubaish-directory-form-actions'); actions.append(save,cancel); form.append(actions);
    status = el('p','hubaish-directory-status'); status.setAttribute('role','status');
    add.onclick = () => {
      form.hidden = !form.hidden; add.setAttribute('aria-expanded',String(!form.hidden));
      if (!form.hidden) { form.elements.name.focus(); form.scrollIntoView({block:'nearest',behavior:'smooth'}); }
    };
    form.onsubmit = async event => {
      event.preventDefault();
      const data = new FormData(form), name = String(data.get('name') || '').trim(),
        url = String(data.get('url') || '').trim(), topic = String(data.get('topic') || '').trim(),
        publishConsent = data.get('publishConsent') === 'on';
      if (!publishConsent) { status.textContent='وافق على نشر الاقتراح بعد اعتماد المشرف قبل إرساله.';return; }
      if (!name || !topic || !validUrl(url) || (new URL(url).pathname === '/' && !new URL(url).search)) {
        status.textContent = 'أدخل اسماً وتخصصاً ورابطاً آمناً من منصة اجتماعية مدعومة.'; return;
      }
      if (save.disabled) { status.textContent = 'انتظر اكتمال تجهيز الصورة.'; return; }
      let rows;
      try {
        rows = stored();
        if ([...reference,...approvedMedia,...ownRequests,...rows].some(r => r && validUrl(r.url) && canonical(r.url) === canonical(url))) {
          status.textContent = 'هذا الرابط موجود في القائمة أو سبق إرساله.'; return;
        }
        const draft = {name,url:canonical(url),topic,photo,local:true,kind:'page',status:'local_draft',savedAt:new Date().toISOString()};
        localStorage.setItem(KEY,JSON.stringify([...rows,draft]));
      } catch { status.textContent = 'تعذر حفظ نسخة المسودة على هذا الجهاز. جرّب دون صورة.'; return; }
      const account = window.HubaishAccount;
      if (!account?.getCurrentUser?.()) {
        status.textContent = 'حُفظ الاقتراح كمسودة محلية. سجّل الدخول لإرساله إلى مراجعة المشرف.';
        account?.open?.();
        render();
        return;
      }
      save.disabled = true; save.textContent = 'يجري الإرسال…';
      try {
        const base = workerBase();
        let mediaId = '';
        if (photo) {
          const upload = await account.fetchWithSession(base + '/identity/media', {
            method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({mimeType:'image/webp',dataUrl:photo,mediaType:'contribution',title:name,sourceUrl:url,attribution:name})
          });
          mediaId = String(upload.id || '');
          if (!mediaId) throw new Error('تعذر حفظ صورة الاقتراح للمراجعة.');
        }
        const submitted = await account.fetchWithSession(base + '/identity/media-directory', {
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({name,url:canonical(url),topic,kind:'page',mediaId,publishConsent:true})
        });
        const latest = stored();
        const localIndex = latest.findIndex(row => row && canonical(row.url) === canonical(url));
        if (localIndex >= 0) latest[localIndex] = {...latest[localIndex],remoteId:submitted.id,status:'pending',badge:'بانتظار مراجعة المشرف'};
        localStorage.setItem(KEY,JSON.stringify(latest));
        await refreshRemote();
        ++photoVersion; photo = ''; preview.hidden = true; preview.removeAttribute('src'); form.reset(); form.hidden = true;
        save.disabled = false; save.textContent = 'إرسال للمراجعة';
        photoStatus.textContent = 'اختر صورة لديك، حتى 8 ميغابايت.';
        add.setAttribute('aria-expanded','false'); search.value = ''; setFilter('all');
        status.textContent = 'تم إرسال الاقتراح إلى المشرف. ستظل النسخة المحلية محفوظة حتى المراجعة.';
      } catch (error) {
        save.disabled = false; save.textContent = 'إعادة الإرسال';
        status.textContent = (error?.message || 'تعذر إرسال الاقتراح الآن.') + ' احتفظنا بالمسودة على هذا الجهاز.';
      }
    };
    panel.append(close,title,intro,search,filters,count,list,add,form,status);
    dialog.append(panel); document.body.append(dialog);
  }
  function open(goHome = false) {
    create();
    if (goHome && typeof window.switchTab === 'function') window.switchTab('home');
    if (dialog.open) return;
    search.value = ''; form.hidden = true; add.setAttribute('aria-expanded','false');
    setFilter('all'); status.textContent = '';
    dialog.showModal(); dialog.scrollTop = 0;
    void refreshRemote();
  }
  function init() {
    const header = $('hubaishFacebookHeader');
    if (header) {
      const headerLabels = {
        ar:'وسائل التواصل وصفحات حُبيش',
        en:'Social & Hubaish Pages',
        tr:'Hubaish sosyal medya ve sayfaları',
        fr:'Réseaux sociaux et pages de Hubaish'
      };
      const updateHeaderLabel = () => {
        const lang = String(document.documentElement.lang || 'ar').toLowerCase().split('-')[0];
        const label = headerLabels[lang] || headerLabels.ar;
        header.setAttribute('aria-label',label); header.title = label;
      };
      header.replaceChildren(mediaIcon('megaphone'));
      header.setAttribute('aria-haspopup','dialog');
      header.setAttribute('aria-controls','hubaishMediaDirectory');
      updateHeaderLabel();
      window.addEventListener('hubaish:languagechange',updateHeaderLabel);
      header.addEventListener('click', event => { event.preventDefault(); open(true); });
    }
    const social = $('socialLinksList');
    if (social && !$('hubaishMediaDirectoryOpen')) {
      const button = el('button','hubaish-gold-action','صفحات وإعلاميو حُبيش');
      button.id = 'hubaishMediaDirectoryOpen'; button.type = 'button'; button.onclick = () => open(); social.before(button);
    }
  }
  window.HubaishMediaDirectory = {open};
  window.addEventListener('hubaish:live-content-updated', () => {
    if (dialog?.open) render();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();