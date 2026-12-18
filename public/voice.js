(function () {
  var activeRecorder = null;
  var activeStream = null;
  var audioChunks = [];
  var isCancelled = false;
  var startedAtMs = 0;
  var activePlaybackAudio = null;
  var activePlaybackUrl = '';

  function getBestMimeType() {
    if (typeof MediaRecorder === 'undefined') return '';
    var candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
      'audio/mpeg',
    ];
    for (var i = 0; i < candidates.length; i++) {
      try {
        if (MediaRecorder.isTypeSupported(candidates[i])) {
          return candidates[i];
        }
      } catch (e) {}
    }
    return '';
  }

  function resolveExt(mimeType) {
    var clean = String(mimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
    if (clean.indexOf('mp4') !== -1) return 'mp4';
    if (clean.indexOf('mpeg') !== -1) return 'mp3';
    if (clean.indexOf('ogg') !== -1) return 'ogg';
    return 'webm';
  }

  function startRecording(options) {
    var opts = options || {};
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      return Promise.reject(new Error('Bu brauzerdə səsli mesaj yazma dəstəklənmir.'));
    }

    if (activeRecorder && activeRecorder.state !== 'inactive') {
      return Promise.reject(new Error('Səs yazma artıq aktivdir.'));
    }

    return navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then(function (stream) {
        activeStream = stream;
        var mimeType = getBestMimeType();
        var recorder = mimeType
          ? new MediaRecorder(stream, { mimeType: mimeType })
          : new MediaRecorder(stream);

        audioChunks = [];
        isCancelled = false;
        startedAtMs = Date.now();

        recorder.ondataavailable = function (ev) {
          if (ev.data && ev.data.size > 0) {
            audioChunks.push(ev.data);
          }
        };

        recorder.onstop = function () {
          try {
            stream.getTracks().forEach(function (t) {
              t.stop();
            });
          } catch (e) {}
          activeStream = null;
          activeRecorder = null;

          if (isCancelled) {
            audioChunks = [];
            isCancelled = false;
            if (typeof opts.onCancel === 'function') opts.onCancel();
            return;
          }

          var durationSec = Math.max(1, Math.round((Date.now() - startedAtMs) / 1000));
          var resolvedMime = String(recorder.mimeType || mimeType || 'audio/webm')
            .split(';')[0]
            .trim()
            .toLowerCase();
          var ext = resolveExt(resolvedMime);
          var blob = new Blob(audioChunks, { type: resolvedMime || 'audio/webm' });
          audioChunks = [];

          if (blob.size < 100) {
            if (typeof opts.onError === 'function') {
              opts.onError('Səs qeydə alınmadı. Mikrofonu yoxlayıb yenidən cəhd edin.');
            }
            return;
          }

          var file = new File([blob], 'voice_' + Date.now() + '.' + ext, {
            type: resolvedMime || 'audio/webm',
          });

          if (typeof opts.onComplete === 'function') {
            opts.onComplete({
              file: file,
              blob: blob,
              ext: ext,
              mimeType: resolvedMime || 'audio/webm',
              durationSec: durationSec,
            });
          }
        };

        activeRecorder = recorder;
        recorder.start(250);
        return recorder;
      });
  }

  function stopRecording(cancel) {
    isCancelled = Boolean(cancel);
    var rec = activeRecorder;
    if (rec && rec.state !== 'inactive') {
      try {
        if (typeof rec.requestData === 'function') rec.requestData();
      } catch (e) {}
      try {
        rec.stop();
      } catch (e) {}
    } else if (activeStream) {
      try {
        activeStream.getTracks().forEach(function (t) {
          t.stop();
        });
      } catch (e) {}
      activeStream = null;
    }
  }

  function playAudio(url, onStateChange) {
    if (!url) return null;
    if (activePlaybackAudio && activePlaybackUrl === url && !activePlaybackAudio.paused) {
      activePlaybackAudio.pause();
      if (typeof onStateChange === 'function') onStateChange('paused');
      return activePlaybackAudio;
    }
    if (activePlaybackAudio) {
      try {
        activePlaybackAudio.pause();
      } catch (e) {}
    }
    var audio = new Audio(url);
    activePlaybackAudio = audio;
    activePlaybackUrl = url;
    audio.onended = function () {
      if (typeof onStateChange === 'function') onStateChange('ended');
    };
    audio.play().catch(function () {
      if (typeof onStateChange === 'function') onStateChange('error');
    });
    if (typeof onStateChange === 'function') onStateChange('playing');
    return audio;
  }

  window.PulTokVoice = {
    startRecording: startRecording,
    stopRecording: stopRecording,
    cancelRecording: function () {
      stopRecording(true);
    },
    isRecording: function () {
      return Boolean(activeRecorder && activeRecorder.state === 'recording');
    },
    playAudio: playAudio,
    stopPlayback: function () {
      if (activePlaybackAudio) {
        try {
          activePlaybackAudio.pause();
        } catch (e) {}
        activePlaybackAudio = null;
        activePlaybackUrl = '';
      }
    },
  };
})();
