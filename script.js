// PERSONALISE YOUR CONTENT in the CONFIG section below.
const CONFIG = {
  // Put your playlist audio files in assets/playlist/ and list them here.
  playlist: [
     { title: "Chellamey Hetzy", artist: "for hetzy kutty by Sudhan", src: "assets/playlist/Chellamey.mp3" },
     { title: "Important vn😭", artist: "Idhukku Please Answer pannu 🙏🏻😭🥺", src: "assets/playlist/playlist-vn.mp3" },
     { title: "Last 😭", artist: "written by ❤️‍🩹", src: "assets/playlist/playlist-vn2.mpeg" },

  ],
  // Add image paths here. Example: "assets/memories/photos/photo1.jpg"
  photos: [
    "assets/memories/photos/photo.jpeg",
    "assets/memories/photos/me_and_my_thangachii.png",
    "assets/memories/photos/me_and_my_thangachii.png",
    "assets/memories/photos/photo2.jpeg",
    "assets/memories/photos/photo3.jpeg",
    "assets/memories/photos/photo4.jpeg",
    "assets/memories/photos/photo5.jpeg",
    "assets/memories/photos/photo6.jpeg",
    "assets/memories/photos/photo7.jpeg",
    "assets/memories/photos/photo8.jpeg",
    "assets/memories/photos/photo9.jpeg",
    "assets/memories/photos/photo10.jpeg",
    "assets/memories/photos/photo11.jpeg",
    "assets/memories/photos/photo12.jpeg",
    "assets/memories/photos/photo13.jpeg",
    "assets/memories/photos/photo14.jpeg",
    "assets/memories/photos/photo15.jpeg",
    "assets/memories/photos/photo16.jpeg",
    "assets/memories/photos/photo17.jpeg",
    

  ],
  // Add short video paths here. Example: "assets/memories/videos/clip1.mp4"
  videos: [
    "assets/memories/videos/hzvd1.mp4",
    "assets/memories/videos/hzvd3.mp4",
    "assets/memories/videos/hzvd4.mp4",
    "assets/memories/videos/hzvd5.mp4",
    "assets/memories/videos/hzvd6.mp4",
    "assets/memories/videos/hzvd7.mp4",
    "assets/memories/videos/hzvd8.mp4",
    "assets/memories/videos/hzvd9.mp4",
  ],
  // Put your recorded voice file in assets/voice/ and set its path here.
  voice: "assets/voice/your-voice-message.mp3"
};

const screens = [...document.querySelectorAll(".screen")];

function showScreen(id) {
  screens.forEach(s => s.classList.toggle("active", s.id === id));
  window.scrollTo({top: 0, behavior: "smooth"});
}


// HOMEPAGE HAPPY BIRTHDAY MUSIC
const birthdayHomeAudio = new Audio("assets/happy-birthday.mp3");
birthdayHomeAudio.loop = true;
birthdayHomeAudio.preload = "auto";
birthdayHomeAudio.volume = 1;
birthdayHomeAudio.muted = false;

birthdayHomeAudio.addEventListener("error", () => {
  console.error("Homepage MP3 failed to load:", birthdayHomeAudio.error);
});

let homeMusicFadeFrame = null;
let homeMusicShouldPlay = false;
let homeMusicAudioContext = null;
let homeMusicGain = null;
let homeMusicSource = null;

function activateHomeMusicAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) return Promise.resolve(false);

  try {
    if (!homeMusicAudioContext) {
      homeMusicAudioContext = new AudioContextClass();
      homeMusicGain = homeMusicAudioContext.createGain();
      homeMusicGain.gain.value = 0;

      homeMusicSource = homeMusicAudioContext.createMediaElementSource(birthdayHomeAudio);
      homeMusicSource.connect(homeMusicGain);
      homeMusicGain.connect(homeMusicAudioContext.destination);
    }

    // Called directly from the Yes-button gesture so mobile browsers can
    // unlock Web Audio before the teddy GIF finishes.
    return homeMusicAudioContext.resume().then(() => true);
  } catch (error) {
    console.error("Homepage audio context setup failed:", error);
    return Promise.resolve(false);
  }
}

