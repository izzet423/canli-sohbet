import React, { useEffect, useRef, useState } from 'react';
import { ZegoUIKitPrebuilt } from '@zegocloud/zego-uikit-prebuilt';
import { Loader2 } from 'lucide-react';
import {
  cleanZegoRoomId,
  cleanZegoUserId,
  cleanZegoUserName,
  resolveZegoCredentials,
} from '../lib/zegocloud';

export type ZegoStageMode = 'voice' | 'live' | 'call';

interface ZegoPrebuiltInternal {
  express?: {
    muteMicrophone?: (mute: boolean) => boolean;
    mutePublishStreamAudio?: (stream: MediaStream, mute: boolean) => boolean;
    useFrontCamera?: (stream: MediaStream, enable: boolean) => Promise<boolean>;
  };
  core?: {
    muteMicrophone?: (mute: boolean) => unknown;
  };
  localStream?: MediaStream;
}

interface ZegoPrebuiltStageProps {
  mode: ZegoStageMode;
  roomId: string;
  userId: string;
  userName: string;
  userAvatarUrl?: string;
  isHost?: boolean;
  initialMicOn?: boolean;
  initialCameraOn?: boolean;
  cameraFacing?: 'user' | 'environment';
  showBottomControls?: boolean;
  className?: string;
  onJoinRoom?: () => void;
  onLeaveRoom?: () => void;
  onFallback?: () => void;
}

