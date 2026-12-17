(function () {
  let mediaRecorder = null;
  let activeStream = null;
  let chunks = [];
  let maxTimer = null;
  let startedAt = 0;

  function pickMimeType() {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
    ];
    for (let i = 0; i < candidates.length; i++) {
      if (MediaRecorder.isTypeSupported(candidates[i])) {
        return candidates[i];
      }
    }
    return '';
  }

  function cleanupTracks() {
    if (maxTimer) {
      clearTimeout(maxTimer);
      maxTimer = null;
    }
    if (activeStream) {
      activeStream.getTracks().forEach(function (track) {
        try {
          track.stop();
        } catch (e) {}
      });
      activeStream = null;
    }
    mediaRecorder = null;
  }

  async function startRecording(options) {
    const opts = options || {};
    const maxSeconds = opts.maxSeconds || 60;

    if (mediaRecorder && mediaRecorder.state === 'recording') {
      return { ok: true, alreadyRecording: true };
    }

    cleanupTracks();
    chunks = [];

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    activeStream = stream;
    const mimeType = pickMimeType();
    mediaRecorder = mimeType
      ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32000 })
      : new MediaRecorder(stream, { audioBitsPerSecond: 32000 });

    mediaRecorder.ondataavailable = function (event) {
      if (event.data && event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    mediaRecorder.onerror = function () {
      cleanupTracks();
      if (typeof opts.onError === 'function') {
        opts.onError('Ses yazilarken xeta bas verdi');
      }
    };

    startedAt = Date.now();
    mediaRecorder.start(250);

    maxTimer = setTimeout(function () {
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        stopRecording().then(function (result) {
          if (typeof opts.onAutoStop === 'function') {
            opts.onAutoStop(result);
          }
        });
      }
    }, maxSeconds * 1000);

    return { ok: true, mimeType: mediaRecorder.mimeType || mimeType || 'audio/webm' };
  }

  function stopRecording() {
    return new Promise(function (resolve) {
      if (!mediaRecorder || mediaRecorder.state === 'inactive') {
        cleanupTracks();
        resolve(null);
        return;
      }

      const recorder = mediaRecorder;
      const durationMs = Math.max(0, Date.now() - startedAt);

      recorder.onstop = function () {
        const finalType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: finalType });
        chunks = [];
        cleanupTracks();
        resolve({
          blob,
          mimeType: finalType,
          durationSec: Math.max(1, Math.round(durationMs / 1000)),
          extension: finalType.indexOf('mp4') !== -1 ? 'm4a' : finalType.indexOf('ogg') !== -1 ? 'ogg' : 'webm',
        });
      };

      try {
        recorder.stop();
      } catch (e) {
        cleanupTracks();
        resolve(null);
      }
    });
  }

  function cancelRecording() {
    chunks = [];
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.onstop = null;
      try {
        mediaRecorder.stop();
      } catch (e) {}
    }
    cleanupTracks();
  }

  async function uploadVoiceMessage(supabase, bucket, userId, recorded) {
    if (!recorded || !recorded.blob || recorded.blob.size === 0) {
      throw new Error('Ses fayli bosdur');
    }

    const filePath = `${userId}/${Date.now()}.${recorded.extension}`;
    const { error } = await supabase.storage
      .from(bucket)
      .upload(filePath, recorded.blob, {
        contentType: recorded.mimeType,
        upsert: false,
      });

    if (error) {
      throw new Error(error.message);
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return {
      path: filePath,
      url: data.publicUrl,
      durationSec: recorded.durationSec,
    };
  }

  window.PulTokVoice = {
    startRecording,
    stopRecording,
    cancelRecording,
    uploadVoiceMessage,
  };
})();