function fadeHomeMusic(targetVolume, duration, onComplete) {
  if (homeMusicFadeFrame !== null) {
    cancelAnimationFrame(homeMusicFadeFrame);
    homeMusicFadeFrame = null;
  }

  const useWebAudio = !!homeMusicGain;
  const startVolume = useWebAudio
    ? homeMusicGain.gain.value
    : birthdayHomeAudio.volume;
  const startTime = performance.now();

  function fade(now) {
    const progress = Math.min(1, (now - startTime) / duration);
    const volume = startVolume + (targetVolume - startVolume) * progress;

    // GainNode works on mobile Safari/Chrome even where HTMLAudioElement
    // volume changes are restricted or ignored.
    if (useWebAudio) {
      homeMusicGain.gain.value = volume;
    } else {
      birthdayHomeAudio.volume = volume;
    }

    if (progress < 1) {
      homeMusicFadeFrame = requestAnimationFrame(fade);
    } else {
      homeMusicFadeFrame = null;
      if (onComplete) onComplete();
    }
  }

  homeMusicFadeFrame = requestAnimationFrame(fade);
}

function prepareBirthdayHomeMusic() {
  homeMusicShouldPlay = true;

  if (homeMusicFadeFrame !== null) {
    cancelAnimationFrame(homeMusicFadeFrame);
    homeMusicFadeFrame = null;
  }

  birthdayHomeAudio.pause();

  try {
    birthdayHomeAudio.currentTime = 0;
  } catch (_) {}

  birthdayHomeAudio.muted = false;
  birthdayHomeAudio.volume = 1;

  if (homeMusicGain) {
    homeMusicGain.gain.value = 0;
  }

  // Both activation calls happen synchronously in the Yes-button click.
  // Playback begins silently while the GIF is shown; the gain fades up
  // when the home screen appears.
  activateHomeMusicAudio();

  const startAttempt = birthdayHomeAudio.play();
  startAttempt.catch(error => {
    console.error("Homepage music could not start from Yes button:", error);
  });

  return startAttempt;
}

function startBirthdayHomeMusic() {
  if (!homeMusicShouldPlay) return;

  const revealMusic = () => {
    if (!homeMusicShouldPlay) return;
    birthdayHomeAudio.muted = false;
    birthdayHomeAudio.volume = 1;
    fadeHomeMusic(0.55, 1000);
  };

  const contextReady = homeMusicAudioContext
    ? homeMusicAudioContext.resume()
    : activateHomeMusicAudio();

  Promise.resolve(contextReady).then(() => {
    if (birthdayHomeAudio.paused) {
      birthdayHomeAudio.play()
        .then(revealMusic)
        .catch(error => {
          console.error("Homepage music retry failed:", error);
        });
    } else {
      revealMusic();
    }
  }).catch(error => {
    console.error("Homepage audio context could not resume:", error);
    // Fallback to normal HTML audio playback if Web Audio is unavailable.
    if (birthdayHomeAudio.paused) {
      birthdayHomeAudio.play().then(revealMusic).catch(playError => {
        console.error("Homepage music fallback failed:", playError);
      });
    } else {
      revealMusic();
    }
  });
}

function stopBirthdayHomeMusic() {
  homeMusicShouldPlay = false;

  fadeHomeMusic(0, 2000, () => {
    birthdayHomeAudio.pause();
    birthdayHomeAudio.muted = true;
    birthdayHomeAudio.currentTime = 0;
  });
}

// Memories music control state.
const memoryMusicToggle = document.getElementById("memoryMusicToggle");
let memoryMusicEnabled = true;
let memoryMusicManuallyPaused = false;

function updateMemoryMusicToggle() {
  if (!memoryMusicToggle) return;

  memoryMusicToggle.textContent = memoryMusicEnabled
    ? "🔊 Music ON"
    : "🔇 Music OFF";

  memoryMusicToggle.setAttribute("aria-pressed", String(memoryMusicEnabled));
}

function resumeBirthdayHomeMusicAtCurrentPosition() {
  homeMusicShouldPlay = true;
  birthdayHomeAudio.muted = false;
  birthdayHomeAudio.volume = 1;

  const resumeContext = homeMusicAudioContext
    ? homeMusicAudioContext.resume()
    : activateHomeMusicAudio();

  Promise.resolve(resumeContext).then(() => {
    if (homeMusicGain && homeMusicGain.gain.value === 0) {
      fadeHomeMusic(0.55, 1000);
    }

    if (birthdayHomeAudio.paused) {
      birthdayHomeAudio.play().catch(error => {
        console.error("Could not resume homepage birthday music:", error);
      });
    }
  }).catch(error => {
    console.error("Could not resume homepage audio context:", error);
  });
}

