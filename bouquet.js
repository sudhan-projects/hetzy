
/* =========================================
   HETZY'S SECRET GARDEN
   Independent garden game
========================================= */

(() => {
  const canvas = document.getElementById("gardenCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  const enterButton = document.getElementById("enterGarden");
  const leaveButton = document.getElementById("leaveGarden");
  const startButton = document.getElementById("beginAdventure");
  const riddlePanel = document.getElementById("riddlePanel");
  const riddleNumber = document.getElementById("riddleNumber");
  const riddleTitle = document.getElementById("riddleTitle");
  const riddleQuestion = document.getElementById("riddleQuestion");
  const riddleAnswer = document.getElementById("riddleAnswer");
  const birthdayAnswerWrap = document.getElementById("birthdayAnswerWrap");
  const relationshipAnswerWrap = document.getElementById("relationshipAnswerWrap");
  const giftAnswerWrap = document.getElementById("giftAnswerWrap");
  const birthdayAnswer = document.getElementById("birthdayAnswer");
  const relationshipAnswer = document.getElementById("relationshipAnswer");
  const giftAnswer = document.getElementById("giftAnswer");
  const recordButton = document.getElementById("recordReply");
  const stopRecordButton = document.getElementById("stopReply");
  const recordStatus = document.getElementById("recordStatus");
  const replyPreview = document.getElementById("replyPreview");
  const submitButton = document.getElementById("submitRiddle");
  const riddleFeedback = document.getElementById("riddleFeedback");
  const flowersFound = document.getElementById("flowersFound");
  const giftReveal = document.getElementById("giftReveal");
  const openGiftButton = document.getElementById("openGardenGift");
  const portraitReveal = document.getElementById("portraitReveal");
  const gardenAudio = document.getElementById("gardenAudio");
  const musicButton = document.getElementById("gardenMusicButton");
  const intro = document.getElementById("gardenIntro");

  if (
    !enterButton || !leaveButton || !startButton ||
    !riddlePanel || !submitButton || !giftReveal ||
    !openGiftButton || !portraitReveal
  ) {
    console.error("Secret Garden: One or more HTML elements are missing.");
    return;
  }

  /* =========================================
     GAME DATA
  ========================================= */

  const questions = [
    {
      title: "A date to remember",
      question: "What is my birthday?",
      type: "date"
    },
    {
      title: "Tell me what I mean to you",
      question: "Who am I to you, and how much do you like me? You can record a voice message or type your answer.",
      type: "relationship"
    },
    {
      title: "One last little question",
      question: "Do you like this gift? I made it with my own hands. Are you ready to see it?",
      type: "gift"
    }
  ];

  const responseData = {
    birthday_date: "",
    relationship_message: "",
    gift_response: "",
    voice_path: null
  };
  let replyRecorder = null;
  let replyChunks = [];
  let replyBlob = null;
  let replyStream = null;
  let supabaseClientPromise = null;
  let responseSaved = false;

  const SUPABASE_URL = "https://jzelaseybzaigqqmxjwk.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_XtG9ukkADr8ZMLZdDcNYdQ_EYvpJGxj";

  function getSupabaseClient() {
    if (!supabaseClientPromise) {
      supabaseClientPromise = import("https://esm.sh/@supabase/supabase-js@2")
        .then(({ createClient }) => createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY));
    }
    return supabaseClientPromise;
  }

  async function saveGardenResponse() {
    if (responseSaved) return true;
    submitButton.disabled = true;
    submitButton.textContent = "Saving your answers...";
    try {
      const supabase = await getSupabaseClient();
      if (replyBlob) {
        const extension = replyBlob.type.includes("mp4") ? "mp4" : "webm";
        const filePath = `replies/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("hetzy-replies")
          .upload(filePath, replyBlob, { contentType: replyBlob.type || "audio/webm", upsert: false });
        if (uploadError) throw uploadError;
        responseData.voice_path = filePath;
      }
      if (!responseData.relationship_message && responseData.voice_path) {
        responseData.relationship_message = "Voice response submitted";
      }
      const { error } = await supabase.from("garden_responses").insert([responseData]);
      if (error) throw error;
      responseSaved = true;
      return true;
    } catch (error) {
      console.error("Could not save garden response:", error);
      riddleFeedback.textContent = `Couldn't save your answers: ${error.message || "Please check your connection and try again."}`;
      return false;
    } finally {
      submitButton.disabled = false;
    }
  }

  function stopReplyRecording() {
    if (replyRecorder && replyRecorder.state !== "inactive") replyRecorder.stop();
    if (replyStream) replyStream.getTracks().forEach(track => track.stop());
    replyStream = null;
    if (stopRecordButton) stopRecordButton.disabled = true;
    if (recordButton) recordButton.disabled = false;
  }

  if (recordButton && stopRecordButton) {
    recordButton.addEventListener("click", async () => {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        recordStatus.textContent = "Voice recording is not supported in this browser. Please type your answer.";
        return;
      }
      try {
        replyStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        replyChunks = [];
        replyRecorder = new MediaRecorder(replyStream);
        replyRecorder.addEventListener("dataavailable", event => {
          if (event.data.size) replyChunks.push(event.data);
        });
        replyRecorder.addEventListener("stop", () => {
          replyBlob = new Blob(replyChunks, { type: replyRecorder.mimeType || "audio/webm" });
          replyPreview.src = URL.createObjectURL(replyBlob);
          replyPreview.hidden = false;
          recordStatus.textContent = "Voice message recorded. You can listen before continuing.";
          stopReplyRecording();
        }, { once: true });
        replyRecorder.start();
        recordButton.disabled = true;
        stopRecordButton.disabled = false;
        recordStatus.textContent = "Recording... speak naturally, then press Stop recording.";
      } catch (error) {
        recordStatus.textContent = "Microphone permission was not granted. You can type your answer instead.";
      }
    });
    stopRecordButton.addEventListener("click", stopReplyRecording);
  }

  const targets = [
    { x: 0.22, y: 0.69, color: "#ffcf52", type: "sunflower" },
    { x: 0.50, y: 0.67, color: "#ff83ae", type: "rose" },
    { x: 0.78, y: 0.69, color: "#a9c9ff", type: "lily" }
  ];

  let currentRiddle = 0;
  let foundFlowers = 0;
  let unlockedFlower = -1;
  let waitingForFlower = false;
  let running = false;
  let animationFrame = null;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let lastTime = 0;
  let elapsed = 0;
  let butterflies = [];
  let fireflies = [];
  let driftingPetals = [];
  let decorativeFlowers = [];

  /* =========================================
     HELPERS
  ========================================= */

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function normalizeAnswer(value) {
    return value.toLowerCase().trim().replace(/[^a-z0-9]/g, "");
  }

  function showGardenScreen(id) {
    if (typeof window.showScreen === "function") {
      window.showScreen(id);
    } else {
      document.querySelectorAll(".screen").forEach(screen => {
        screen.classList.toggle("active", screen.id === id);
      });
    }
  }

  function targetPosition(index) {
    return {
      x: width * targets[index].x,
      y: height * targets[index].y
    };
  }

  /* =========================================
     CANVAS SIZE
  ========================================= */

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();

    width = rect.width || window.innerWidth;
    height = rect.height || window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    createGardenDetails();
    drawScene(elapsed);
  }

  window.addEventListener("resize", resizeCanvas);

  /* =========================================
     DECORATIVE GARDEN DETAILS
  ========================================= */

  function createGardenDetails() {
    decorativeFlowers = [];
    fireflies = [];
    driftingPetals = [];
    butterflies = [];

    const flowerCount = Math.max(35, Math.floor(width / 13));

    for (let i = 0; i < flowerCount; i++) {
      decorativeFlowers.push({
        x: random(0.01, 0.99),
        y: random(0.53, 0.94),
        size: random(5, 14),
        color: [
          "#ff9dbb", "#fff0a6", "#b8a3ff",
          "#ff735e", "#f5f5e8", "#e9a9ff",
          "#f6b94d", "#a9d9ff"
        ][Math.floor(random(0, 8))],
        petals: Math.floor(random(5, 11)),
        phase: random(0, 6.28),
        type: Math.floor(random(0, 5))
      });
    }

    for (let i = 0; i < 30; i++) {
      fireflies.push({
        x: random(0, width),
        y: random(0, height * 0.8),
        phase: random(0, 6.28),
        speed: random(0.4, 1.3)
      });
    }

    for (let i = 0; i < 18; i++) {
      driftingPetals.push({
        x: random(0, width),
        y: random(0, height),
        size: random(3, 7),
        speed: random(8, 24),
        drift: random(-12, 12),
        rotation: random(0, 6.28)
      });
    }

    for (let i = 0; i < 5; i++) {
      butterflies.push({
        phase: random(0, 6.28),
        size: random(7, 11),
        color: ["#ffe8a1", "#ff9fca", "#b8d9ff", "#d8b4ff"][i % 4],
        speed: random(0.7, 1.2)
      });
    }
  }

  /* =========================================
     BACKGROUND
  ========================================= */

  function drawBackground(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#102d3b");
    sky.addColorStop(0.35, "#174d3b");
    sky.addColorStop(0.72, "#175236");
    sky.addColorStop(1, "#092b20");

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Soft moonlight
    const glow = ctx.createRadialGradient(
      width * 0.5, height * 0.25, 5,
      width * 0.5, height * 0.25, height * 0.55
    );

    glow.addColorStop(0, "rgba(218, 239, 185, 0.15)");
    glow.addColorStop(1, "rgba(218, 239, 185, 0)");

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Distant garden hills
    ctx.fillStyle = "#174832";
    ctx.beginPath();
    ctx.moveTo(0, height * 0.57);

    for (let x = 0; x <= width + 20; x += 20) {
      const y =
        height * 0.57 +
        Math.sin(x * 0.008 + time * 0.0001) * 13 +
        Math.sin(x * 0.019) * 8;

      ctx.lineTo(x, y);
    }

    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Foreground grass
    const ground = ctx.createLinearGradient(
      0, height * 0.65, 0, height
    );
    ground.addColorStop(0, "#1b633b");
    ground.addColorStop(1, "#092c20");

    ctx.fillStyle = ground;
    ctx.fillRect(0, height * 0.65, width, height * 0.35);
  }

  /* =========================================
     GRASS
  ========================================= */

  function drawGrass(time) {
    ctx.lineWidth = 1.5;

    for (let i = 0; i < width / 5; i++) {
      const x = i * 5;
      const baseY = height * randomGrassHeight(i);
      const sway = Math.sin(time * 0.0015 + i) * 4;

      ctx.strokeStyle = i % 3 === 0 ? "#438a50" : "#2d7544";
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(
        x + sway,
        baseY - 12,
        x + sway * 1.5,
        baseY - random(18, 34)
      );
      ctx.stroke();
    }
  }

  function randomGrassHeight(i) {
    return 0.77 + ((i * 17) % 20) / 100;
  }

  /* =========================================
     FLOWER DRAWING
  ========================================= */

  function drawFlower(x, y, size, color, petals, time, phase, special = false) {
    const sway = Math.sin(time * 0.0018 + phase) * 0.08;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);

    // Stem
    ctx.strokeStyle = "#68a85d";
    ctx.lineWidth = Math.max(1.5, size * 0.12);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-size * 0.2, size, 0, size * 2.8);
    ctx.stroke();

    // Leaves
    ctx.fillStyle = "#4b9a55";
    ctx.beginPath();
    ctx.ellipse(-size * 0.5, size * 1.7, size * 0.6, size * 0.23, -0.5, 0, 6.28);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(size * 0.5, size * 2.2, size * 0.6, size * 0.23, 0.5, 0, 6.28);
    ctx.fill();

    // Glow for special flowers
    if (special) {
      const pulse = 0.45 + Math.sin(time * 0.004) * 0.18;
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 3.5);
      glow.addColorStop(0, `rgba(255, 231, 143, ${pulse})`);
      glow.addColorStop(1, "rgba(255, 220, 100, 0)");

      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, size * 3.5, 0, 6.28);
      ctx.fill();
    }

    // Petals
    for (let i = 0; i < petals; i++) {
      const angle = (Math.PI * 2 * i) / petals;
      ctx.save();
      ctx.rotate(angle);

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(
        0,
        -size * 0.65,
        size * 0.35,
        size * 0.72,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }

    // Centre
    ctx.fillStyle = special ? "#ffe18a" : "#f8d56d";
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.3, 0, 6.28);
    ctx.fill();

    ctx.restore();
  }

  function drawTulip(x, y, size, color, time, phase) {
    const sway = Math.sin(time * 0.0015 + phase) * 0.08;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);

    ctx.strokeStyle = "#68a85d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, size * 3);
    ctx.stroke();

    ctx.fillStyle = "#e1a6c0";
    ctx.beginPath();
    ctx.ellipse(-size * 0.45, size * 2, size * 0.6, size * 0.22, -0.5, 0, 6.28);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-size, -size * 0.2);
    ctx.quadraticCurveTo(-size * 1.2, -size * 1.7, 0, -size * 0.8);
    ctx.quadraticCurveTo(size * 1.2, -size * 1.7, size, -size * 0.2);
    ctx.quadraticCurveTo(size * 0.7, size * 0.8, 0, size * 0.5);
    ctx.quadraticCurveTo(-size * 0.7, size * 0.8, -size, -size * 0.2);
    ctx.fill();

    ctx.restore();
  }

  function drawDecorativeFlowers(time) {
    decorativeFlowers.forEach(flower => {
      const x = flower.x * width;
      const y = flower.y * height;

      if (flower.type === 1) {
        drawTulip(x, y, flower.size, flower.color, time, flower.phase);
      } else {
        drawFlower(
          x, y, flower.size, flower.color,
          flower.petals, time, flower.phase
        );
      }
    });
  }

  function drawTargetFlowers(time) {
    targets.forEach((flower, index) => {
      const position = targetPosition(index);

      const collected = index < foundFlowers;
      const active = index === unlockedFlower && waitingForFlower;

      if (!collected) {
        drawFlower(
          position.x,
          position.y,
          Math.max(12, Math.min(width, height) * 0.023),
          flower.color,
          flower.type === "sunflower" ? 12 : 8,
          time,
          index,
          active
        );
      }

      if (active) {
        ctx.save();
        ctx.font = "22px serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#fff1bb";
        ctx.shadowColor = "#ffe28a";
        ctx.shadowBlur = 16;
        ctx.fillText("✦", position.x, position.y - 55);
        ctx.restore();
      }

      if (collected) {
        ctx.save();
        ctx.font = "19px serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffe28a";
        ctx.fillText("✿", position.x, position.y + 12);
        ctx.restore();
      }
    });
  }

  /* =========================================
     BUTTERFLIES
  ========================================= */

  function drawButterfly(x, y, size, color, time) {
    const flap = Math.sin(time * 0.012) * 0.65;

    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = color;
    ctx.globalAlpha = 0.9;

    ctx.save();
    ctx.rotate(-flap);
    ctx.beginPath();
    ctx.ellipse(-size * 0.65, 0, size * 0.7, size * 0.45, -0.5, 0, 6.28);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.rotate(flap);
    ctx.beginPath();
    ctx.ellipse(size * 0.65, 0, size * 0.7, size * 0.45, 0.5, 0, 6.28);
    ctx.fill();
    ctx.restore();

    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#2b3425";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.2);
    ctx.lineTo(0, size * 0.25);
    ctx.stroke();

    ctx.restore();
  }

  function drawButterflies(time) {
    butterflies.forEach((butterfly, index) => {
      let x;
      let y;

      if (waitingForFlower && unlockedFlower >= 0) {
        const target = targetPosition(unlockedFlower);
        const orbit = time * 0.0015 + butterfly.phase;

        x = target.x + Math.cos(orbit) * 35;
        y = target.y - 65 + Math.sin(orbit) * 20;
      } else {
        const progress = time * 0.00025 * butterfly.speed + butterfly.phase;
        x = width * (0.12 + 0.76 * (0.5 + 0.5 * Math.sin(progress)));
        y = height * (0.27 + 0.13 * Math.sin(progress * 1.7 + index));
      }

      drawButterfly(x, y, butterfly.size, butterfly.color, time + index * 200);
    });
  }

  /* =========================================
     FIREFLIES AND FALLING PETALS
  ========================================= */

  function drawFireflies(time) {
    fireflies.forEach(firefly => {
      const glow = 0.4 + 0.5 * Math.sin(time * 0.002 * firefly.speed + firefly.phase);

      ctx.beginPath();
      ctx.arc(
        firefly.x + Math.sin(time * 0.0005 + firefly.phase) * 8,
        firefly.y + Math.cos(time * 0.0007 + firefly.phase) * 6,
        1.5 + glow,
        0,
        6.28
      );

      ctx.fillStyle = `rgba(255, 238, 150, ${glow})`;
      ctx.shadowColor = "#fff1a6";
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }

  function drawPetals(delta) {
    driftingPetals.forEach(petal => {
      petal.y += petal.speed * delta;
      petal.x += Math.sin(elapsed * 0.001 + petal.rotation) * petal.drift * delta;

      if (petal.y > height + 10) {
        petal.y = -10;
        petal.x = random(0, width);
      }

      ctx.save();
      ctx.translate(petal.x, petal.y);
      ctx.rotate(petal.rotation + elapsed * 0.0005);
      ctx.fillStyle = "rgba(255, 190, 213, 0.75)";
      ctx.beginPath();
      ctx.ellipse(0, 0, petal.size, petal.size * 0.5, 0, 0, 6.28);
      ctx.fill();
      ctx.restore();
    });
  }

  /* =========================================
     DRAW COMPLETE GARDEN
  ========================================= */

  function drawScene(time, delta = 0) {
    if (!width || !height) return;

    ctx.clearRect(0, 0, width, height);

    drawBackground(time);
    drawGrass(time);
    drawDecorativeFlowers(time);
    drawTargetFlowers(time);
    drawPetals(delta);
    drawFireflies(time);
    drawButterflies(time);
  }

  function animate(time) {
    if (!running) return;

    const delta = lastTime
      ? Math.min((time - lastTime) / 1000, 0.04)
      : 0;

    lastTime = time;
    elapsed = time;

    drawScene(time, delta);

    animationFrame = requestAnimationFrame(animate);
  }

  function startAnimation() {
    if (running) return;

    running = true;
    lastTime = 0;

    if (!width || !height) resizeCanvas();

    animationFrame = requestAnimationFrame(animate);
  }

  function stopAnimation() {
    running = false;

    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
  }

  /* =========================================
     RIDDLE GAME
  ========================================= */

  function openRiddle(index) {
    currentRiddle = index;
    unlockedFlower = -1;
    waitingForFlower = false;
    const question = questions[index];
    riddleNumber.textContent = `QUESTION 0${index + 1} / 03`;
    riddleTitle.textContent = question.title;
    riddleQuestion.textContent = question.question;
    birthdayAnswerWrap.hidden = question.type !== "date";
    relationshipAnswerWrap.hidden = question.type !== "relationship";
    giftAnswerWrap.hidden = question.type !== "gift";
    riddleAnswer.value = "";
    riddleFeedback.textContent = "";
    submitButton.textContent = index === 2 ? "Save & unlock the flower ♡" : "Continue ♡";
    riddlePanel.hidden = false;
    const focusTarget = question.type === "date" ? birthdayAnswer : question.type === "relationship" ? relationshipAnswer : giftAnswer;
    if (focusTarget) focusTarget.focus();
  }

  async function checkRiddle() {
    if (waitingForFlower) {
      riddlePanel.hidden = true;
      riddleFeedback.textContent = "";
      return;
    }

    if (currentRiddle === 0) {
      const value = birthdayAnswer.value;
      if (!value) {
        riddleFeedback.textContent = "Choose the date first ♡";
        return;
      }
      if (value !== "2008-02-08") {
        riddleFeedback.textContent = "Not quite. Think of the right date ♡";
        return;
      }
      responseData.birthday_date = value;
    } else if (currentRiddle === 1) {
      const message = relationshipAnswer.value.trim();
      if (!message && !replyBlob) {
        riddleFeedback.textContent = "Record a voice message or type something first ♡";
        return;
      }
      responseData.relationship_message = message;
    } else if (currentRiddle === 2) {
      const feedback = giftAnswer.value.trim();
      if (!feedback) {
        riddleFeedback.textContent = "Tell me honestly what you think ♡";
        return;
      }
      responseData.gift_response = feedback;
      const saved = await saveGardenResponse();
      if (!saved) {
        submitButton.textContent = "Try saving again ♡";
        return;
      }
    }

    unlockedFlower = currentRiddle;
    waitingForFlower = true;
    riddleFeedback.textContent = "You got it! Follow the butterfly to find your flower. 🦋";
    submitButton.textContent = "Follow the butterfly 🦋";
  }

  submitButton.addEventListener("click", () => {
    if (waitingForFlower) {
      riddlePanel.hidden = true;
      riddleFeedback.textContent = "";
    } else {
      checkRiddle();
    }
  });

  [birthdayAnswer, relationshipAnswer, giftAnswer].filter(Boolean).forEach(field => {
    field.addEventListener("keydown", event => {
      if (event.key === "Enter" && field.tagName !== "TEXTAREA") {
        event.preventDefault();
        checkRiddle();
      }
    });
  });

  /* =========================================
     COLLECT FLOWERS
  ========================================= */

  function collectFlower(index) {
    if (!waitingForFlower || index !== unlockedFlower) return;

    waitingForFlower = false;
    foundFlowers++;

    flowersFound.textContent = `Flowers discovered: ${foundFlowers} / 3`;

    if (foundFlowers >= 3) {
      unlockedFlower = -1;
      showGift();
      return;
    }

    openRiddle(foundFlowers);
  }

  function handleGardenClick(event) {
    if (!running || !waitingForFlower || unlockedFlower < 0) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    const target = targetPosition(unlockedFlower);
    const distance = Math.hypot(clickX - target.x, clickY - target.y);

    if (distance < Math.max(55, Math.min(width, height) * 0.09)) {
      collectFlower(unlockedFlower);
    } else {
      riddleFeedback.textContent = "";
      riddlePanel.hidden = false;
      riddleFeedback.textContent = "Look for the flower glowing near the butterfly! 🦋";
    }
  }

  canvas.addEventListener("pointerdown", handleGardenClick);

  /* =========================================
     GIFT REVEAL
  ========================================= */

  function showGift() {
    riddlePanel.hidden = true;
    giftReveal.hidden = false;
    flowersFound.textContent = "Three flowers found! ✨";

    // Golden key appears in the garden
    const keyMessage = document.createElement("div");
    keyMessage.id = "gardenKeyMessage";
    keyMessage.textContent = "🗝️ Your golden key has appeared!";
    keyMessage.style.cssText = `
      position:absolute;
      z-index:7;
      top:42%;
      left:50%;
      transform:translate(-50%,-50%);
      padding:12px 18px;
      border-radius:25px;
      background:rgba(8,35,24,.9);
      color:#ffe6a1;
      border:1px solid rgba(255,230,161,.5);
      font-size:14px;
      text-align:center;
      white-space:nowrap;
    `;

    document.getElementById("secret-garden").appendChild(keyMessage);
  }

  openGiftButton.addEventListener("click", () => {
    giftReveal.hidden = true;

    const keyMessage = document.getElementById("gardenKeyMessage");
    if (keyMessage) keyMessage.remove();

    portraitReveal.hidden = false;
  });

  const backToGardenGift = document.getElementById("backToGardenGift");

  backToGardenGift.addEventListener("click", () => {
      portraitReveal.hidden = true;
      giftReveal.hidden = false;
  });

  /* =========================================
     NAVIGATION
  ========================================= */

  enterButton.addEventListener("click", () => {
    showGardenScreen("secret-garden");
    fadeGardenMusicIn();
    intro.hidden = false;
    riddlePanel.hidden = true;
    giftReveal.hidden = true;
    portraitReveal.hidden = true;

    startAnimation();
  });

  startButton.addEventListener("click", () => {
    intro.hidden = true;
    foundFlowers = 0;
    unlockedFlower = -1;
    waitingForFlower = false;
    responseSaved = false;
    responseData.birthday_date = "";
    responseData.relationship_message = "";
    responseData.gift_response = "";
    responseData.voice_path = null;
    replyBlob = null;
    relationshipAnswer.value = "";
    giftAnswer.value = "";
    birthdayAnswer.value = "";
    replyPreview.hidden = true;

    flowersFound.textContent = "Flowers discovered: 0 / 3";

    const keyMessage = document.getElementById("gardenKeyMessage");
    if (keyMessage) keyMessage.remove();

    openRiddle(0);
  });

  leaveButton.addEventListener("click", async () => {
   stopAnimation();

    await fadeGardenMusicOut();

    showGardenScreen("bouquet");
  });

 
  /* AUTOMATIC GARDEN MUSIC */

  let gardenFadeTimer = null;

  if (gardenAudio) {
    gardenAudio.src = "assets/garden/garden-music.mp3";
    gardenAudio.volume = 0;
      gardenAudio.loop = true;
  }

  async function fadeGardenMusicIn() {
    if (!gardenAudio) return;

    clearInterval(gardenFadeTimer);
    gardenAudio.volume = 0;

    try {
      await gardenAudio.play();

      let volume = 0;
      gardenFadeTimer = setInterval(() => {
        volume = Math.min(volume + 0.014, 0.35);
        gardenAudio.volume = volume;

        if (volume >= 0.35) {
          clearInterval(gardenFadeTimer);
        }
      }, 80);

    } catch (error) {
      console.warn("Garden music could not play:", error);
    }
  }

  function fadeGardenMusicOut() {
    return new Promise(resolve => {
      if (!gardenAudio || gardenAudio.paused) {
        resolve();
        return;
      }

      clearInterval(gardenFadeTimer);

      let volume = gardenAudio.volume;

      gardenFadeTimer = setInterval(() => {
        volume = Math.max(volume - 0.014, 0);
        gardenAudio.volume = volume;

        if (volume <= 0) {
         clearInterval(gardenFadeTimer);
          gardenAudio.pause();
          gardenAudio.currentTime = 0;
          resolve();
        }
      }, 80);
   });
  }

  if (musicButton) {
    musicButton.hidden = true;
  }


  /* =========================================
     INITIAL SETUP
  ========================================= */

  resizeCanvas();
})();
