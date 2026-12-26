(() => {
  'use strict';
  const splash = document.getElementById('appSplash');
  if (!splash) return;
  const stage = splash.querySelector('.hudhud-v15-stage');
  const logo = splash.querySelector('.hudhud-v15-logo');
  if (!stage || !logo || stage.dataset.hudhudV15Ready === '1') return;
  stage.dataset.hudhudV15Ready = '1';
  splash.classList.add('hudhud-v15-splash');

const M={"d0": [0, 0, 62, 57, 336, 383, 25, 23], "d1": [66, 0, 68, 57, 289, 383, 27, 23], "d2": [138, 0, 68, 57, 260, 383, 27, 23], "d3": [210, 0, 65, 48, 211, 268, 26, 19], "d4": [279, 0, 63, 48, 186, 268, 25, 19], "d5": [346, 0, 60, 45, 201, 250, 24, 18], "d6": [410, 0, 63, 113, 313, 315, 25, 45], "d7": [477, 0, 60, 113, 265, 315, 24, 45], "d8": [541, 0, 37, 113, 226, 315, 15, 45], "d9": [582, 0, 37, 113, 188, 315, 15, 45], "d10": [623, 0, 128, 103, 112, 294, 51, 41], "d11": [755, 0, 316, 110, 50, 378, 126, 44], "d12": [1075, 0, 76, 85, 99, 344, 30, 34], "d13": [1155, 0, 90, 419, 76, 166, 36, 167], "d14": [1249, 0, 55, 55, 89, 75, 22, 22], "d15": [1308, 0, 51, 178, 52, 63, 20, 71], "d16": [1363, 0, 148, 93, 68, 97, 59, 37], "l0": [0, 423, 244, 229, 351, 290, 97, 91], "l1": [248, 423, 123, 229, 302, 290, 49, 91], "l2": [375, 423, 120, 229, 254, 290, 48, 91], "l3": [499, 423, 100, 229, 214, 290, 40, 91], "l4": [603, 423, 128, 229, 163, 290, 51, 91], "l5": [735, 423, 314, 627, 38, 128, 125, 250], "b0": [1053, 423, 66, 67, 129.98405103668262, 108.45295055821371, 26.31578947368422, 26.714513556618826], "b1": [1123, 423, 45, 65, 218.50079744816586, 127.19298245614036, 17.942583732057443, 25.9170653907496], "b2": [1172, 423, 49, 86, 148.72408293460924, 128.3891547049442, 19.53748006379587, 34.290271132376375], "b3": [1225, 423, 60, 59, 186.60287081339712, 134.37001594896333, 23.923444976076553, 23.524720893141932], "b4": [1289, 423, 16, 32, 257.57575757575756, 142.3444976076555, 6.379585326953759, 12.75917065390749], "b5": [1309, 423, 24, 33, 277.511961722488, 142.7432216905901, 9.56937799043061, 13.15789473684211], "b6": [1337, 423, 37, 57, 174.64114832535884, 154.3062200956938, 14.752791068580564, 22.72727272727272], "b7": [1378, 423, 20, 38, 224.0829346092504, 159.0909090909091, 7.974481658692184, 15.151515151515156], "b8": [1402, 423, 36, 40, 245.6140350877193, 160.28708133971293, 14.354066985645943, 15.948963317384369], "b9": [1442, 423, 41, 60, 199.36204146730464, 172.6475279106858, 16.34768740031896, 23.923444976076553], "b10": [1487, 423, 42, 56, 173.84370015948963, 188.19776714513557, 16.74641148325358, 22.3285486443381], "b11": [0, 1054, 24, 36, 202.9505582137161, 201.35566188197768, 9.56937799043061, 14.354066985645915], "b12": [28, 1054, 52, 56, 213.31738437001596, 212.12121212121212, 20.733652312599673, 22.328548644338127], "b13": [84, 1054, 27, 36, 177.83094098883572, 213.31738437001596, 10.765550239234443, 14.354066985645915], "b14": [115, 1054, 43, 79, 231.65869218500796, 228.0701754385965, 17.145135566188202, 31.499202551834117], "b15": [162, 1054, 22, 33, 220.49441786283893, 238.83572567783094, 8.771929824561397, 13.15789473684211], "lead": [188, 1054, 264, 264], "f0": [456, 1054, 240, 222], "f1": [700, 1054, 240, 222], "f2": [944, 1054, 240, 222], "f3": [1188, 1054, 240, 222], "f4": [0, 1322, 240, 222], "f5": [244, 1322, 240, 222], "f6": [488, 1322, 240, 222], "star": [732, 1322, 96, 96]};
function scene(t,put){
 const pi=Math.PI, sn=Math.sin,cs=Math.cos,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>.5-.5*cs(pi*cl(x)),mix=(a,b,u)=>a+(b-a)*u;
 function sprite(k,x,y,s=1,v=1){const [,,,h,,,w0,h0]=M[k],w=(w0||M[k][2])*s,H=(h0||h)*s*v;put(k,x-w/2,y-H/2,w,H)}
 const jobs=[['l0',0,1.4],['l1',1.35,2.55],['l2',2.5,3.72],['l3',3.68,4.82],['l4',3.85,4.99],['l5',4.75,6.24]];
 const errands=[1.53,2.62,2.95,4.24,4.49,4.75,2.21,3.46,4.08,4.57,5.95,6.25,6.05,5.85,6.53,6.12,6.33];
 const helpers={},glow=[];let lead;
 function carry(k,a,b,i){
 if(t<a)return;
 const [,,,,x,y,w,h]=M[k],u=ease((t-a)/(b-a)),big=i<0;
 const dx=big?(k==='l5'?65:127):((i%2?1:-1)*95),dy=big?(k==="l5"?-41:-196):-Math.min(95,y-35);
 const X=x+w/2+dx*(1-u),Y=y+h/2+dy*(1-u)-sn(pi*u)*20;
 const s=big?(.69+.31*u)*ease((t-a)/.33):(.54+.46*u)*ease((t-a)/.18);
 sprite(k,X,Y,s);
 if(t<=b){
 if(big&&k!=='l4'){
 const last={l1:[399,257],l2:[326,257],l3:[278,257],l5:[230,257]}[k];
 const r=ease((t-a)/.43);
 lead=last?[mix(last[0],X,r),mix(last[1],Math.max(72,Y-h*s/2-33),r)-sn(pi*r)*39,82]:[X,Y-h*s/2-33,82];
 }
 else if(!big)helpers[i%16]=[X,Y-h*s/2-14]
 }
 if(t>b&&t<b+.48)glow.push([X+w*.28,y+7,36*sn(pi*(t-b)/.48)])
 }
 jobs.forEach(([k,a,b])=>carry(k,a,b,-1));
 errands.forEach((a,i)=>carry('d'+i,a,a+.79,i));
 const spin=cl((t-7.38)/1.85),salute=ease((t-9.18)/.78),home=ease((t-12.42)/1.18);
 for(let i=0;i<16;i++){
 const k='b'+i,[,,,,x,y,w,h]=M[k],a=i*pi/8;
 const angle=a+2*pi*ease(spin),e=ease((t-.025*i)/.85);
 let X=mix(-25,246+141*cs(angle)+49,e),Y=mix(75+i*9,148+81*sn(angle)+sn(t*4+i)*7,e);
 const task=errands[i],q=ease((t-task+.4)/.4)*(1-ease((t-task-.79)/.46));
 if(q>0){const [,,,,l,top,W,H]=M['d'+i],p=ease((t-task)/.79);
 X=mix(X,l+W/2+(i%2?95:-95)*(1-p),q);Y=mix(Y,top-14-Math.min(95,top-35)*(1-p)-20*sn(pi*p),q)}
 if(helpers[i]) [X,Y]=helpers[i];
 const side=i%2?1:-1,j=Math.floor(i/2);
 X=mix(X,298+side*(99+25*(j%3)),salute);Y=mix(Y,97+j*21+6*sn(7*t),salute);
 X=mix(X,x+w/2,home);Y=mix(Y,y+h/2,home);
 const size=mix(24+4*sn(i),w,home);
 sprite(k,X,Y,size/w,mix(.72+.28*sn(21*t+i),1,home))
 }
 for(const [X,Y,r] of glow) sprite('star',X,Y,r/96)
 if(t<6.24&&lead)sprite('lead',...lead.slice(0,2),lead[2]/264);
 else if(t<9.48){
 const p=ease((t-6.24)/1.14),a=pi+2*pi*ease(spin);
 const q=ease((t-8.76)/.72);
 sprite('lead',mix(mix(102,292+128*cs(a),p),298,q),mix(mix(98,150+75*sn(a),p),151,q),mix(82,117,q)/264)
 }else if(t<12.92){
 const u=cl((t-9.6)/2.65),angle=Math.round(6*sn(pi*Math.min(1,u*4)/2)*sn(pi*Math.min(1,(1-u)*4)/2)*(.8-.2*cs(6*pi*u)));
 sprite('f'+angle,mix(298,416,home),mix(155,249,home),mix(.85,.47,home))
 }else sprite('lead',mix(298,416,home),mix(155,249,home),.39)
}

  const canvas = document.createElement('canvas');
  canvas.className = 'hudhud-v15-animation';
  canvas.width = 800;
  canvas.height = 800;
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  const context = canvas.getContext('2d', { alpha: true });
  if (context) context.scale(1.6, 1.6);
  const atlas = new Image();
  atlas.decoding = 'async';
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const sceneDuration = 6.0;
  const sceneTimeScale = 13.63 / sceneDuration;
  const frameInterval = 1000 / 30;
  let frame = 0;
  let started = 0;
  let lastPaintAt = 0;
  let disposed = false;
  let revealStarted = false;
  let sceneFinalized = false;
  let atlasWaitTimer = 0;
  let sceneWatchdogTimer = 0;
  let finalizeTimer = 0;
  function publishFinalized(imageFailed = false) {
    if (sceneFinalized || disposed) return;
    sceneFinalized = true;
    stage.dataset.hudhudFinalized = '1';
    stage.dataset.hudhudImageFailed = String(Boolean(imageFailed));
    document.dispatchEvent(new CustomEvent('hubaish:hudhud-finalized', {
      detail: { imageFailed: Boolean(imageFailed) }
    }));
  }
  function revealLogo(imageFailed = false) {
    if (revealStarted || sceneFinalized) return;
    revealStarted = true;
    if (atlasWaitTimer) window.clearTimeout(atlasWaitTimer);
    if (sceneWatchdogTimer) window.clearTimeout(sceneWatchdogTimer);
    atlasWaitTimer = 0;
    sceneWatchdogTimer = 0;
    canvas.classList.add('is-fading');
    logo.classList.add('is-visible');
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    finalizeTimer = window.setTimeout(() => publishFinalized(imageFailed), reducedMotion ? 0 : 720);
  }
  // Keep the original logo hidden under the hoopoe scene, then crossfade at the finale.
  function paint(now) {
    if (disposed || revealStarted || !context) return;
    const elapsed = Math.max(0, (now - started) / 1000);
    if (elapsed >= sceneDuration) {
      revealLogo();
      return;
    }
    if (now - lastPaintAt >= frameInterval) {
      lastPaintAt = now;
      try {
        context.clearRect(0, 0, 500, 500);
        if (atlas.complete && atlas.naturalWidth) {
          scene(elapsed * sceneTimeScale, (key, x, y, width, height) => {
            const sprite = M[key];
            if (sprite) context.drawImage(atlas, ...sprite.slice(0, 4), x, y, width, height);
          });
        }
      } catch (error) {
        console.error('[HubaishSplash] Hoopoe scene rendering failed; showing the original static logo.', error);
        revealLogo(true);
        return;
      }
    }
    frame = requestAnimationFrame(paint);
  }
  const startScene = () => {
    if (disposed || revealStarted || reducedMotion || !context || !atlas.naturalWidth) return;
    if (atlasWaitTimer) window.clearTimeout(atlasWaitTimer);
    atlasWaitTimer = 0;
    started = performance.now();
    lastPaintAt = 0;
    sceneWatchdogTimer = window.setTimeout(() => {
      if (disposed || revealStarted) return;
      console.error('[HubaishSplash] Hoopoe animation exceeded its 9.5-second render budget; showing the original static logo.');
      revealLogo();
    }, 9500);
    frame = requestAnimationFrame(paint);
  };
  if (reducedMotion || !context) {
    revealLogo(false);
  } else {
    atlas.onload = startScene;
    atlas.onerror = () => revealLogo(true);
    atlasWaitTimer = window.setTimeout(() => {
      console.error('[HubaishSplash] Hoopoe atlas did not load within 7 seconds; showing the original static logo.');
      revealLogo(true);
    }, 7000);
    atlas.src = './assets/images/hudhud-v15-atlas.png';
    if (atlas.complete) {
      if (atlas.naturalWidth) startScene();
      else revealLogo(true);
    }
  }
  const language = () => {
    const code = String(document.documentElement.lang || 'ar').toLowerCase().split('-')[0];
    return ({ ar: 'AR', en: 'EN', tr: 'TR', fr: 'FR' })[code] || 'AR';
  };
  const phrases = {
    AR: { normal: ['اكتشف تاريخ حبيش ومعالمها وحكايات أهلها'], friday: ['جمعة مباركة من حبيش', 'في كل جمعة لنا من حبيش سلام'], ramadan: ['رمضان مبارك', 'نسأل الله لكم شهراً مليئاً بالخير'], fitr: ['عيد فطر مبارك', 'كل عام وأنتم بخير'], adha: ['أضحى مبارك', 'أعاده الله عليكم بالخير'] },
    EN: { normal: ['Explore Hubaish heritage and local stories'], friday: ['Blessed Friday from Hubaish', 'Warm wishes from Hubaish'], ramadan: ['Ramadan Mubarak', 'Wishing you a month of peace'], fitr: ['Eid Mubarak', 'Wishing you a joyful Eid'], adha: ['Eid al-Adha Mubarak', 'Wishing you peace and goodness'] },
    TR: { normal: ['Hubaish’in tarihini ve hikâyelerini keşfedin'], friday: ['Hayırlı cumalar', 'Hubaish’ten selamlar'], ramadan: ['Ramazan mübarek', 'Huzur dolu bir ay dileriz'], fitr: ['Ramazan Bayramınız kutlu olsun', 'Mutlu bayramlar'], adha: ['Kurban Bayramınız kutlu olsun', 'Bayramınız mübarek olsun'] },
    FR: { normal: ['Découvrez le patrimoine et les récits de Hubaish'], friday: ['Bon vendredi depuis Hubaish', 'Nos salutations depuis Hubaish'], ramadan: ['Bon ramadan', 'Nous vous souhaitons un mois paisible'], fitr: ['Bonne fête de l’Aïd', 'Très belle fête à vous'], adha: ['Bonne fête de l’Aïd al-Adha', 'Tous nos vœux de paix'] }
  };
  const greeting = document.getElementById('welcomeGreeting');
  let phraseIndex = 0;
  let phraseTimer = 0;
  function currentOccasion() { try { return window.HubaishHudHud?.getOccasion?.(new Date()) || 'normal'; } catch { return 'normal'; } }
  function refreshPhrase() {
    if (!greeting) return;
    const choices = phrases[language()]?.[currentOccasion()] || phrases[language()].normal;
    greeting.textContent = choices[phraseIndex % choices.length];
    phraseIndex += 1;
  }
  function startPhrases() { refreshPhrase(); phraseTimer = window.setInterval(refreshPhrase, 4200); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startPhrases, { once: true });
  else startPhrases();
  const languageObserver = new MutationObserver(() => { phraseIndex = 0; refreshPhrase(); });
  languageObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  const audioButton = document.getElementById('welcomeAudioToggle');
  const audioLabels = {
    AR: { play: 'إعادة تشغيل صوت الترحيب', stop: 'كتم صوت الترحيب' },
    EN: { play: 'Play welcome audio', stop: 'Mute welcome audio' },
    TR: { play: 'Karşılama sesini yeniden oynat', stop: 'Karşılama sesini kapat' },
    FR: { play: 'Relancer l’accueil audio', stop: 'Couper le son d’accueil' }
  };
  const setAudioState = playing => {
    if (!audioButton) return;
    const text = audioLabels[language()][playing ? 'stop' : 'play'];
    audioButton.setAttribute('aria-pressed', String(Boolean(playing)));
    audioButton.setAttribute('aria-label', text);
    audioButton.title = text;
    audioButton.classList.toggle('is-speaking', Boolean(playing));
  };
  if (audioButton) {
    audioButton.addEventListener('click', () => {
      const core = window.HubaishHudHud;
      if (!core) { setAudioState(false); return; }
      if (audioButton.getAttribute('aria-pressed') === 'true') {
        core.stopSpeech?.();
        setAudioState(false);
        return;
      }
      setAudioState(true);
      const playback = core.playWelcomeAudio?.(audioButton);
      if (playback && typeof playback.then === 'function') {
        playback.then(played => { if (!played) setAudioState(false); }).catch(() => setAudioState(false));
      } else if (!playback) {
        setAudioState(false);
      }
    });
    setAudioState(false);
  }
  let autoAudioWaits = 0;
  let autoAudioTimer = 0;
  let welcomeAudioAutoPlayed = false;
  const autoWelcomeAudio = () => {
    if (!audioButton || disposed || document.hidden || welcomeAudioAutoPlayed) return;
    const core = window.HubaishHudHud;
    if (!core?.playWelcomeAudio) {
      if (autoAudioWaits++ < 40) window.setTimeout(autoWelcomeAudio, 150);
      return;
    }
    if (!core.isWelcomeAudioEnabled?.()) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      autoAudioTimer = window.setTimeout(() => {
        autoAudioTimer = 0;
        if (!splash.isConnected || disposed || document.hidden || welcomeAudioAutoPlayed || !core.isWelcomeAudioEnabled?.()) return;
        welcomeAudioAutoPlayed = true;
        setAudioState(true);
        const playback = core.playWelcomeAudio(audioButton);
        if (playback && typeof playback.then === 'function') {
          playback.then(played => { if (!played) setAudioState(false); }).catch(() => setAudioState(false));
        } else if (!playback) {
          setAudioState(false);
        }
      }, 400);
    }));
  };
  if (document.readyState === 'loading' || document.readyState === 'interactive') {
    document.addEventListener('DOMContentLoaded', autoWelcomeAudio, { once: true });
  } else {
    autoWelcomeAudio();
  }
  const stopPlayback = () => {
    disposed = true;
    if (autoAudioTimer) window.clearTimeout(autoAudioTimer);
    if (atlasWaitTimer) window.clearTimeout(atlasWaitTimer);
    if (finalizeTimer) window.clearTimeout(finalizeTimer);
    autoAudioTimer = 0;
    atlasWaitTimer = 0;
    finalizeTimer = 0;
    window.clearInterval(phraseTimer);
    languageObserver.disconnect();
    if (frame) cancelAnimationFrame(frame);
  };
  document.addEventListener('hubaish:splashhidden', stopPlayback, { once: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !disposed) {
      if (autoAudioTimer) window.clearTimeout(autoAudioTimer);
      autoAudioTimer = 0;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      window.HubaishHudHud?.stopSpeech?.();
      if (audioButton) setAudioState(false);
    }
  });
})();
