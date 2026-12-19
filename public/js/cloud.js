// Сайтын сервертэй ярих хэсэг. Өгөгдлийн санд хөтчөөс шууд хандахгүй.
(function () {
  window.Cloud = {
    // { ok, status, body }. status 0 бол интернэт алга.
    async call(path, body, token) {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 45000);
      try {
        const res = await fetch(path, {
          method: "POST",
          headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify(body || {}),
          signal: ctl.signal,
        });
        let data = null;
        try { data = await res.json(); } catch { /* хоосон */ }
        return { ok: res.ok && Boolean(data), status: res.status, body: data || {} };
      } catch {
        return { ok: false, status: 0, body: {} };
      } finally {
        clearTimeout(timer);
      }
    },
  };
})();
