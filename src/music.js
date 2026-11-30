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
          trackIndex = (trackIndex + 1) % TRACKS.length;
          loadTrack();
          play();
          onTrackChange?.();
        });
        loadTrack();
      }
      if (recording.paused) play();
    },
  };
}
