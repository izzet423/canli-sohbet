import React, { memo, useCallback, useEffect, useRef } from 'react';
import { PhoneOff } from 'lucide-react';
import {
  cleanZegoRoomId,
  cleanZegoUserId,
  cleanZegoUserName,
} from '../lib/zegocloud';

export interface ZegoRoomContainerProps {
  roomID: string;
  userID: string;
  userName: string;
  isVideo: boolean;
  onLeave: () => void;
  scenarioMode?: 'one_on_one' | 'live_room';
  role?: 'host' | 'cohost';
  micOnWhenJoining?: boolean;
  appID?: number;
  serverSecret?: string;
  showHangUpButton?: boolean;
  hangUpLabel?: string;
  leaveControlRef?: React.MutableRefObject<(() => void) | null>;
  destroyOnlyRef?: React.MutableRefObject<(() => void) | null>;
  micControlRef?: React.MutableRefObject<((open: boolean) => void) | null>;
  camControlRef?: React.MutableRefObject<((open: boolean) => void) | null>;
  commandControlRef?: React.MutableRefObject<((command: string) => Promise<boolean>) | null>;
  onInRoomCommand?: (fromUser: { userID: string; userName?: string }, command: string) => void;
  onLocalStreamUpdate?: (stream: MediaStream | null) => void;
  onRemoteStreamsUpdate?: (streams: Record<string, MediaStream>) => void;
  suppressErrorAlert?: boolean;
  onJoined?: () => void;
  onError?: (message: string) => void;
  className?: string;
}

interface ZegoPrebuiltInstance {
  destroy?: () => void;
  localStream?: MediaStream;
  sendInRoomCommand?: (command: string, toUserIDs: string[]) => Promise<boolean>;
  express?: {
    mutePublishStreamAudio?: (stream: MediaStream, mute: boolean) => Promise<boolean> | boolean;
    mutePublishStreamVideo?: (stream: MediaStream, mute: boolean) => Promise<boolean> | boolean;
    sendBroadcastMessage?: (roomID: string, message: string) => Promise<unknown>;
  };
}

interface ZegoRemoteStreamInfo {
  streamID?: string;
  media?: MediaStream;
  cameraStatus?: string;
  micStatus?: string;
}

interface ZegoRemoteUserEntry {
  userID?: string;
  userName?: string;
  streamList?: ZegoRemoteStreamInfo[];
}

