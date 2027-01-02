import { apiRequest } from './apiClient';
import { getSocket } from './socketClient';

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

let cachedIceServers: RTCIceServer[] | null = null;

export async function fetchIceServers(): Promise<RTCIceServer[]> {
  if (cachedIceServers) return cachedIceServers;
  try {
    const res = await apiRequest<{ iceServers?: RTCIceServer[] }>('/calls/ice-servers');
    if (Array.isArray(res.iceServers) && res.iceServers.length > 0) {
      cachedIceServers = res.iceServers;
      return res.iceServers;
    }
  } catch {
    // fallback to default STUN servers
  }
  return DEFAULT_ICE_SERVERS;
}

export async function startLocalMedia(options: {
  audio: boolean;
  video: boolean;
  facingMode?: 'user' | 'environment';
}): Promise<MediaStream | null> {
  if (!navigator.mediaDevices?.getUserMedia) return null;
  const audioConstraints: MediaTrackConstraints | boolean = options.audio
    ? {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: 48000,
        channelCount: 1,
      }
    : false;
  const videoConstraints: MediaTrackConstraints | boolean = options.video
    ? {
        width: { ideal: 1280, min: 640 },
        height: { ideal: 720, min: 480 },
        frameRate: { ideal: 30, max: 30 },
        facingMode: options.facingMode ?? 'user',
      }
    : false;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: audioConstraints,
      video: videoConstraints,
    });
    stream.getAudioTracks().forEach((t) => {
      try {
        t.contentHint = 'speech';
      } catch {
        // ignore unsupported contentHint
      }
    });
    stream.getVideoTracks().forEach((t) => {
      try {
        t.contentHint = 'motion';
      } catch {
        // ignore unsupported contentHint
      }
    });
    return stream;
  } catch {
    if (options.video) {
      try {
        return await navigator.mediaDevices.getUserMedia({
          audio: options.audio,
          video: true,
        });
      } catch {
        // fallback to audio-only below
      }
    }
    if (options.video && options.audio) {
      try {
        return await navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: false });
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach((track) => track.stop());
}

export function createCallPeerConnection(
  partnerUserId: string,
  localStream: MediaStream | null,
  onRemoteStream: (stream: MediaStream) => void,
  onIceCandidate?: (candidate: RTCIceCandidate) => void,
  wantVideo = false,
  iceServers: RTCIceServer[] = DEFAULT_ICE_SERVERS,
): RTCPeerConnection {
  const pc = new RTCPeerConnection({
    iceServers,
    bundlePolicy: 'max-bundle',
    rtcpMuxPolicy: 'require',
    iceCandidatePoolSize: 4,
  });
  const sock = getSocket();
  const remoteStream = new MediaStream();

  if (localStream) {
    localStream.getTracks().forEach((track) => {
      const sender = pc.addTrack(track, localStream);
      if (track.kind === 'audio') {
        try {
          const params = sender.getParameters();
          if (!params.encodings || params.encodings.length === 0) {
            params.encodings = [{}];
          }
          params.encodings[0].maxBitrate = 48000;
          void sender.setParameters(params).catch(() => {});
        } catch {
          // ignore unsupported bitrate tuning
        }
      } else if (track.kind === 'video') {
        try {
          const params = sender.getParameters();
          if (!params.encodings || params.encodings.length === 0) {
            params.encodings = [{}];
          }
          params.encodings[0].maxBitrate = 1_800_000;
          params.encodings[0].maxFramerate = 30;
          params.degradationPreference = 'maintain-resolution';
          void sender.setParameters(params).catch(() => {});
        } catch {
          // ignore unsupported video bitrate tuning
        }
      }
    });
  }

  const hasLocalAudio = Boolean(localStream && localStream.getAudioTracks().length > 0);
  const hasLocalVideo = Boolean(localStream && localStream.getVideoTracks().length > 0);
  if (!hasLocalAudio) {
    pc.addTransceiver('audio', { direction: 'recvonly' });
  }
  if (wantVideo && !hasLocalVideo) {
    pc.addTransceiver('video', { direction: 'recvonly' });
  }

  pc.ontrack = (event) => {
    if (event.streams?.[0]) {
      event.streams[0].getTracks().forEach((t) => {
        if (!remoteStream.getTracks().some((existing) => existing.id === t.id)) {
          remoteStream.addTrack(t);
        }
      });
    } else if (event.track) {
      if (!remoteStream.getTracks().some((existing) => existing.id === event.track.id)) {
        remoteStream.addTrack(event.track);
      }
    }
    onRemoteStream(remoteStream);
  };

  pc.onicecandidate = (event) => {
    if (!event.candidate) return;
    onIceCandidate?.(event.candidate);
    if (sock && sock.connected) {
      sock.emit('call:signal', {
        toUserId: partnerUserId,
        signal: { type: 'ice', candidate: event.candidate },
      });
    }
  };

  return pc;
}