export const ZegoPrebuiltStage: React.FC<ZegoPrebuiltStageProps> = ({
  mode,
  roomId,
  userId,
  userName,
  userAvatarUrl,
  isHost = false,
  initialMicOn = false,
  initialCameraOn = false,
  cameraFacing = 'user',
  showBottomControls = true,
  className = '',
  onJoinRoom,
  onLeaveRoom,
  onFallback,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const zpRef = useRef<ZegoUIKitPrebuilt | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const hasJoinedRef = useRef(false);
  const [connecting, setConnecting] = useState(true);

  const onJoinRef = useRef(onJoinRoom);
  const onLeaveRef = useRef(onLeaveRoom);
  const onFallbackRef = useRef(onFallback);
  const initialMicRef = useRef(initialMicOn);
  const initialCamRef = useRef(initialCameraOn);
  const cameraFacingRef = useRef(cameraFacing);

  const hasLeftRef = useRef(false);

  useEffect(() => {
    onJoinRef.current = onJoinRoom;
    onLeaveRef.current = onLeaveRoom;
    onFallbackRef.current = onFallback;
    initialMicRef.current = initialMicOn;
    initialCamRef.current = initialCameraOn;
    cameraFacingRef.current = cameraFacing;
  }, [onJoinRoom, onLeaveRoom, onFallback, initialMicOn, initialCameraOn, cameraFacing]);

  useEffect(() => {
    const container = containerRef.current;
    const { appId, serverSecret, enabled } = resolveZegoCredentials();

    if (!container || !enabled) {
      setConnecting(false);
      onFallbackRef.current?.();
      return;
    }

    let isUnmounted = false;
    hasLeftRef.current = false;
    hasJoinedRef.current = false;
    localStreamRef.current = null;
    let zp: ZegoUIKitPrebuilt | null = null;

    const cleanRoom = cleanZegoRoomId(roomId, 'pultok1');
    const cleanUid = cleanZegoUserId(userId);
    const cleanName = cleanZegoUserName(userName, 'Istifadeci');

    const ensureLocalMicActive = (
      instance: ZegoUIKitPrebuilt | null,
      streamArg?: MediaStream | null
    ) => {
      if (!instance) return;
      const zpInternal = instance as unknown as ZegoPrebuiltInternal;
      const stream =
        streamArg || localStreamRef.current || zpInternal.localStream || null;
      if (stream) {
        localStreamRef.current = stream;
        stream.getAudioTracks().forEach((track) => {
          track.enabled = true;
        });
        try {
          zpInternal.express?.mutePublishStreamAudio?.(stream, false);
        } catch {
          // Ignore unsupported SDK call
        }
      }
      try {
        zpInternal.express?.muteMicrophone?.(false);
      } catch {
        // Ignore
      }
      try {
        zpInternal.core?.muteMicrophone?.(false);
      } catch {
        // Ignore
      }
    };

    try {
      const kitToken = ZegoUIKitPrebuilt.generateKitTokenForTest(
        appId,
        serverSecret,
        cleanRoom,
        cleanUid,
        cleanName,
        7200
      );

      zp = ZegoUIKitPrebuilt.create(kitToken);
      zpRef.current = zp;

      const scenario =
        mode === 'call'
          ? {
              mode: ZegoUIKitPrebuilt.OneONoneCall,
            }
          : mode === 'live'
          ? {
              mode: ZegoUIKitPrebuilt.LiveStreaming,
              config: {
                role: isHost
                  ? ZegoUIKitPrebuilt.Host
                  : ZegoUIKitPrebuilt.Audience,
                liveStreamingMode:
                  ZegoUIKitPrebuilt.LiveStreamingMode.RealTimeLive,
              },
            }
          : {
              mode: ZegoUIKitPrebuilt.GroupCall,
            };

      const canPublishMedia = mode === 'live' ? isHost : true;
      const shouldStartMicOn =
        canPublishMedia && (mode === 'live' ? isHost : initialMicRef.current);

      let micEnsureTimer1: number | null = null;
      let micEnsureTimer2: number | null = null;

      zp.joinRoom({
        container,
        scenario,
        showPreJoinView: false,
        turnOnMicrophoneWhenJoining: shouldStartMicOn,
        turnOnCameraWhenJoining: canPublishMedia && initialCamRef.current,
        useFrontFacingCamera: cameraFacingRef.current === 'user',
        showMyCameraToggleButton: showBottomControls && canPublishMedia,
        showMyMicrophoneToggleButton: showBottomControls && canPublishMedia,
        showAudioVideoSettingsButton: false,
        showScreenSharingButton: false,
        showTextChat: false,
        showUserList: false,
        showRoomDetailsButton: false,
        showLeavingView: false,
        showLeaveRoomConfirmDialog: false,
        showLayoutButton: false,
        showMoreButton: false,
        showPinButton: false,
        showNonVideoUser: true,
        showOnlyAudioUser: true,
        lowerLeftNotification: {
          showUserJoinAndLeave: false,
          showTextChat: false,
        },
        videoScreenConfig: {
          objectFit: 'cover',
          localMirror: cameraFacingRef.current === 'user',
        },
        onLocalStreamUpdated: (state, _streamId, stream) => {
          if (stream instanceof MediaStream) {
            localStreamRef.current = stream;
          }
          if (
            !isUnmounted &&
            shouldStartMicOn &&
            (state === 'created' || state === 'published')
          ) {
            ensureLocalMicActive(zp, stream instanceof MediaStream ? stream : null);
          }
        },
        onUserAvatarSetter: (userList) => {
          if (!userAvatarUrl) return;
          userList.forEach((u) => {
            if (u.userID === cleanUid && u.setUserAvatar) {
              u.setUserAvatar(userAvatarUrl);
            }
          });
        },
        onJoinRoom: () => {
          if (!isUnmounted) {
            hasJoinedRef.current = true;
            setConnecting(false);
            if (shouldStartMicOn) {
              ensureLocalMicActive(zp);
              micEnsureTimer1 = window.setTimeout(() => {
                if (!isUnmounted) ensureLocalMicActive(zp);
              }, 450);
              micEnsureTimer2 = window.setTimeout(() => {
                if (!isUnmounted) ensureLocalMicActive(zp);
              }, 1300);
            }
            onJoinRef.current?.();
          }
        },
        onLeaveRoom: () => {
          if (!isUnmounted && !hasLeftRef.current) {
            hasLeftRef.current = true;
            onLeaveRef.current?.();
          }
        },
        onReturnToHomeScreenClicked: () => {
          if (!isUnmounted && !hasLeftRef.current) {
            hasLeftRef.current = true;
            onLeaveRef.current?.();
          }
        },
      });

      const timer = window.setTimeout(() => {
        if (!isUnmounted) {
          setConnecting(false);
        }
      }, 1500);

      return () => {
        isUnmounted = true;
        hasJoinedRef.current = false;
        window.clearTimeout(timer);
        if (micEnsureTimer1) window.clearTimeout(micEnsureTimer1);
        if (micEnsureTimer2) window.clearTimeout(micEnsureTimer2);
        if (localStreamRef.current) {
          try {
            localStreamRef.current.getTracks().forEach((t) => t.stop());
          } catch {
            // Ignore track stop errors
          }
          localStreamRef.current = null;
        }
        if (zpRef.current === zp) {
          zpRef.current = null;
        }
        try {
          zp?.destroy();
        } catch {
          // Ignore teardown errors if room did not finish connecting
        }
      };
    } catch {
      setConnecting(false);
      onFallbackRef.current?.();
      return undefined;
    }
  }, [mode, roomId, userId, userName, userAvatarUrl, isHost, showBottomControls]);

  // Switch front/back camera dynamically on active ZEGOCLOUD stream without rejoining room
  useEffect(() => {
    const zp = zpRef.current as unknown as ZegoPrebuiltInternal | null;
    if (!zp || !hasJoinedRef.current) return;
    const stream = localStreamRef.current || zp.localStream;
    if (!stream || stream.getVideoTracks().length === 0) return;

    const useFront = cameraFacing === 'user';
    if (zp.express?.useFrontCamera) {
      void zp.express.useFrontCamera(stream, useFront).catch(() => {
        // Fallback track switch if device rejects facingMode constraint
      });
    }
  }, [cameraFacing]);

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      <div ref={containerRef} className="w-full h-full" />
      {connecting && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35 backdrop-blur-xs">
          <div className="px-3.5 py-2 rounded-full bg-black/70 border border-white/15 flex items-center gap-2 text-xs font-semibold text-white">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
            <span>Qoşulur...</span>
          </div>
        </div>
      )}
    </div>
  );
};
