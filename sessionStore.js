const EventEmitter = require('events');

class SQLiteSessionStore extends EventEmitter {
  constructor(sessionOps) {
    super();
    this.sessionOps = sessionOps;
  }

  async get(sessionId, callback) {
    try {
      const session = await this.sessionOps.getSession(sessionId);
      if (session) {
        callback(null, { userId: session.user_id });
      } else {
        callback(null, null);
      }
    } catch (err) {
      callback(err);
    }
  }

  async set(sessionId, session, callback) {
    try {
      const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      await this.sessionOps.createSession(sessionId, session.userId, expires);
      callback(null);
    } catch (err) {
      callback(err);
    }
  }

  async destroy(sessionId, callback) {
    try {
      await this.sessionOps.deleteSession(sessionId);
      callback(null);
    } catch (err) {
      callback(err);
    }
  }

  async touch(sessionId, session, callback) {
    try {
      const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      await this.sessionOps.createSession(sessionId, session.userId, expires);
      callback(null);
    } catch (err) {
      callback(err);
    }
  }
}

module.exports = SQLiteSessionStore;
