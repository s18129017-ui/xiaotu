let clickAudio = null;
let sourceIndex = 0;
let hasBoundError = false;

const SOUND_SOURCES = [
  "assets/sounds/click.mp3",
  "/assets/sounds/click.mp3",
  "assets/sounds/click.aac",
  "/assets/sounds/click.aac",
  "assets/sounds/click.m4a",
  "/assets/sounds/click.m4a",
];

function setCurrentSource(audio) {
  audio.src = SOUND_SOURCES[sourceIndex] || SOUND_SOURCES[0];
}

function bindAudioErrorHandler(audio) {
  if (hasBoundError) {
    return;
  }

  audio.onError((err) => {
    console.warn("[clickSound] play error:", err);
    if (sourceIndex < SOUND_SOURCES.length - 1) {
      sourceIndex += 1;
      setCurrentSource(audio);
      audio.play();
    }
  });

  hasBoundError = true;
}

function ensureAudio() {
  if (clickAudio) {
    return clickAudio;
  }

  const audio = wx.createInnerAudioContext();
  audio.autoplay = false;
  audio.obeyMuteSwitch = false;
  audio.loop = false;
  audio.volume = 1;
  setCurrentSource(audio);
  bindAudioErrorHandler(audio);
  clickAudio = audio;
  return clickAudio;
}

function playClickSound() {
  try {
    const audio = ensureAudio();
    audio.stop();
    if (typeof audio.seek === "function") {
      audio.seek(0);
    }
    audio.play();
  } catch (error) {
    // Keep silent when audio is unavailable to avoid blocking UI interactions.
  }
}

function destroyClickSound() {
  if (!clickAudio) {
    return;
  }
  clickAudio.destroy();
  clickAudio = null;
  sourceIndex = 0;
  hasBoundError = false;
}

module.exports = {
  playClickSound,
  destroyClickSound,
};
