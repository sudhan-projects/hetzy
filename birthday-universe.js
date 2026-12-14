/* BIRTHDAY UNIVERSE — cinematic 3D star experience.
   Isolated from the main site and Tiny Us game. */
const universeSection = document.getElementById("birthday-universe");
const universeMount = document.getElementById("universeCanvas");
if (universeSection && universeMount) {
  const stars = [
    { name: "SOLARA", theme: "Your Smile", color: "#f6c34d", message: "Keep smiling forever, my little star. Just like this star, may your smile always shine bright and light up even the darkest days. Eppome sirichitte iru, Shiji kuttyy! 😭🫶🏻" },
    { name: "CELESTIA", theme: "Your Eyes", color: "#a9d9ff", message: "Your eyes hold such pure kindness and positivity. Just like this beautiful star, your eyes have a light of their own. Never lose that beautiful sparkle. ❤️‍🩹" },
    { name: "ROSÉA", theme: "Your Beauty", color: "#f58fc9", message: "You are literally the definition of gorgeous! Just like this star, you have a beauty that is impossible not to notice. Nee indha star maari azhagu maahh! 🫂" },
    { name: "AURELIA", theme: "Your Caring", color: "#ff9b5d", message: "You care like a mother, and honestly, that's one of the most beautiful things about you. Your caring nature shines just like this star. It's something truly special. 😭💎🤌🏻✨" },
    { name: "LYRA", theme: "Your Kindness", color: "#65d9cf", message: "You are genuinely one of the kindest people I've ever met. Your kindness makes the world a little softer and brighter, just like this beautiful star. 👾" },
    { name: "VESPERA", theme: "Your Personality", color: "#b89aff", message: "Your personality has a warmth that can melt even the coldest, hardest hearts. Never stop being the wonderful, one-of-a-kind person you are. 🩷😩" },
    { name: "LUMIÈRE", theme: "Your Strength", color: "#e4e8f4", message: "Even beneath the heaviest crowns, you carry yourself with such grace and strength. Just like this star, you have your own way of shining through everything. Shiji maah! 🥺🤌🏻" },
    { name: "VERDIA", theme: "Your Dreams", color: "#74d89a", message: "Your dreams are bigger than the cosmos and as beautiful as everything within it. They hold a kind of magic that words could never fully describe. Keep believing in them, because I genuinely hope every single one comes true. You're going to shine brighter than this star. 😭🫂❤️‍🩹" },
    { name: "INFINITY", theme: "Your Friendship", color: "#e9a5b9", message: "We're not strangers anymore! And honestly, you're very lucky to have me as your friend 😹. Our friendship is still growing, and I know it's going to reach a whole new level someday. Just like this galaxy, may our friendship keep shining brighter and brighter! 🌌💫" },
    { name: "ETERNIA", theme: "Your Special Place", color: "#f2b7d7", message: "And finally, this star carries all my love and birthday wishes for you. I wish you a lifetime filled with happiness, love and beautiful moments. I promise to care for you and cherish this friendship for as long as I live. Love you so much, Hetzyy kuttyyy. You're my little universe! 😭🫂💎🫶🏻🩷" }
  ];

  const $ = id => document.getElementById(id);
  const ui = {
    count: $("universeCount"), progress: $("universeProgress"), index: $("universeStarIndex"),
    name: $("universeStarName"), theme: $("universeStarTheme"), message: $("universeMessage"),
    kicker: $("universeMessageKicker"), prev: $("universePrev"), next: $("universeNext"),
    tip: $("universeTip"), wrap: $("universeCanvasWrap"), panel: document.querySelector(".universe-message-panel")
  };

  const palettes = [
    ["#fff6c7", "#ffb52e", "#a63b13"], ["#f4fcff", "#8bd8ff", "#174d9a"],
    ["#fff1f8", "#ff8bc7", "#8c1e62"], ["#fff1c7", "#ff8a42", "#8e2917"],
    ["#e8fff8", "#56d8ca", "#075b65"], ["#f7edff", "#aa86ff", "#48228e"],
    ["#ffffff", "#d7e6ff", "#596b91"], ["#f0ffe9", "#76e69a", "#155b37"],
    ["#fff0f5", "#ee9db9", "#873d68"], ["#fff1fb", "#ff9bd9", "#7b286e"]
  ];

  let THREE, renderer, scene, camera, starfield, activeIndex = 0;
  let currentStar = null, transition = null, resizeObserver = null;
  let dragging = false, pointerX = 0, pointerY = 0, lastFrame = 0, ready = false;
  const clockStart = performance.now();


  // BIRTHDAY UNIVERSE BACKGROUND MUSIC
  const universeAudio = new Audio("https://raw.githubusercontent.com/sudhan-projects/hetzy/8c396abc452e496f8c81d626300c793fd2d8797c/assets/The%20First%20Warmth.mp3");

  universeAudio.loop = true;
  universeAudio.preload = "auto";
  universeAudio.volume = 1;
  universeAudio.muted = true;
  universeAudio.addEventListener("error", () => {
    console.error("Birthday Universe MP3 failed to load:", universeAudio.error);
  });

  let musicFadeFrame = null;
  let musicRequested = false;
  let universeAudioContext = null;
  let universeMusicGain = null;
  let universeMusicSource = null;

  function prepareUniverseAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    try {
      if (!universeAudioContext) {
        universeAudioContext = new AudioContextClass();
        universeMusicGain = universeAudioContext.createGain();
        universeMusicGain.gain.value = 0;
        universeMusicSource = universeAudioContext.createMediaElementSource(universeAudio);
        universeMusicSource.connect(universeMusicGain);
        universeMusicGain.connect(universeAudioContext.destination);
      }
      return true;
    } catch (error) {
      console.warn("Birthday Universe Web Audio setup unavailable; using HTML audio:", error);
      universeAudioContext = null;
      universeMusicGain = null;
      universeMusicSource = null;
      return false;
    }
  }

  function getUniverseMusicLevel() {
    return universeMusicGain
      ? universeMusicGain.gain.value
      : universeAudio.volume;
  }

  function setUniverseMusicLevel(level) {
    if (universeMusicGain) {
      universeMusicGain.gain.value = level;
    } else {
      universeAudio.volume = level;
    }
  }

  function fadeUniverseMusic(targetVolume, duration, onComplete) {
    if (musicFadeFrame !== null) {
      cancelAnimationFrame(musicFadeFrame);
      musicFadeFrame = null;
    }

    const startVolume = getUniverseMusicLevel();
    const startTime = performance.now();

    function fade(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      setUniverseMusicLevel(
        startVolume + (targetVolume - startVolume) * progress
      );

      if (progress < 1) {
        musicFadeFrame = requestAnimationFrame(fade);
      } else {
        musicFadeFrame = null;
        if (onComplete) onComplete();
      }
    }

    musicFadeFrame = requestAnimationFrame(fade);
  }

  function startUniverseMusic() {
    musicRequested = true;

    // Stop the homepage soundtrack before starting this card's soundtrack.
    if (typeof window.stopBirthdayHomeMusicNow === "function") {
      window.stopBirthdayHomeMusicNow();
    }

    if (musicFadeFrame !== null) {
      cancelAnimationFrame(musicFadeFrame);
      musicFadeFrame = null;
    }

    universeAudio.pause();
    try { universeAudio.currentTime = 0; } catch (_) {}

    // Keep the media element audible; Web Audio controls the fade on mobile.
    universeAudio.volume = 1;
    universeAudio.muted = false;

    // Both calls are made directly in the card's tap gesture to unlock
    // playback and Web Audio on mobile browsers.
    const hasWebAudio = prepareUniverseAudioContext();
    const contextReady = hasWebAudio
      ? universeAudioContext.resume()
      : Promise.resolve();

    const playback = universeAudio.play();

    Promise.all([contextReady, playback])
      .then(() => {
        if (musicRequested) {
          fadeUniverseMusic(0.65, 1000);
        } else {
          universeAudio.pause();
          universeAudio.muted = true;
        }
      })
      .catch(error => {
        console.error("Universe music could not play from the card click:", error);
      });
  }

  function stopUniverseMusic() {
    musicRequested = false;

    fadeUniverseMusic(0, 2000, () => {
      universeAudio.pause();
      universeAudio.muted = true;
      universeAudio.volume = 1;
      universeAudio.currentTime = 0;
    });
  }

  // Start music only when Birthday Universe is opened.
  const universeCardButton =
    document.querySelector('[data-open="birthday-universe"]');

  if (universeCardButton) {
    universeCardButton.addEventListener("click", startUniverseMusic);
  }

  // Fade out and stop music when leaving Birthday Universe.
  const universeBackButton =
    document.querySelector(".universe-back");

  if (universeBackButton) {
    universeBackButton.addEventListener("click", stopUniverseMusic);
  }

  function updateMessage(index) {
    const item = stars[index];
    ui.count.textContent = `STAR ${String(index + 1).padStart(2, "0")} / 10`;
    ui.progress.style.width = `${(index + 1) * 10}%`;
    ui.index.textContent = String(index + 1).padStart(2, "0");
    ui.name.textContent = item.name;
    ui.theme.textContent = item.theme;
    ui.message.textContent = item.message;
    ui.prev.disabled = index === 0;
    ui.next.innerHTML = index === stars.length - 1 ? 'Replay universe <span>↻</span>' : 'Next star <span>→</span>';
    ui.kicker.textContent = index === stars.length - 1 ? "THE LAST STAR, WITH ALL MY LOVE" : "A LITTLE THING ABOUT YOU";
    ui.tip.textContent = index === stars.length - 1 ? "You made it to the heart of this little universe. Happy birthday, Hetzyy! ♡" : "Drag the star to turn it. Let the universe move around you.";
  }

  function disposeStar(group) {
    if (!group) return;
    scene.remove(group);
    group.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach(mat => { if (mat.map) mat.map.dispose(); mat.dispose(); });
      }
    });
  }

  const vertexShader = `
    varying vec3 vNormalW;
    varying vec3 vViewPosition;
    varying vec3 vObjectPosition;
    void main(){
      vObjectPosition = position;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vViewPosition = -mvPosition.xyz;
      vNormalW = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * mvPosition;
    }
  `;

  const fragmentShader = `
    uniform float uTime;
    uniform vec3 uHot;
    uniform vec3 uMid;
    uniform vec3 uDeep;
    varying vec3 vNormalW;
    varying vec3 vViewPosition;
    varying vec3 vObjectPosition;
    float hash31(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453123); }
    float noise3(vec3 x){
      vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
      return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z);
    }
    float fbm(vec3 p){
      float v=0.0, a=0.52;
      for(int i=0;i<5;i++){ v += a*noise3(p); p*=2.03; a*=0.49; }
      return v;
    }
    void main(){
      vec3 p = normalize(vObjectPosition);
      float slow = uTime * 0.035;
      float clouds = fbm(p*7.0 + vec3(slow,0.0,slow*0.7));
      float detail = fbm(p*25.0 - vec3(0.0,slow*1.7,slow));
      float grain = noise3(p*95.0 + slow*3.0);
      float bands = sin((p.y + clouds*0.28 + detail*0.08)*37.0 + clouds*5.0);
      float plasma = smoothstep(0.22,0.83, clouds*0.72 + detail*0.26 + bands*0.035);
      float hotSpots = smoothstep(0.69,0.91, fbm(p*13.0 + vec3(2.0,slow,1.0)));
      vec3 base = mix(uDeep,uMid,smoothstep(0.12,0.78,clouds));
      base = mix(base,uHot,plasma*0.72 + hotSpots*0.25);
      base *= 0.82 + detail*0.48 + grain*0.12;
      float facing = max(dot(normalize(vNormalW), normalize(vViewPosition)),0.0);
      float limb = pow(facing,0.42);
      float edge = pow(1.0-facing,2.3);
      vec3 color = base * (0.35 + limb*0.95);
      color += uHot * edge * 0.72;
      color += uHot * hotSpots * 0.22;
      gl_FragColor = vec4(color,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;

  function makeGlowTexture() {
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d");
    const g = ctx.createRadialGradient(128,128,3,128,128,126);
    g.addColorStop(0,"rgba(255,255,255,.95)"); g.addColorStop(.12,"rgba(255,245,255,.64)");
    g.addColorStop(.32,"rgba(255,190,235,.23)"); g.addColorStop(.68,"rgba(190,125,255,.07)"); g.addColorStop(1,"rgba(100,70,180,0)");
    ctx.fillStyle=g; ctx.fillRect(0,0,256,256);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
  }

  function makeStarfield() {
    const positions = [], sizes = [], colors = [];
    let seed = 41729; const rand = () => { seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
    for(let i=0;i<2100;i++){
      const r=7+rand()*24, theta=rand()*Math.PI*2, y=(rand()-.5)*2;
      const ring=Math.sqrt(1-y*y);
      positions.push(Math.cos(theta)*ring*r,y*r,Math.sin(theta)*ring*r);
      sizes.push(.45+rand()*1.8);
      const tint=rand(); colors.push(0.72+tint*.28,0.72+tint*.2,0.86+rand()*.14);
    }
    const geo=new THREE.BufferGeometry(); geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute("aSize",new THREE.Float32BufferAttribute(sizes,1)); geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    const mat=new THREE.PointsMaterial({size:.035,vertexColors:true,transparent:true,opacity:.85,depthWrite:false,sizeAttenuation:true});
    return new THREE.Points(geo,mat);
  }

  function createStar(index, startX = 0) {
    const group = new THREE.Group();
    const radius = 0.77 + index * 0.047;
    const [hot, mid, deep] = palettes[index].map(c => new THREE.Color(c));
    const surface = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 112, 88),
      new THREE.ShaderMaterial({
        uniforms:{uTime:{value:0},uHot:{value:hot},uMid:{value:mid},uDeep:{value:deep}},
        vertexShader, fragmentShader
      })
    );
    surface.rotation.set(.3,.4,-.18); group.add(surface);

    const glowMap = makeGlowTexture();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap,color:hot,transparent:true,opacity:.82,blending:THREE.AdditiveBlending,depthWrite:false}));
    glow.scale.set(radius*5.1,radius*5.1,1); group.add(glow);
    const corona = new THREE.Mesh(
      new THREE.SphereGeometry(radius*1.11,64,48),
      new THREE.MeshBasicMaterial({color:mid,transparent:true,opacity:.13,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false})
    ); group.add(corona);
    const innerCorona = new THREE.Mesh(
      new THREE.SphereGeometry(radius*1.035,64,48),
      new THREE.MeshBasicMaterial({color:hot,transparent:true,opacity:.09,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false})
    ); group.add(innerCorona);

    // Delicate radial flare: restrained enough to keep the star spherical, not cartoon-like.
    const flareMat = new THREE.SpriteMaterial({map:glowMap,color:hot,transparent:true,opacity:.25,blending:THREE.AdditiveBlending,depthWrite:false});
    const flare = new THREE.Sprite(flareMat); flare.scale.set(radius*7.8,radius*1.05,1); flare.material.rotation=.45; group.add(flare);
    group.position.x = startX;
    group.userData = {surface, corona, innerCorona, glow, radius, index, idleRotation:.12 + index*.006};
    scene.add(group);
    return group;
  }

  function resize() {
    if(!renderer || !camera) return;
    const w=Math.max(1,universeMount.clientWidth), h=Math.max(1,universeMount.clientHeight);
    renderer.setSize(w,h,false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    camera.aspect=w/h; camera.updateProjectionMatrix();
  }

  function changeStar(nextIndex) {
    const target=(nextIndex+stars.length)%stars.length;
    if(target===activeIndex && currentStar) return;
    activeIndex=target; updateMessage(activeIndex);
    ui.panel.classList.remove("message-arrive"); void ui.panel.offsetWidth; ui.panel.classList.add("message-arrive");
    if(!ready) return;
    if(transition) { disposeStar(transition.old); disposeStar(transition.incoming); transition=null; }
    const old=currentStar;
    const incoming=createStar(activeIndex, 4.6);
    incoming.scale.setScalar(.52);
    currentStar=incoming;
    transition={old,incoming,start:performance.now(),duration:1050};
    ui.wrap.dataset.shift = activeIndex;
    ui.wrap.classList.toggle("universe-final",activeIndex===9);
  }

  ui.prev.addEventListener("click",()=>changeStar(activeIndex-1));
  ui.next.addEventListener("click",()=>changeStar(activeIndex===9?0:activeIndex+1));

  async function initialise() {
    updateMessage(0);
    try {
      const THREE_MODULE=await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
      THREE=THREE_MODULE;
      scene=new THREE.Scene();
      camera=new THREE.PerspectiveCamera(38,1,.1,100); camera.position.set(0,0,4.8);
      renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"high-performance"});
      renderer.setClearColor(0x000000,0); renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12;
      universeMount.appendChild(renderer.domElement);
      scene.add(new THREE.AmbientLight(0xffffff,.22));
      const key=new THREE.DirectionalLight(0xffe8f5,1.35); key.position.set(-3,4,5); scene.add(key);
      starfield=makeStarfield(); scene.add(starfield);
      currentStar=createStar(0,0); ready=true; resize();
      if(window.ResizeObserver){resizeObserver=new ResizeObserver(resize);resizeObserver.observe(universeMount);}
      window.addEventListener("resize",resize);

      const canvas=renderer.domElement;
      canvas.addEventListener("pointerdown",e=>{dragging=true;pointerX=e.clientX;pointerY=e.clientY;canvas.setPointerCapture?.(e.pointerId);});
      canvas.addEventListener("pointermove",e=>{
        const dx=e.clientX-pointerX,dy=e.clientY-pointerY;
        if(dragging && currentStar && !transition){currentStar.rotation.y+=dx*.008;currentStar.rotation.x+=dy*.008;}
        pointerX=e.clientX;pointerY=e.clientY;
      });
      const stop=()=>{dragging=false;};
      canvas.addEventListener("pointerup",stop);canvas.addEventListener("pointercancel",stop);canvas.addEventListener("lostpointercapture",stop);

      universeSection.addEventListener("pointermove",e=>{
        const rect=universeSection.getBoundingClientRect();
        const x=(e.clientX-rect.left)/rect.width-.5, y=(e.clientY-rect.top)/rect.height-.5;
        universeSection.style.setProperty("--parallax-x",`${x*18}px`);
        universeSection.style.setProperty("--parallax-y",`${y*14}px`);
      },{passive:true});
      universeSection.addEventListener("pointerleave",()=>{
        universeSection.style.setProperty("--parallax-x","0px");universeSection.style.setProperty("--parallax-y","0px");
      });
      const observer=new MutationObserver(()=>{if(universeSection.classList.contains("active"))resize();});
      observer.observe(universeSection,{attributes:true,attributeFilter:["class"]});

      function animate(now){
        requestAnimationFrame(animate);
        const dt=Math.min(.05,(now-(lastFrame||now))/1000);lastFrame=now;
        if(!universeSection.classList.contains("active"))return;
        const elapsed=(now-clockStart)*.001;
        if(starfield){starfield.rotation.y+=dt*.0017;starfield.rotation.x=Math.sin(elapsed*.04)*.008;}
        const starsToAnimate=transition?[transition.old,transition.incoming]:[currentStar];
        starsToAnimate.forEach(group=>{
          if(!group)return;
          const data=group.userData;
          data.surface.material.uniforms.uTime.value=elapsed;
          data.surface.rotation.y+=dt*data.idleRotation*(dragging?0:1);
          data.surface.rotation.x+=dt*.012;
          data.corona.rotation.y-=dt*.025;
          data.innerCorona.rotation.x+=dt*.018;
          const pulse=1+Math.sin(now*.0012+data.index)*.018;
          data.glow.scale.setScalar(data.radius*5.1*pulse);
        });
        if(transition){
          const t=Math.min(1,(now-transition.start)/transition.duration);
          const ease=1-Math.pow(1-t,3);
          transition.old.position.x=-5.1*ease;
          transition.old.scale.setScalar(1-.28*ease);
          transition.incoming.position.x=4.6*(1-ease);
          transition.incoming.scale.setScalar(.52+.48*ease);
          if(t>=1){disposeStar(transition.old);transition.incoming.position.x=0;transition.incoming.scale.setScalar(1);transition=null;}
        }
        renderer.render(scene,camera);
      }
      requestAnimationFrame(animate);
    } catch(error) {
      console.error("Birthday Universe could not start:",error);
      universeMount.innerHTML='<div class="universe-fallback"><span>✦</span><strong>Your universe is waiting</strong><p>This 3D experience needs an internet connection and WebGL enabled in your browser. Please reload the page when connected.</p></div>';
    }
  }
  initialise();
}
