module.exports = async (req, res) => {
  // Enable CORS with credentials
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    // Debug session information
    const cookies = req.headers.cookie;
    const allHeaders = req.headers;
    
    let sessionToken = null;
    if (cookies) {
      const sessionCookie = cookies.split(';').find(c => c.trim().startsWith('session='));
      if (sessionCookie) {
        sessionToken = sessionCookie.split('=')[1];
      }
    }

    res.status(200).json({
      message: 'Session debug info',
      cookies: cookies || 'No cookies received',
      sessionToken: sessionToken || 'No session token found',
      allHeaders: {
        cookie: allHeaders.cookie,
        origin: allHeaders.origin,
        host: allHeaders.host,
        'user-agent': allHeaders['user-agent']
      },
      method: req.method,
      url: req.url
    });
    
  } catch (error) {
    console.error('Debug session error:', error);
    res.status(500).json({ 
      error: 'Debug error',
      message: error.message 
    });
  }
};