const ZegoRoomContainerInner: React.FC<ZegoRoomContainerProps> = ({
  roomID,
  userID,
  userName,
  isVideo,
  onLeave,
  scenarioMode = 'one_on_one',
  role = 'cohost',
  micOnWhenJoining = true,
  appID,
  serverSecret,
  showHangUpButton = false,
  hangUpLabel = 'Bitir',
  leaveControlRef,
  destroyOnlyRef,
  micControlRef,
  camControlRef,
  commandControlRef,
  onInRoomCommand,
  onLocalStreamUpdate,
  onRemoteStreamsUpdate,
  suppressErrorAlert = false,
  onJoined,
  onError,
  className = 'w-full h-full relative',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const zegoRef = useRef<ZegoPrebuiltInstance | null>(null);
  const prebuiltClassRef = useRef<{ core?: { remoteUserList?: ZegoRemoteUserEntry[]; localStream?: MediaStream }; _instance?: ZegoPrebuiltInstance } | null>(null);
  const joinedRoomRef = useRef<string | null>(null);
  const lastRemoteSigRef = useRef<string>('');

  const latestPropsRef = useRef({
    userID,
    userName,
    isVideo,
    onLeave,
    scenarioMode,
    role,
    micOnWhenJoining,
    appID,
    serverSecret,
    suppressErrorAlert,
    onJoined,
    onError,
    onInRoomCommand,
    onLocalStreamUpdate,
    onRemoteStreamsUpdate,
  });
  latestPropsRef.current = {
    userID,
    userName,
    isVideo,
    onLeave,
    scenarioMode,
    role,
    micOnWhenJoining,
    appID,
    serverSecret,
    suppressErrorAlert,
    onJoined,
    onError,
    onInRoomCommand,
    onLocalStreamUpdate,
    onRemoteStreamsUpdate,
  };

  const syncRemoteStreams = useCallback(() => {
    const callback = latestPropsRef.current.onRemoteStreamsUpdate;
    if (!callback) return;
    const remoteList = prebuiltClassRef.current?.core?.remoteUserList || [];
    const nextStreams: Record<string, MediaStream> = {};
    const sigParts: string[] = [];

    for (const user of remoteList) {
      const uid = user?.userID;
      if (!uid) continue;
      const streamInfo = user.streamList?.[0];
      const media = streamInfo?.media;
      if (media && media instanceof MediaStream) {
        nextStreams[uid] = media;
        const vidCount = media.getVideoTracks().length;
        const audCount = media.getAudioTracks().length;
        sigParts.push(`${uid}:${media.id}:${streamInfo?.cameraStatus || ''}:${vidCount}:${audCount}`);
      }
    }

    const sig = sigParts.sort().join('|');
    if (sig !== lastRemoteSigRef.current) {
      lastRemoteSigRef.current = sig;
      callback(nextStreams);
    }
  }, []);

  const destroySilently = useCallback(() => {
    const instance = zegoRef.current;
    zegoRef.current = null;
    joinedRoomRef.current = null;
    lastRemoteSigRef.current = '';
    if (instance) {
      try {
        instance.destroy?.();
      } catch {
        // Ignore Zego teardown errors
      }
    }
    latestPropsRef.current.onLocalStreamUpdate?.(null);
    latestPropsRef.current.onRemoteStreamsUpdate?.({});
  }, []);

  const handleLeave = useCallback(() => {
    destroySilently();
    latestPropsRef.current.onLeave?.();
  }, [destroySilently]);

  const setMicEnabled = useCallback((shouldOpen: boolean, attempt = 0) => {
    const container = containerRef.current;
    if (container) {
      // ZegoUIKitPrebuilt desktop (.QYvze2FiFrLlotTk5Iz7) and mobile (.C0wMDtOrzky7Wnyaz9dc) mic button
      const micBtn = container.querySelector(
        '.QYvze2FiFrLlotTk5Iz7, .C0wMDtOrzky7Wnyaz9dc'
      ) as HTMLElement | null;
      if (micBtn) {
        const isClosed =
          micBtn.classList.contains('j23D63w5gwHErsetyquC') ||
          micBtn.classList.contains('h2M8QwerO1XmsfrZlpv6');
        if ((shouldOpen && isClosed) || (!shouldOpen && !isClosed)) {
          micBtn.click();
        }
        return;
      }
    }

    const instance = zegoRef.current;
    const stream = instance?.localStream || prebuiltClassRef.current?.core?.localStream;
    if (stream && instance?.express?.mutePublishStreamAudio) {
      try {
        void instance.express.mutePublishStreamAudio(stream, !shouldOpen);
        return;
      } catch {
        // Ignore fallback mute error
      }
    }

    if (attempt < 5 && zegoRef.current) {
      window.setTimeout(() => {
        setMicEnabled(shouldOpen, attempt + 1);
      }, 250);
    }
  }, []);

  const setCameraEnabled = useCallback((shouldOpen: boolean, attempt = 0) => {
    const container = containerRef.current;
    if (container) {
      // ZegoUIKitPrebuilt desktop (.Wlqv8YhEAE9OzBkKuKjg) and mobile (.vRquhHEw1NuIH8ayLeI4) camera button
      const camBtn = container.querySelector(
        '.Wlqv8YhEAE9OzBkKuKjg, .vRquhHEw1NuIH8ayLeI4'
      ) as HTMLElement | null;
      if (camBtn) {
        const isClosed =
          camBtn.classList.contains('j23D63w5gwHErsetyquC') ||
          camBtn.classList.contains('p0ipZRgpbtCmxvtUNWQe');
        if ((shouldOpen && isClosed) || (!shouldOpen && !isClosed)) {
          camBtn.click();
        }
        return;
      }
    }

    const instance = zegoRef.current;
    const stream = instance?.localStream || prebuiltClassRef.current?.core?.localStream;
    if (stream && instance?.express?.mutePublishStreamVideo) {
      try {
        void instance.express.mutePublishStreamVideo(stream, !shouldOpen);
        return;
      } catch {
        // Ignore fallback camera error
      }
    }

    if (attempt < 5 && zegoRef.current) {
      window.setTimeout(() => {
        setCameraEnabled(shouldOpen, attempt + 1);
      }, 250);
    }
  }, []);

  const sendRoomCommand = useCallback(async (command: string): Promise<boolean> => {
    const instance = zegoRef.current;
    if (!instance) return false;
    let delivered = false;

    if (instance.sendInRoomCommand) {
      try {
        delivered = await instance.sendInRoomCommand(command, []);
      } catch {
        delivered = false;
      }
    }

    if (!delivered && instance.express?.sendBroadcastMessage && joinedRoomRef.current) {
      try {
        const cleanRoom = cleanZegoRoomId(joinedRoomRef.current, 'pultok1');
        await instance.express.sendBroadcastMessage(cleanRoom, command);
        delivered = true;
      } catch {
        // Ignore fallback broadcast error
      }
    }

    return delivered;
  }, []);

  if (leaveControlRef) {
    leaveControlRef.current = handleLeave;
  }
  if (destroyOnlyRef) {
    destroyOnlyRef.current = destroySilently;
  }
  if (micControlRef) {
    micControlRef.current = setMicEnabled;
  }
  if (camControlRef) {
    camControlRef.current = setCameraEnabled;
  }
  if (commandControlRef) {
    commandControlRef.current = sendRoomCommand;
  }

  // Clean teardown when component actually unmounts from DOM
  useEffect(() => {
    return () => {
      destroySilently();
    };
  }, [destroySilently]);

  // STRICT RULE: Depend ONLY on [roomID] and NEVER call zp.destroy() inside this effect's cleanup on re-render.
  useEffect(() => {
    if (!roomID) return;
    if (zegoRef.current) return;
    if (joinedRoomRef.current === roomID) return;
    joinedRoomRef.current = roomID;

    let timer: number | null = null;
    let streamSyncTimer: number | null = null;

    const initRoom = async () => {
      const container = containerRef.current;
      if (!container) {
        joinedRoomRef.current = null;
        return;
      }

      try {
        const { ZegoUIKitPrebuilt } = await import('@zegocloud/zego-uikit-prebuilt');
        if (zegoRef.current || joinedRoomRef.current !== roomID || !containerRef.current) return;

        prebuiltClassRef.current = ZegoUIKitPrebuilt as unknown as typeof prebuiltClassRef.current;

        // Clear any leftover singleton instance from a previous closed room
        if (ZegoUIKitPrebuilt.core && (ZegoUIKitPrebuilt as unknown as { _instance?: ZegoPrebuiltInstance })._instance) {
          try {
            (ZegoUIKitPrebuilt as unknown as { _instance?: ZegoPrebuiltInstance })._instance?.destroy?.();
          } catch {
            // Ignore leftover destroy error
          }
        }

        if (navigator.mediaDevices?.getUserMedia) {
          try {
            const mediaProbe = await navigator.mediaDevices.getUserMedia({
              audio: true,
              video: true,
            });
            mediaProbe.getTracks().forEach((track) => track.stop());
          } catch {
            try {
              const audioProbe = await navigator.mediaDevices.getUserMedia({ audio: true });
              audioProbe.getTracks().forEach((track) => track.stop());
            } catch {
              // Permission declined or device unavailable; proceed with joinRoom
            }
          }
        }

        const propsSnapshot = latestPropsRef.current;
        const resolvedAppId = 1609394970;
        const resolvedSecret = 'b0771341b00bfb881c244a558802023a';

        const cleanRoomID = cleanZegoRoomId(roomID, 'pultok1');
        const cleanUserID = `${cleanZegoUserId(propsSnapshot.userID)}_${Math.floor(Math.random() * 10000)}`;
        const cleanUserName = cleanZegoUserName(propsSnapshot.userName, 'Istifadeci');

        const kitToken = ZegoUIKitPrebuilt.generateKitTokenForTest(
          resolvedAppId,
          resolvedSecret,
          cleanRoomID,
          cleanUserID,
          cleanUserName
        );

        const zp = ZegoUIKitPrebuilt.create(kitToken) as ZegoPrebuiltInstance & {
          joinRoom: (cfg: Record<string, unknown>) => void;
        };

        if (zegoRef.current || joinedRoomRef.current !== roomID || !containerRef.current) {
          return;
        }
        zegoRef.current = zp;

        const isLiveRoom = propsSnapshot.scenarioMode === 'live_room';
        const scenario = isLiveRoom
          ? {
              mode: ZegoUIKitPrebuilt.GroupCall,
            }
          : {
              mode: ZegoUIKitPrebuilt.OneONoneCall,
            };

        try {
          zp.joinRoom({
            container: containerRef.current,
            scenario,
            showPreJoinView: false,
            turnOnCameraWhenJoining: true,
            turnOnMicrophoneWhenJoining: true,
            showMyCameraToggleButton: true,
            showMyMicrophoneToggleButton: true,
            showAudioVideoSettingsButton: true,
            showScreenSharingButton: false,
            showLeavingView: false,
            showLeaveRoomConfirmDialog: false,
            showRoomDetailsButton: false,
            showTextChat: false,
            showUserList: false,
            ...(isLiveRoom
              ? {
                  showNonVideoUser: true,
                  showOnlyAudioUser: true,
                }
              : {}),
            showLayoutButton: false,
            layout: isLiveRoom ? 'Grid' : undefined,
            onJoinRoom: () => {
              latestPropsRef.current.onJoined?.();
              syncRemoteStreams();
            },
            onLocalStreamUpdated: (
              state: 'created' | 'published' | 'stopped',
              _streamId: string,
              stream?: MediaStream
            ) => {
              if (state === 'stopped') {
                latestPropsRef.current.onLocalStreamUpdate?.(null);
              } else {
                const activeStream = stream || zp.localStream || null;
                latestPropsRef.current.onLocalStreamUpdate?.(activeStream);
              }
            },
            onCameraStateUpdated: (state: 'ON' | 'OFF') => {
              if (state === 'OFF') {
                latestPropsRef.current.onLocalStreamUpdate?.(null);
              } else if (zp.localStream) {
                latestPropsRef.current.onLocalStreamUpdate?.(zp.localStream);
              }
            },
            onStreamUpdate: () => {
              syncRemoteStreams();
            },
            onUserJoin: () => {
              window.setTimeout(syncRemoteStreams, 400);
            },
            onUserLeave: () => {
              syncRemoteStreams();
            },
            onInRoomCommandReceived: (
              fromUser: { userID: string; userName?: string },
              command: string
            ) => {
              latestPropsRef.current.onInRoomCommand?.(fromUser, command);
            },
            onInRoomMessageReceived: (messageInfo: {
              fromUser?: { userID: string; userName?: string };
              message?: string;
            }) => {
              if (messageInfo?.message && messageInfo.fromUser) {
                latestPropsRef.current.onInRoomCommand?.(messageInfo.fromUser, messageInfo.message);
              }
            },
            onLeaveRoom: () => {
              if (zegoRef.current) {
                handleLeave();
              }
            },
          });

          if (latestPropsRef.current.onRemoteStreamsUpdate) {
            streamSyncTimer = window.setInterval(syncRemoteStreams, 1200);
          }
        } catch (joinErr) {
          const errMsg = joinErr instanceof Error ? joinErr.message : String(joinErr);
          if (!latestPropsRef.current.suppressErrorAlert) {
            try {
              window.alert(`ZEGOCLOUD Join Error: ${errMsg}`);
            } catch {}
          }
          latestPropsRef.current.onError?.(errMsg);
        }
      } catch (err) {
        joinedRoomRef.current = null;
        const msg = err instanceof Error ? err.message : String(err);
        if (!latestPropsRef.current.suppressErrorAlert) {
          try {
            window.alert(`ZEGOCLOUD Init Error: ${msg}`);
          } catch {}
        }
        latestPropsRef.current.onError?.(`ZEGOCLOUD xətası: ${msg}`);
      }
    };

    timer = window.setTimeout(() => {
      void initRoom();
    }, 450);

    return () => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }
      if (streamSyncTimer !== null) {
        window.clearInterval(streamSyncTimer);
      }
    };
  }, [roomID, handleLeave, syncRemoteStreams]);

  return (
    <div className={className}>
      <div ref={containerRef} className="w-full h-full min-h-0 overflow-hidden" />
      {showHangUpButton && (
        <button
          type="button"
          onClick={handleLeave}
          aria-label="Zəngi bitir"
          className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30 min-h-[48px] px-6 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold inline-flex items-center gap-2 shadow-[0_8px_28px_rgba(225,29,72,0.5)] cursor-pointer transition-transform active:scale-95"
        >
          <PhoneOff className="w-5 h-5" />
          <span>{hangUpLabel}</span>
        </button>
      )}
    </div>
  );
};

// Memoize strictly on roomID & className so parent billing timers / state updates NEVER re-render ZegoRoomContainer
export const ZegoRoomContainer = memo(
  ZegoRoomContainerInner,
  (prev, next) => prev.roomID === next.roomID && prev.className === next.className
);
