/**
 * Minimal SSE broadcaster.
 * Keeps a Set of active Express response objects and writes events to all of them.
 */

const clients = new Set();

/**
 * Register a new SSE client response.
 * Automatically removes the client when the connection closes.
 */
export const addClient = (res) => {
  clients.add(res);
  res.on('close', () => clients.delete(res));
};

/**
 * Broadcast a JSON payload to every connected client.
 * @param {object} payload
 */
export const broadcast = (payload) => {
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    try {
      res.write(data);
    } catch {
      clients.delete(res);
    }
  }
};

export const clientCount = () => clients.size;
