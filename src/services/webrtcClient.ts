import { apiRequest } from './apiClient';
import { getSocket } from './socketClient';

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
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
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: options.audio,
      video: options.video ? { facingMode: options.facingMode ?? 'user' } : false,
    });
  } catch {
    if (options.video && options.audio) {
      try {
        return await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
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
  const pc = new RTCPeerConnection({ iceServers });
  const sock = getSocket();
  const remoteStream = new MediaStream();

  if (localStream) {
    localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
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
