export const STATION_NAME = 'NIGHT SHIFT 106.3';

const TRACKS = [
  { title: 'I Owe, So I Drive', file: 'music/i-owe-so-i-drive.mp3' },
  { title: 'Low', file: 'music/low.mp3' },
  { title: 'Storm Surge', file: 'music/storm-surge.mp3' },
  { title: 'Ghost in the Haze', file: 'music/ghost-in-the-haze.mp3' },
  { title: 'Leave a Legacy', file: 'music/leave-a-legacy.mp3' },
  { title: 'No, I’m Running', file: 'music/no-im-running.mp3' },
  { title: 'End of the Road', file: 'music/end-of-the-road.mp3' },
  { title: 'Drive Me Out of the Dark', file: 'music/drive-me-out-of-the-dark.mp3' },
  { title: 'Red Flag', file: 'music/red-flag.mp3' },
  { title: 'Hard Wired, Born Blind', file: 'music/hard-wired-born-blind.mp3' },
  { title: 'Rich', file: 'music/rich.mp3' },
  { title: 'City Life', file: 'music/city-life.mp3' },
  { title: 'Give It Up', file: 'music/give-it-up.mp3' },
  { title: 'Singularity', file: 'music/singularity.mp3' },
  { title: 'Tiny Spaceships', file: 'music/tiny-spaceships.mp3' },
];

export function createRadio(ac, out, onTrackChange) {
  const gain = ac.createGain();
  gain.gain.value = 0.275;
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 4;
  comp.attack.value = 0.005;
  comp.release.value = 0.2;
  gain.connect(comp);
  comp.connect(out);

  let recording;
  // shuffled order: every track once per round, a new round never starts with the track that just ended
  let order = [];
  let pos = -1;
  const shuffle = () => {
    const last = order[order.length - 1];
    order = TRACKS.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if (order.length > 1 && order[0] === last) [order[0], order[1]] = [order[1], order[0]];
  };
  const nextTrack = () => { if (++pos >= order.length) { shuffle(); pos = 0; } trackIndex = order[pos]; };
  let trackIndex = 0;
  let enabled = false;

  function loadTrack() {
    const { file } = TRACKS[trackIndex];
    recording.src = window.__ASSETS?.[file] || file;
  }

  function play() {
    recording.play().catch((error) => {
      if (error.name !== 'AbortError') console.warn('Radio playback failed:', error);
    });
  }

  return {
    get track() { return TRACKS[trackIndex].title; },
    setOn(on) {
      enabled = on;
      if (!enabled) {
        recording?.pause();
        return;
      }
      if (!recording) {
        recording = new Audio();
        ac.createMediaElementSource(recording).connect(gain);
        recording.addEventListener('ended', () => {
          if (!enabled) return;
          nextTrack();
          loadTrack();
          play();
          onTrackChange?.();
        });
        nextTrack();
        loadTrack();
      }
      if (recording.paused) play();
    },
  };
}
