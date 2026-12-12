import { useEffect, useRef, useState } from 'react';
import { ZegoExpressEngine } from 'zego-express-engine-webrtc';
import {
  cleanZegoRoomId,
  cleanZegoUserId,
  cleanZegoUserName,
  generateZegoToken04Browser,
  getZegoPrimaryServerUrl,
  resolveZegoCredentials,
} from '../lib/zegocloud';

interface UseZegoVoiceRoomParams {
  roomId: string;
  userId: string;
  userName: string;
  isSeated: boolean;
  isMicActive: boolean;
  isCameraOn: boolean;
  cameraFacing?: 'user' | 'environment';
}

interface RemoteStreamEntry {
  streamID: string;
  userId: string;
  stream: MediaStream;
}

interface UseZegoVoiceRoomResult {
  localCameraStream: MediaStream | null;
  isSimulatedCam: boolean;
  remoteStreamsByUserId: Record<string, MediaStream>;
  remoteAudioStreams: { key: string; stream: MediaStream }[];
  zegoStatus: 'connecting' | 'connected' | 'fallback';
}

export function useZegoVoiceRoom({
  roomId,
  userId,
  userName,
  isSeated,
  isMicActive,
  isCameraOn,
  cameraFacing = 'user',
}: UseZegoVoiceRoomParams): UseZegoVoiceRoomResult {
  const [roomReady, setRoomReady] = useState(false);
  const [zegoFailed, setZegoFailed] = useState(false);
  const [localCameraStream, setLocalCameraStream] = useState<MediaStream | null>(
    null
  );
  const [isSimulatedCam, setIsSimulatedCam] = useState(false);
  const [remoteEntries, setRemoteEntries] = useState<RemoteStreamEntry[]>([]);

  const zgRef = useRef<ZegoExpressEngine | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const activePublishIdRef = useRef<string | null>(null);
  const pubSeqRef = useRef(0);
  const sessionSaltRef = useRef(Math.random().toString(36).slice(2, 6));
  const isMicActiveRef = useRef(isMicActive);
  isMicActiveRef.current = isMicActive;
  const cameraFacingRef = useRef(cameraFacing);
  cameraFacingRef.current = cameraFacing;

  const cleanRoom = cleanZegoRoomId(roomId);
  const cleanUser = cleanZegoUserId(userId);
  const cleanName = cleanZegoUserName(userName);

  // 1. Background connection to ZegoCloud Room using VITE_ZEGO_APP_ID & VITE_ZEGO_SERVER_SECRET
  useEffect(() => {
    const creds = resolveZegoCredentials();
    if (!creds.enabled) {
      setZegoFailed(true);
      setRoomReady(false);
      return;
    }

    let cancelled = false;
    setZegoFailed(false);
    setRoomReady(false);
    setRemoteEntries([]);

    const zg = new ZegoExpressEngine(
      creds.appId,
      getZegoPrimaryServerUrl(creds.appId)
    );
    zgRef.current = zg;

    try {
      zg.setLogConfig({ logLevel: 'error' });
    } catch {
      // Ignore if unsupported
    }

    const handleStreamUpdate = async (
      _roomID: string,
      updateType: 'ADD' | 'DELETE',
      streamList: Array<{ streamID: string; user: { userID: string } }>
    ) => {
      if (cancelled) return;

      if (updateType === 'ADD') {
        for (const item of streamList) {
          const remoteUid = cleanZegoUserId(item.user?.userID);
          if (!item.streamID || remoteUid === cleanUser) continue;
          try {
            const mediaStream = await zg.startPlayingStream(item.streamID, {
              audio: true,
              video: true,
            });
            if (cancelled) {
              try {
                zg.stopPlayingStream(item.streamID);
              } catch {
                // Ignore cleanup error
              }
              continue;
            }
            setRemoteEntries((prev) => {
              const filtered = prev.filter(
                (entry) => entry.streamID !== item.streamID
              );
              return [
                ...filtered,
                {
                  streamID: item.streamID,
                  userId: remoteUid,
                  stream: mediaStream,
                },
              ];
            });
          } catch (err) {
            console.warn('[ZegoVoiceRoom] startPlayingStream error:', err);
          }
        }
      } else if (updateType === 'DELETE') {
        const removedIds = new Set(streamList.map((s) => s.streamID));
        for (const sid of removedIds) {
          try {
            zg.stopPlayingStream(sid);
          } catch {
            // Ignore cleanup error
          }
        }
        setRemoteEntries((prev) =>
          prev.filter((entry) => !removedIds.has(entry.streamID))
        );
      }
    };

    const handleRoomStateUpdate = (
      _roomID: string,
      state: 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED',
      errorCode: number
    ) => {
      if (cancelled) return;
      if (state === 'CONNECTED' && errorCode === 0) {
        setZegoFailed(false);
        setRoomReady(true);
      } else if (state === 'DISCONNECTED' && errorCode !== 0) {
        console.warn('[ZegoVoiceRoom] disconnected errorCode:', errorCode);
      }
    };

    zg.on('roomStreamUpdate', handleStreamUpdate);
    zg.on('roomStateUpdate', handleRoomStateUpdate);

    (async () => {
      try {
        const token = await generateZegoToken04Browser(
          creds.appId,
          cleanUser,
          creds.serverSecret,
          7200,
          ''
        );
        if (cancelled) return;
        const ok = await zg.loginRoom(
          cleanRoom,
          token,
          { userID: cleanUser, userName: cleanName },
          { userUpdate: true }
        );
        if (cancelled) return;
        if (ok) {
          setZegoFailed(false);
          setRoomReady(true);
        } else {
          console.warn('[ZegoVoiceRoom] loginRoom returned false');
          setZegoFailed(true);
          setRoomReady(false);
        }
      } catch (err) {
        console.warn('[ZegoVoiceRoom] loginRoom failed:', err);
        if (!cancelled) {
          setZegoFailed(true);
          setRoomReady(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      setRoomReady(false);

      if (activePublishIdRef.current) {
        try {
          zg.stopPublishingStream(activePublishIdRef.current);
        } catch {
          // Ignore
        }
        activePublishIdRef.current = null;
      }

      if (localStreamRef.current) {
        try {
          zg.destroyStream(localStreamRef.current);
        } catch {
          localStreamRef.current.getTracks().forEach((t) => t.stop());
        }
        localStreamRef.current = null;
      }

      setRemoteEntries((prev) => {
        for (const entry of prev) {
          try {
            zg.stopPlayingStream(entry.streamID);
          } catch {
            // Ignore
          }
        }
        return [];
      });

      try {
        zg.off('roomStreamUpdate', handleStreamUpdate);
        zg.off('roomStateUpdate', handleRoomStateUpdate);
        zg.logoutRoom(cleanRoom);
        zg.destroyEngine();
      } catch {
        // Ignore teardown error
      }
      if (zgRef.current === zg) {
        zgRef.current = null;
      }
    };
  }, [cleanRoom, cleanUser, cleanName]);

  // 2. Publish/Stop local audio+video stream via Zego (or graceful browser fallback in preview)
  const shouldPublish = isSeated && (isMicActive || isCameraOn);

  useEffect(() => {
    let cancelled = false;

    const cleanupLocal = () => {
      const zg = zgRef.current;
      if (activePublishIdRef.current && zg) {
        try {
          zg.stopPublishingStream(activePublishIdRef.current);
        } catch {
          // Ignore
        }
        activePublishIdRef.current = null;
      }
      if (localStreamRef.current) {
        if (zg) {
          try {
            zg.destroyStream(localStreamRef.current);
          } catch {
            localStreamRef.current.getTracks().forEach((t) => t.stop());
          }
        } else {
          localStreamRef.current.getTracks().forEach((t) => t.stop());
        }
        localStreamRef.current = null;
      }
      setLocalCameraStream(null);
      setIsSimulatedCam(false);
    };

    if (!shouldPublish) {
      cleanupLocal();
      return;
    }

    const startLocalMedia = async () => {
      const zg = zgRef.current;
      const isMobileDevice =
        typeof navigator !== 'undefined' &&
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

      // Case A: Zego room is connected — capture & publish real multi-user stream
      if (zg && roomReady && !zegoFailed) {
        let captured: MediaStream | null = null;
        let simulatedFallback = false;

        try {
          const cameraConfig = isCameraOn
            ? isMobileDevice
              ? {
                  audio: true,
                  video: true,
                  facingMode: cameraFacingRef.current,
                  videoQuality: 2 as const,
                }
              : {
                  audio: true,
                  video: true,
                  facingMode: cameraFacingRef.current,
                }
            : {
                audio: true,
                video: false,
              };

          captured = await zg.createStream({
            camera: cameraConfig,
          });
        } catch (err) {
          console.warn('[ZegoVoiceRoom] createStream failed:', err);
          if (isCameraOn && navigator.mediaDevices?.getUserMedia) {
            try {
              captured = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: cameraFacingRef.current },
                audio: true,
              });
            } catch {
              try {
                captured = await navigator.mediaDevices.getUserMedia({
                  video: true,
                  audio: false,
                });
              } catch {
                captured = null;
              }
            }
          }
          if (!captured) {
            simulatedFallback = isCameraOn;
            try {
              captured = await zg.createStream({
                camera: { audio: true, video: false },
              });
            } catch {
              if (navigator.mediaDevices?.getUserMedia) {
                try {
                  captured = await navigator.mediaDevices.getUserMedia({
                    audio: true,
                    video: false,
                  });
                } catch {
                  captured = null;
                }
              } else {
                captured = null;
              }
            }
          }
        }

        // Guarantee local audio track is attached if mic is active
        if (
          !cancelled &&
          captured &&
          captured.getAudioTracks().length === 0 &&
          isMicActiveRef.current &&
          navigator.mediaDevices?.getUserMedia
        ) {
          try {
            const audioExtra = await navigator.mediaDevices.getUserMedia({
              audio: true,
              video: false,
            });
            audioExtra.getAudioTracks().forEach((track) => {
              captured?.addTrack(track);
            });
          } catch {
            // Audio permission unavailable
          }
        }

        if (cancelled) {
          if (captured) {
            try {
              zg.destroyStream(captured);
            } catch {
              captured.getTracks().forEach((t) => t.stop());
            }
          }
          return;
        }

        if (captured) {
          captured.getAudioTracks().forEach((t) => {
            t.enabled = isMicActiveRef.current;
          });
          localStreamRef.current = captured;

          pubSeqRef.current += 1;
          const streamID = `p_${cleanUser.slice(0, 14)}_${sessionSaltRef.current}_${pubSeqRef.current}`;
          try {
            zg.muteMicrophone(!isMicActiveRef.current);
            const started = zg.startPublishingStream(streamID, captured);
            if (started) {
              activePublishIdRef.current = streamID;
            }
            zg.muteMicrophone(!isMicActiveRef.current);
            zg.mutePublishStreamAudio(captured, !isMicActiveRef.current);
          } catch (err) {
            console.warn('[ZegoVoiceRoom] startPublishingStream error:', err);
          }

          if (isCameraOn && !simulatedFallback && captured.getVideoTracks().length > 0) {
            setLocalCameraStream(captured);
            setIsSimulatedCam(false);
          } else {
            setLocalCameraStream(null);
            setIsSimulatedCam(isCameraOn);
          }
          return;
        }

        if (isCameraOn) {
          setLocalCameraStream(null);
          setIsSimulatedCam(true);
        }
        return;
      }

      // Case B: Preview / offline fallback when Zego WS isn't connected
      if (!navigator.mediaDevices?.getUserMedia) {
        if (isCameraOn) {
          setLocalCameraStream(null);
          setIsSimulatedCam(true);
        }
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: isMicActiveRef.current,
            video: isCameraOn ? { facingMode: cameraFacingRef.current } : false,
          });
        } catch {
          if (!isCameraOn) throw new Error('Audio unavailable');
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: true,
          });
        }
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        stream.getAudioTracks().forEach((t) => {
          t.enabled = isMicActiveRef.current;
        });
        localStreamRef.current = stream;
        if (isCameraOn && stream.getVideoTracks().length > 0) {
          setLocalCameraStream(stream);
          setIsSimulatedCam(false);
        } else {
          setLocalCameraStream(null);
          setIsSimulatedCam(isCameraOn);
        }
      } catch {
        if (!cancelled && isCameraOn) {
          setLocalCameraStream(null);
          setIsSimulatedCam(true);
        }
      }
    };

    void startLocalMedia();

    return () => {
      cancelled = true;
      cleanupLocal();
    };
  }, [shouldPublish, isCameraOn, roomReady, zegoFailed, cleanUser]);

  // 3. Instant microphone mute/unmute without tearing down active camera stream
  useEffect(() => {
    const zg = zgRef.current;
    if (zg && roomReady) {
      try {
        zg.muteMicrophone(!isMicActive);
        if (localStreamRef.current) {
          zg.mutePublishStreamAudio(localStreamRef.current, !isMicActive);
        }
      } catch {
        // Ignore
      }
    }
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = isMicActive;
      });
    }
  }, [isMicActive, roomReady]);

  // 4. Switch front/back camera dynamically while seated with camera active
  useEffect(() => {
    if (!isCameraOn || !localStreamRef.current) return;
    const zg = zgRef.current;
    const stream = localStreamRef.current;
    if (zg && roomReady && !zegoFailed && stream.getVideoTracks().length > 0) {
      void zg.useFrontCamera(stream, cameraFacing === 'user').catch(() => {
        // Ignore if device has only one camera
      });
    }
  }, [cameraFacing, isCameraOn, roomReady, zegoFailed]);

  const remoteStreamsByUserId: Record<string, MediaStream> = {};
  for (const entry of remoteEntries) {
    remoteStreamsByUserId[entry.userId] = entry.stream;
  }

  const remoteAudioStreams = remoteEntries.map((entry) => ({
    key: entry.streamID,
    stream: entry.stream,
  }));

  const zegoStatus: 'connecting' | 'connected' | 'fallback' = zegoFailed
    ? 'fallback'
    : roomReady
    ? 'connected'
    : 'connecting';

  return {
    localCameraStream,
    isSimulatedCam,
    remoteStreamsByUserId,
    remoteAudioStreams,
    zegoStatus,
  };
}
