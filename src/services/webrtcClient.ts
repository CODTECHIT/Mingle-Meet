import { getSocket } from './socketClient';

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export async function startLocalMedia(options: { audio: boolean; video: boolean; facingMode?: 'user' | 'environment' }): Promise<MediaStream | null> {
  if (!navigator.mediaDevices?.getUserMedia) return null;
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: options.audio,
      video: options.video ? { facingMode: options.facingMode ?? 'user' } : false,
    });
  } catch {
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
): RTCPeerConnection {
  const pc = new RTCPeerConnection(ICE_SERVERS);
  const sock = getSocket();

  if (localStream) {
    localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
  }

  pc.ontrack = (event) => {
    if (event.streams?.[0]) {
      onRemoteStream(event.streams[0]);
    }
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