if (memoryMusicToggle) {
  memoryMusicToggle.addEventListener("click", () => {
    memoryMusicEnabled = !memoryMusicEnabled;

    if (memoryMusicEnabled) {
      memoryMusicManuallyPaused = false;
      resumeBirthdayHomeMusicAtCurrentPosition();
    } else {
      memoryMusicManuallyPaused = true;

      if (homeMusicFadeFrame !== null) {
        cancelAnimationFrame(homeMusicFadeFrame);
        homeMusicFadeFrame = null;
      }

      birthdayHomeAudio.pause();
    }

    updateMemoryMusicToggle();
  });

  updateMemoryMusicToggle();
}



// Used when another full-screen experience takes over its own soundtrack.
window.stopBirthdayHomeMusicNow = function () {
  homeMusicShouldPlay = false;
  if (homeMusicFadeFrame !== null) {
    cancelAnimationFrame(homeMusicFadeFrame);
    homeMusicFadeFrame = null;
  }
  birthdayHomeAudio.pause();
  birthdayHomeAudio.muted = true;
  birthdayHomeAudio.volume = 1;
  if (homeMusicGain) homeMusicGain.gain.value = 0;
  birthdayHomeAudio.currentTime = 0;
};





// Open the selected surprise card
document.querySelectorAll("[data-open]").forEach(button => {
  button.addEventListener("click", () => {
    const cardsThatKeepMusic = ["letter", "memories", "your-letter"];

    // Keep the birthday song playing on these three cards.
    if (!cardsThatKeepMusic.includes(button.dataset.open)) {
      stopBirthdayHomeMusic();
    }

    showScreen(button.dataset.open);

    if (button.dataset.open === "memories") {
      resetMemories();

      // Start Memories with its music control switched ON.
      memoryMusicEnabled = true;
      memoryMusicManuallyPaused = false;
      updateMemoryMusicToggle();
      resumeBirthdayHomeMusicAtCurrentPosition();
    }
  });
});

const yesButton = document.getElementById("yesButton");
const noButton = document.getElementById("noButton");
const teddyScreen = document.getElementById("teddyScreen");

let clickCount = 0;

noButton.addEventListener("click", () => {
  clickCount = Math.min(clickCount + 1, 4);

  yesButton.classList.remove(
    "grow-1", "grow-2", "grow-3", "grow-4"
  );

  noButton.classList.remove(
    "shrink-1", "shrink-2", "shrink-3", "shrink-4"
  );

  yesButton.classList.add(`grow-${clickCount}`);
  noButton.classList.add(`shrink-${clickCount}`);
});

yesButton.addEventListener("click", () => {
  prepareBirthdayHomeMusic();

  teddyScreen.hidden = false;

  setTimeout(() => {
    teddyScreen.hidden = true;

    yesButton.classList.remove(
      "grow-1", "grow-2", "grow-3", "grow-4"
    );

    noButton.classList.remove(
      "shrink-1", "shrink-2", "shrink-3", "shrink-4"
    );

    clickCount = 0;
    showScreen("surprises");
    startBirthdayHomeMusic();

  }, 3000);
});




document.querySelectorAll("[data-back]").forEach(button => {
  button.addEventListener("click", () => {
    showScreen("surprises");

    voiceAudio.pause();
    fadeVoiceBackground(0, VOICE_FADE_OUT_TIME, true);

    // If another card stopped the song, restart it from the beginning.
    if (!homeMusicShouldPlay) {
      birthdayHomeAudio.currentTime = 0;
      homeMusicShouldPlay = true;
      startBirthdayHomeMusic();
    } else if (memoryMusicManuallyPaused) {
      // Leaving Memories resumes the song from its paused position.
      memoryMusicManuallyPaused = false;
      memoryMusicEnabled = true;
      updateMemoryMusicToggle();
      resumeBirthdayHomeMusicAtCurrentPosition();
    }
  });
});


// Open the eighth card: Sudhan AI Ghost


function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function setupPlayer(prefix, audio, playButton, replayButton, seek, current, duration, status, onEnded) {
  playButton.addEventListener("click", async () => {
    if (!audio.src) {
      status.textContent = "Add your audio file path in script.js first.";
      return;
    }

    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        status.textContent = "Couldn't play this file. Check the audio path.";
      }
    } else audio.pause();
  });

  replayButton.addEventListener("click", async () => {
    if (!audio.src) {
      status.textContent = "Add your audio file path in script.js first.";
      return;
    }

    audio.currentTime = 0;

    try {
      await audio.play();
    } catch {
      status.textContent = "Couldn't play this file. Check the audio path.";
    }
  });

  audio.addEventListener("play", () => {
    playButton.textContent = "Ⅱ";
    status.textContent = "Now playing";
  });

  audio.addEventListener("pause", () => {
    playButton.textContent = "▶";
    if (!audio.ended) status.textContent = "Paused";
  });

  audio.addEventListener("loadedmetadata", () => {
    duration.textContent = formatTime(audio.duration);
  });

  audio.addEventListener("timeupdate", () => {
    current.textContent = formatTime(audio.currentTime);
    seek.value = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  });

  seek.addEventListener("input", () => {
    if (audio.duration) {
      audio.currentTime = audio.duration * Number(seek.value) / 100;
    }
  });

  audio.addEventListener("ended", () => {
    playButton.textContent = "▶";
    if (onEnded) onEnded();
    else status.textContent = "Finished — tap replay to listen again";
  });
}

