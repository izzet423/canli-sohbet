(function () {
  'use strict';

  try {
    if (typeof window === 'undefined' || typeof window.fetch !== 'function') return;
    if (window.__PULTOK_EGRESS_GUARD__) return;
    window.__PULTOK_EGRESS_GUARD__ = true;

    var TTL_MS = 15000;
    var MAX_CACHE_ENTRIES = 40;
    var WORKER_CACHE_ORIGIN = 'https://pultok-cache.izzetnovruzov898.workers.dev';
    var CACHEABLE_WORKER_PATHS = [
      '/rest/v1/rooms',
      '/rest/v1/game_results',
      '/rest/v1/quiz_results',
    ];
    var originalFetch = window.fetch.bind(window);
    var responseCache = new Map();
    var inFlight = new Map();

    function getHeaderValue(source, name) {
      try {
        if (!source) return '';
        if (typeof Headers !== 'undefined' && source instanceof Headers) {
          return source.get(name) || '';
        }
        if (Array.isArray(source)) {
          var lower = name.toLowerCase();
          for (var i = 0; i < source.length; i++) {
            var pair = source[i];
            if (pair && String(pair[0]).toLowerCase() === lower) {
              return String(pair[1] || '');
            }
          }
          return '';
        }
        if (typeof source === 'object') {
          var target = name.toLowerCase();
          var keys = Object.keys(source);
          for (var j = 0; j < keys.length; j++) {
            if (keys[j].toLowerCase() === target) {
              return String(source[keys[j]] || '');
            }
          }
        }
      } catch (_) {}
      return '';
    }

    function isTrackableRestGet(url, method) {
      if (method !== 'GET') return false;
      if (!url || typeof url !== 'string') return false;
      if (url.indexOf('/rest/v1/') === -1) return false;
      if (url.indexOf('/rpc/') !== -1) return false;
      if (url.indexOf('/auth/') !== -1) return false;
      if (url.indexOf('/storage/') !== -1) return false;
      if (url.indexOf('/realtime/') !== -1) return false;
      return true;
    }

    function buildWorkerCacheUrl(rawUrl) {
      try {
        if (!rawUrl || typeof rawUrl !== 'string') return null;
        var parsed = new URL(rawUrl, window.location.origin);
        if (parsed.origin === WORKER_CACHE_ORIGIN) return null;
        var pathname = parsed.pathname || '';
        var matched = false;
        for (var i = 0; i < CACHEABLE_WORKER_PATHS.length; i++) {
          var target = CACHEABLE_WORKER_PATHS[i];
          if (pathname === target || pathname.indexOf(target + '/') === 0) {
            matched = true;
            break;
          }
        }
        if (!matched) return null;
        return WORKER_CACHE_ORIGIN + pathname + (parsed.search || '') + (parsed.hash || '');
      } catch (_) {
        return null;
      }
    }

    function fetchWithWorkerFallback(input, init, isRequest, rangeHeader, preferHeader, acceptHeader) {
      try {
        if (rangeHeader || preferHeader) {
          return originalFetch(input, init);
        }
        var rawUrl =
          typeof input === 'string'
            ? input
            : typeof URL !== 'undefined' && input instanceof URL
              ? input.href
              : isRequest
                ? input.url
                : '';
        var workerUrl = buildWorkerCacheUrl(rawUrl);
        if (!workerUrl) {
          return originalFetch(input, init);
        }

        var apikey =
          getHeaderValue(init && init.headers, 'apikey') ||
          (isRequest ? getHeaderValue(input.headers, 'apikey') : '');
        var workerHeaders = {};
        if (apikey) workerHeaders.apikey = apikey;
        if (acceptHeader) workerHeaders.Accept = acceptHeader;

        return originalFetch(workerUrl, {
          method: 'GET',
          headers: workerHeaders,
        })
          .then(function (workerRes) {
            if (workerRes && workerRes.ok) {
              return workerRes;
            }
            return originalFetch(input, init);
          })
          .catch(function () {
            return originalFetch(input, init);
          });
      } catch (_) {
        return originalFetch(input, init);
      }
    }

    function pruneCache(now) {
      try {
        responseCache.forEach(function (entry, key) {
          if (!entry || now - entry.ts >= TTL_MS) {
            responseCache.delete(key);
          }
        });
        while (responseCache.size > MAX_CACHE_ENTRIES) {
          var oldestKey = responseCache.keys().next().value;
          if (oldestKey === undefined) break;
          responseCache.delete(oldestKey);
        }
      } catch (_) {}
    }

    window.fetch = function (input, init) {
      try {
        var isRequest = typeof Request !== 'undefined' && input instanceof Request;
        var method = String(
          (init && init.method) || (isRequest ? input.method : 'GET') || 'GET'
        ).toUpperCase();
        var url =
          typeof input === 'string'
            ? input
            : typeof URL !== 'undefined' && input instanceof URL
              ? input.href
              : isRequest
                ? input.url
                : '';

        if (!isTrackableRestGet(url, method)) {
          return originalFetch(input, init);
        }

        // Skip caching/dedup if the request carries an AbortSignal so cancellation semantics stay intact
        if ((init && init.signal) || (isRequest && input.signal)) {
          return originalFetch(input, init);
        }

        var accept =
          getHeaderValue(init && init.headers, 'accept') ||
          (isRequest ? getHeaderValue(input.headers, 'accept') : '');
        var prefer =
          getHeaderValue(init && init.headers, 'prefer') ||
          (isRequest ? getHeaderValue(input.headers, 'prefer') : '');
        var range =
          getHeaderValue(init && init.headers, 'range') ||
          (isRequest ? getHeaderValue(input.headers, 'range') : '');
        var cacheKey = url + '|' + accept + '|' + prefer + '|' + range;
        var now = Date.now();

        var cached = responseCache.get(cacheKey);
        if (cached && now - cached.ts < TTL_MS && cached.response) {
          try {
            return Promise.resolve(cached.response.clone());
          } catch (_) {
            responseCache.delete(cacheKey);
          }
        } else if (cached) {
          responseCache.delete(cacheKey);
        }

        var pending = inFlight.get(cacheKey);
        if (pending) {
          return pending.then(function (sharedResponse) {
            return sharedResponse.clone();
          });
        }

        var requestPromise = fetchWithWorkerFallback(
          input,
          init,
          isRequest,
          range,
          prefer,
          accept
        )
          .then(function (res) {
            inFlight.delete(cacheKey);
            try {
              if (res && res.ok) {
                pruneCache(Date.now());
                responseCache.set(cacheKey, {
                  ts: Date.now(),
                  response: res.clone(),
                });
                pruneCache(Date.now());
              }
            } catch (_) {}
            return res;
          })
          .catch(function (err) {
            inFlight.delete(cacheKey);
            throw err;
          });

        inFlight.set(cacheKey, requestPromise);

        return requestPromise.then(function (sharedResponse) {
          return sharedResponse.clone();
        });
      } catch (_) {
        return originalFetch(input, init);
      }
    };
  } catch (_) {}
})();
