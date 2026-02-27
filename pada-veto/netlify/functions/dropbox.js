exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Dropbox-API-Arg',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const targetUrl = event.headers['x-dropbox-url'];
    const authHeader = event.headers['authorization'];
    const dbxArg = event.headers['dropbox-api-arg'];
    const isJson = event.headers['content-type']?.includes('application/json');

    const fetchHeaders = {
      'Authorization': authHeader,
      'Content-Type': isJson ? 'application/json' : 'application/octet-stream',
    };
    if (dbxArg) fetchHeaders['Dropbox-API-Arg'] = dbxArg;

    const body = event.body
      ? (event.isBase64Encoded ? Buffer.from(event.body, 'base64') : event.body)
      : null;

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: fetchHeaders,
      body: body,
    });

    const contentType = response.headers.get('content-type') || '';
    let responseBody;
    let isBase64 = false;

    if (contentType.includes('application/json') || contentType.includes('text/')) {
      responseBody = await response.text();
    } else {
      const buffer = await response.arrayBuffer();
      responseBody = Buffer.from(buffer).toString('base64');
      isBase64 = true;
    }

    return {
      statusCode: response.status,
      headers: {
        ...headers,
        'Content-Type': contentType || 'application/octet-stream',
      },
      body: responseBody,
      isBase64Encoded: isBase64,
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
