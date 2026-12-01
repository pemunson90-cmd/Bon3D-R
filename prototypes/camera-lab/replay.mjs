// Bounded, in-memory input recording. Never touches game saves or browser storage.
const replayClone = value => JSON.parse(JSON.stringify(value));
const replayFinite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;

function replayCameraStats(camera, index) {
  return { mode: camera?.mode ?? (index ? 'recovery' : 'classic'), frames: 0,
    blockedFrames: 0, distanceSum: 0, minDistance: null, maxDistance: null,
    visibilitySum: 0, sideSwitches: 0, safetyResets: 0, safetyResetFrames: 0,
    angleMotion: 0, maxSideAngle: 0, obstructions: Object.create(null),
    _side: 0, _angle: replayFinite(camera?.sideAngle), _reset: false };
}

/** initial is {player, orientation, cameras, practice}; all snapshots are copies. */
export function createRecording(initial, { build = 'Camera Lab', stepHz = 120, maxSeconds = 90 } = {}) {
  if (!initial?.player || !initial?.orientation || !Array.isArray(initial?.cameras)) {
    throw new TypeError('Recording requires player, orientation and cameras snapshots.');
  }
  if (!Number.isFinite(stepHz) || stepHz <= 0) throw new RangeError('stepHz must be positive.');
  const seconds = Math.min(90, Math.max(1 / stepHz, replayFinite(maxSeconds, 90)));
  const maxFrames = Math.min(10800, Math.max(1, Math.floor(seconds * stepHz)));
  const snapshot = replayClone(initial);
  return { schema: 1, build: String(build), stepHz, maxFrames, maxSeconds: maxFrames / stepHz,
    status: 'recording', finishReason: null, initial: snapshot, frames: [],
    endPlayer: replayClone(initial.player), elapsedSeconds: 0,
    cameraStats: initial.cameras.map(replayCameraStats) };
}

/** Append one actual fixed-step input. Returns false after recording the last allowed frame. */
export function recordFrame(tape, controls, options, player, cameras) {
  if (tape.status !== 'recording' || tape.frames.length >= tape.maxFrames) return false;
  tape.frames.push({ controls: replayClone(controls), options: replayClone(options) });
  tape.endPlayer = replayClone(player);
  tape.elapsedSeconds = tape.frames.length / tape.stepHz;
  cameras.forEach((camera, index) => {
    const stat = tape.cameraStats[index] ?? (tape.cameraStats[index] = replayCameraStats(camera, index));
    const distance = replayFinite(camera.distance), visibility = replayFinite(camera.visibility);
    const angle = replayFinite(camera.sideAngle), side = Math.abs(angle) > 0.04 ? Math.sign(angle) : 0;
    stat.frames++;
    if (camera.blocked) stat.blockedFrames++;
    stat.distanceSum += distance;
    stat.minDistance = stat.minDistance === null ? distance : Math.min(stat.minDistance, distance);
    stat.maxDistance = stat.maxDistance === null ? distance : Math.max(stat.maxDistance, distance);
    stat.visibilitySum += visibility;
    if (side && stat._side && side !== stat._side) stat.sideSwitches++;
    if (side) stat._side = side;
    stat.angleMotion += Math.abs(angle - stat._angle);
    stat.maxSideAngle = Math.max(stat.maxSideAngle, Math.abs(angle));
    stat._angle = angle;
    if (camera.safetyReset) {
      stat.safetyResetFrames++;
      if (!stat._reset) stat.safetyResets++;
    }
    stat._reset = !!camera.safetyReset;
    if (camera.obstruction != null) {
      const id = String(camera.obstruction);
      stat.obstructions[id] = (stat.obstructions[id] || 0) + 1;
    }
  });
  if (tape.frames.length >= tape.maxFrames) {
    tape.status = 'complete'; tape.finishReason = 'capacity';
    return false;
  }
  return true;
}

export function finalizeRecording(tape, player = tape.endPlayer) {
  tape.endPlayer = replayClone(player);
  tape.elapsedSeconds = tape.frames.length / tape.stepHz;
  tape.status = 'complete';
  tape.finishReason ??= 'stopped';
  return tape;
}

export function createPlayback(tape) {
  if (tape?.schema !== 1 || !Array.isArray(tape.frames) || !Number.isFinite(tape.stepHz) || tape.stepHz <= 0) {
    throw new TypeError('Unsupported camera lab recording.');
  }
  // A copy keeps playback and the original capture independent of later UI changes.
  return { index: 0, initial: replayClone(tape.initial), endPlayer: replayClone(tape.endPlayer),
    frames: replayClone(tape.frames), stepHz: tape.stepHz, build: tape.build };
}

export function nextPlayback(playback) {
  if (playback.index >= playback.frames.length) return null;
  return replayClone(playback.frames[playback.index++]);
}

export function comparisonReport(tape) {
  const summaries = tape.cameraStats.map(stat => ({
    mode: stat.mode, frames: stat.frames, blockedFrames: stat.blockedFrames,
    blockedSeconds: stat.blockedFrames / tape.stepHz,
    averageDistance: stat.frames ? stat.distanceSum / stat.frames : null,
    minDistance: stat.minDistance, maxDistance: stat.maxDistance,
    averageSampledVisibility: stat.frames ? stat.visibilitySum / stat.frames : null,
    sideSwitches: stat.sideSwitches, safetyResets: stat.safetyResets,
    safetyResetFrames: stat.safetyResetFrames,
    sideAngleMotionDegrees: stat.angleMotion * 180 / Math.PI,
    maxSideAngleDegrees: stat.maxSideAngle * 180 / Math.PI,
    obstructionFrames: replayClone(stat.obstructions),
  }));
  return { schema: 1, build: tape.build, evidenceType: 'runtime telemetry',
    status: tape.status, finishReason: tape.finishReason, frames: tape.frames.length,
    stepHz: tape.stepHz, elapsedSeconds: tape.frames.length / tape.stepHz,
    sharedPlayerAndInput: true, initialPlayer: replayClone(tape.initial.player),
    finalPlayer: replayClone(tape.endPlayer), practice: !!tape.initial.practice,
    cameras: summaries,
    definitions: {
      blocked: 'The intended straight boom intersects geometry; side recovery may still have a clear view.',
      sampledVisibility: 'Fraction of three body sample rays without geometry occlusion; not visible pixel coverage.',
      safetyResets: 'Episodes where a moving subject required immediate radial placement after travel guard failure.',
      angleMotion: 'Total absolute lateral-recovery angle change, excluding the shared manual orientation.',
    },
    limitations: [
      'Telemetry does not establish comfort, visual quality, frame rate, audio quality or physical-device acceptance.',
      'The report does not identify whether the input was human or scripted; synthetic verification is labeled separately.',
      'Both views use the same movement simulation and orientation intent. Recovery offset never rotates movement input.',
    ] };
}
