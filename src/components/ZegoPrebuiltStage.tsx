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

interface ZegoPrebuiltStageProps {
  mode: ZegoStageMode;
  roomId: string;
  userId: string;
  userName: string;
  userAvatarUrl?: string;
  isHost?: boolean;
  initialMicOn?: boolean;
  initialCameraOn?: boolean;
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
  showBottomControls = true,
  className = '',
  onJoinRoom,
  onLeaveRoom,
  onFallback,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [connecting, setConnecting] = useState(true);

  const onJoinRef = useRef(onJoinRoom);
  const onLeaveRef = useRef(onLeaveRoom);
  const onFallbackRef = useRef(onFallback);
  const initialMicRef = useRef(initialMicOn);
  const initialCamRef = useRef(initialCameraOn);

  const hasLeftRef = useRef(false);

  useEffect(() => {
    onJoinRef.current = onJoinRoom;
    onLeaveRef.current = onLeaveRoom;
    onFallbackRef.current = onFallback;
  }, [onJoinRoom, onLeaveRoom, onFallback]);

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
    let zp: ZegoUIKitPrebuilt | null = null;

    const cleanRoom = cleanZegoRoomId(roomId, 'pultok1');
    const cleanUid = cleanZegoUserId(userId);
    const cleanName = cleanZegoUserName(userName, 'Istifadeci');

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
      const isMobileDevice =
        typeof navigator !== 'undefined' &&
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

      zp.joinRoom({
        container,
        scenario,
        showPreJoinView: false,
        turnOnMicrophoneWhenJoining: canPublishMedia && initialMicRef.current,
        turnOnCameraWhenJoining: canPublishMedia && initialCamRef.current,
        useFrontFacingCamera: isMobileDevice,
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
          localMirror: true,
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
            setConnecting(false);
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
        window.clearTimeout(timer);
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
