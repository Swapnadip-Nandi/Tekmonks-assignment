const http = require('http');
const https = require('https');

const PORT = 3000;

function fetchTimeStories(callback) {
  https.get('https://time.com', (res) => {
    let data = '';

    res.on('data', (chunk) => {
      data += chunk;
    });

    res.on('end', () => {
      const stories = parseStories(data);
      callback(stories);
    });
  }).on('error', (err) => {
    console.error('Error fetching Time.com:', err);
    callback([]);
  });
}

function parseStories(html) {
  const stories = [];
  
  const storyPattern = /<a[^>]+href="([^"]*time\.com[^"]*)"[^>]*>([^<]*(?:<[^>]*>[^<]*)*?)<\/a>/gi;
  
  let match;
  const foundStories = new Map(); 
  
  
  const titlePattern = /<h[2-3][^>]*>.*?<a[^>]+href="([^"]*time\.com[^"]*)"[^>]*>([^<]+)<\/a>/gi;
  
  while ((match = titlePattern.exec(html)) !== null) {
    const link = match[1];
    const title = decodeHtmlEntities(match[2].trim());
    

    if (title.length > 10 && !title.includes('Subscribe') && !title.includes('advertisement') 
        && !link.includes('/newsletters') && !link.includes('/subscribe')) {
      
      const normalizedLink = link.startsWith('http') ? link : 'https://time.com' + link;
      const key = normalizedLink;
      
      if (!foundStories.has(key)) {
        foundStories.set(key, title);
      }
    }
  }
  
  foundStories.forEach((title, link) => {
    if (stories.length < 6) {
      stories.push({
        title: title,
        link: link
      });
    }
  });
  
  
  if (stories.length < 6) {
    const altPattern = /<a[^>]*href="(https:\/\/time\.com\/\d+\/[^"]*)"[^>]*>\s*([^<]+)\s*<\/a>/gi;
    
    while ((match = altPattern.exec(html)) !== null && stories.length < 6) {
      const link = match[1];
      const title = decodeHtmlEntities(match[2].trim());
      

      if (title.length > 10 && !title.includes('Subscribe') && !title.includes('advertisement')) {
        const isDuplicate = stories.some(s => s.link === link);
        if (!isDuplicate) {
          stories.push({
            title: title,
            link: link
          });
        }
      }
    }
  }
  
  return stories.slice(0, 6);
}

function decodeHtmlEntities(text) {
  const entities = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&nbsp;': ' '
  };
  
  let result = text;
  for (const [entity, char] of Object.entries(entities)) {
    result = result.replace(new RegExp(entity, 'g'), char);
  }
  
  result = result.replace(/&#(\d+);/g, (match, code) => {
    return String.fromCharCode(parseInt(code, 10));
  });
  
  result = result.replace(/&#x([a-f0-9]+);/gi, (match, code) => {
    return String.fromCharCode(parseInt(code, 16));
  });
  
  return result;
}

const server = http.createServer((req, res) => {
    
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Content-Type', 'application/json');

  if (req.url === '/getTimeStories' && req.method === 'GET') {
    fetchTimeStories((stories) => {
      res.writeHead(200);
      res.end(JSON.stringify(stories, null, 2));
    });
  } else if (req.url === '/getTimeStories' && req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
  } else {
    res.writeHead(404);
    res.end(JSON.stringify({ error: 'Not found' }));
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);
  console.log(`Call the API at http://localhost:${PORT}/getTimeStories`);
});
