const pads = [
  { id: "coral", frequency: 261.63, duration: 0.18 },
  { id: "yellow", frequency: 329.63, duration: 0.18 },
  { id: "blue", frequency: 392, duration: 0.18 },
  { id: "purple", frequency: 523.25, duration: 0.18 },
];

const feedback = document.querySelector("#beat-feedback");
let audioContext = null;
let latestBeat = 0;

async function playSound(pad) {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    if (!audioContext) audioContext = new AudioContextClass();
    if (audioContext.state === "suspended") await audioContext.resume();
    if (audioContext.state !== "running") return false;

    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    const now = audioContext.currentTime;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(pad.frequency, now);
    volume.gain.setValueAtTime(0.0001, now);
    volume.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + pad.duration);
    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + pad.duration + 0.02);
    oscillator.onended = () => {
      oscillator.disconnect();
      volume.disconnect();
    };
    return true;
  } catch {
    return false;
  }
}

for (const pad of pads) {
  const button = document.querySelector(`#pad-${pad.id}`);
  let highlightTimer = null;

  button.addEventListener("click", async () => {
    const thisBeat = ++latestBeat;
    const buttonLabel = button.textContent.trim();
    window.clearTimeout(highlightTimer);
    document.querySelectorAll(".pad").forEach((padButton) => {
      padButton.classList.remove("is-active");
    });
    button.classList.add("is-active");
    feedback.textContent = `你按下了${buttonLabel}，保持这个顺序继续演奏。`;
    highlightTimer = window.setTimeout(() => {
      button.classList.remove("is-active");
      highlightTimer = null;
    }, 260);

    const hasSound = await playSound(pad);
    if (thisBeat !== latestBeat) return;
    feedback.textContent = hasSound
      ? `你按下了${buttonLabel}。再按一次，就是下一拍。`
      : `${buttonLabel}亮起来了。现在没有播放声音，请看着亮光和这条提示继续打拍子。`;
  });
}