const musicAudio = document.getElementById("musicAudio");
let trackIndex = 0;

function loadTrack(index) {
  if (!CONFIG.playlist.length) {
    document.getElementById("trackName").textContent = "Your playlist goes here";
    document.getElementById("trackSub").textContent = "Add songs in script.js";
    return;
  }

  const track = CONFIG.playlist[index];
  musicAudio.src = track.src;

  document.getElementById("trackName").textContent = track.title;
  document.getElementById("trackSub").textContent = track.artist || "For you ♡";
}

loadTrack(0);

setupPlayer(
  "music",
  musicAudio,
  document.getElementById("musicPlay"),
  document.getElementById("musicReplay"),
  document.getElementById("musicSeek"),
  document.getElementById("musicCurrent"),
  document.getElementById("musicDuration"),
  document.getElementById("musicStatus"),
  () => {
    if (CONFIG.playlist.length > 1) {
      trackIndex = (trackIndex + 1) % CONFIG.playlist.length;
      loadTrack(trackIndex);
      musicAudio.play();
    } else {
      document.getElementById("musicStatus").textContent =
        "Finished — tap replay to listen again";
    }
  }
);

document.getElementById("musicNext").addEventListener("click", () => {
  if (!CONFIG.playlist.length) {
    document.getElementById("musicStatus").textContent = "Add songs in script.js first.";
    return;
  }

  trackIndex = (trackIndex + 1) % CONFIG.playlist.length;
  loadTrack(trackIndex);
  musicAudio.play();
});

const voiceAudio = document.getElementById("voiceAudio");
voiceAudio.src = CONFIG.voice;

setupPlayer(
  "voice",
  voiceAudio,
  document.getElementById("voicePlay"),
  document.getElementById("voiceReplay"),
  document.getElementById("voiceSeek"),
  document.getElementById("voiceCurrent"),
  document.getElementById("voiceDuration"),
  document.getElementById("voiceStatus")
);



// PERSONAL VOICE - EMOTIONAL BACKGROUND MUSIC

const voiceBackgroundAudio = new Audio(
  "assets/voice/emotional-background.mp3"
);

voiceBackgroundAudio.loop = true;
voiceBackgroundAudio.preload = "auto";

// BACKGROUND MUSIC SETTINGS
const VOICE_BACKGROUND_VOLUME = 0.15; // 15% volume
const VOICE_FADE_IN_TIME = 1000;       // 1 second
const VOICE_FADE_OUT_TIME = 2000;      // 2 seconds

let voiceMusicFadeFrame = null;

function fadeVoiceBackground(targetVolume, duration, pauseAfterFade = false) {
  if (voiceMusicFadeFrame !== null) {
    cancelAnimationFrame(voiceMusicFadeFrame);
    voiceMusicFadeFrame = null;
  }

  const startVolume = voiceBackgroundAudio.volume;
  const startTime = performance.now();

  function fade(now) {
    const progress = Math.min(1, (now - startTime) / duration);

    voiceBackgroundAudio.volume =
      startVolume + (targetVolume - startVolume) * progress;

    if (progress < 1) {
      voiceMusicFadeFrame = requestAnimationFrame(fade);
    } else {
      voiceMusicFadeFrame = null;

      if (pauseAfterFade) {
        voiceBackgroundAudio.pause();
      }
    }
  }

  voiceMusicFadeFrame = requestAnimationFrame(fade);
}

// Start background music when the voice starts.
voiceAudio.addEventListener("play", async () => {
  if (voiceAudio.currentTime < 1) {
    voiceBackgroundAudio.currentTime = 0;
  }

  voiceBackgroundAudio.volume = 0;

  try {
    await voiceBackgroundAudio.play();

    if (voiceAudio.paused) {
      fadeVoiceBackground(0, VOICE_FADE_OUT_TIME, true);
      return;
    }

    fadeVoiceBackground(
      VOICE_BACKGROUND_VOLUME,
      VOICE_FADE_IN_TIME
    );
  } catch (error) {
    console.error("Background music failed:", error);
  }
});

