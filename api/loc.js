// Posizione approssimata dalla connessione (IP) letta dagli header di Vercel: nessun permesso GPS, nessun servizio esterno, nulla viene salvato.
module.exports = (req, res) => {
  const la = parseFloat(req.headers['x-vercel-ip-latitude']), lo = parseFloat(req.headers['x-vercel-ip-longitude']);
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).json(isFinite(la) && isFinite(lo) ? { lat: la, lon: lo } : {});
};