// Fade out when the voice is paused.
voiceAudio.addEventListener("pause", () => {
  if (!voiceAudio.ended) {
    fadeVoiceBackground(0, VOICE_FADE_OUT_TIME, true);
  }
});

// Fade out when the voice finishes.
voiceAudio.addEventListener("ended", () => {
  fadeVoiceBackground(0, VOICE_FADE_OUT_TIME, true);
});





/* ==================================
   MEMORIES - PHOTO ALBUM & VIDEOS
================================== */

const memoryMenu = document.getElementById("memoryMenu");
const photoAlbumView = document.getElementById("photoAlbumView");
const videoGalleryView = document.getElementById("videoGalleryView");

const albumPhoto = document.getElementById("albumPhoto");
const albumCaption = document.getElementById("albumCaption");
const albumPageNumber = document.getElementById("albumPageNumber");
const albumCounter = document.getElementById("albumCounter");

const albumPrevious = document.getElementById("albumPrevious");
const albumNext = document.getElementById("albumNext");

const videoGallery = document.getElementById("videoGallery");

let currentPhotoIndex = 0;

function showMemoryMenu() {
  memoryMenu.hidden = false;
  photoAlbumView.hidden = true;
  videoGalleryView.hidden = true;
}

function showMemoryView(view) {
  memoryMenu.hidden = true;
  photoAlbumView.hidden = view !== "photos";
  videoGalleryView.hidden = view !== "videos";
}

function updateAlbumPage() {
  if (!CONFIG.photos.length) {
    albumPhoto.removeAttribute("src");
    albumCaption.textContent = "Add your photos to the memories folder ♡";
    albumPageNumber.textContent = "";
    albumCounter.textContent = "0 / 0";
    albumPrevious.disabled = true;
    albumNext.disabled = true;
    return;
  }

  albumPhoto.classList.remove("page-turn");

  // Restart the page animation.
  void albumPhoto.offsetWidth;

  albumPhoto.src = CONFIG.photos[currentPhotoIndex];
  albumPhoto.alt = `Memory ${currentPhotoIndex + 1}`;

  albumPhoto.classList.add("page-turn");

  albumPageNumber.textContent =
    String(currentPhotoIndex + 1).padStart(2, "0");

  albumCounter.textContent =
    `${currentPhotoIndex + 1} / ${CONFIG.photos.length}`;

  albumPrevious.disabled = currentPhotoIndex === 0;
  albumNext.disabled =
    currentPhotoIndex === CONFIG.photos.length - 1;
}

document.getElementById("showPhotos").addEventListener("click", () => {
  showMemoryView("photos");
  currentPhotoIndex = 0;
  updateAlbumPage();
});

document.getElementById("showVideos").addEventListener("click", () => {
  showMemoryView("videos");
});

document.getElementById("backFromPhotos").addEventListener("click", () => {
  showMemoryMenu();
});

document.getElementById("backFromVideos").addEventListener("click", () => {
  videoGallery.querySelectorAll("video").forEach(video => video.pause());
  showMemoryMenu();
});

albumPrevious.addEventListener("click", () => {
  if (currentPhotoIndex > 0) {
    currentPhotoIndex--;
    updateAlbumPage();
  }
});

albumNext.addEventListener("click", () => {
  if (currentPhotoIndex < CONFIG.photos.length - 1) {
    currentPhotoIndex++;
    updateAlbumPage();
  }
});

/* Build the video cards */
videoGallery.innerHTML = "";

if (CONFIG.videos.length) {
  CONFIG.videos.forEach((src, index) => {
    const card = document.createElement("div");
    card.className = "memory-video-card";

    const video = document.createElement("video");
    video.src = src;
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";

    const title = document.createElement("p");
    title.className = "memory-video-title";
    title.textContent = `Memory ${String(index + 1).padStart(2, "0")}`;

    // Pause other videos when one starts playing.
    video.addEventListener("play", () => {
      videoGallery.querySelectorAll("video").forEach(otherVideo => {
        if (otherVideo !== video) otherVideo.pause();
      });
    });

    card.appendChild(video);
    card.appendChild(title);
    videoGallery.appendChild(card);
  });
} else {
  videoGallery.innerHTML =
    '<p class="empty-note">Add your videos to the memories folder ♡</p>';
}

/* Show the two choices whenever Memories opens */
function resetMemories() {
  showMemoryMenu();
  currentPhotoIndex = 0;
  videoGallery.querySelectorAll("video").forEach(video => video.pause());
}

resetMemories();


/* TINY US - FINAL BOSS GAME */
