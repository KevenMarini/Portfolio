const fs = require('fs');
const path = require('path');

const dir = __dirname;
const files = fs.readdirSync(dir);

const pages = [
    'home', 'about', 'projects', 'resume', 'contact', 
    'skills', 'education', 'certifications', 'achievements', 
    'announcement', 'admin'
];

files.forEach(file => {
    if (file.endsWith('.html') || file.endsWith('.js') || file.endsWith('.cjs')) {
        // Skip this script itself
        if (file === 'remove-html-tags.cjs') return;
        
        const filePath = path.join(dir, file);
        let content = fs.readFileSync(filePath, 'utf8');
        let originalContent = content;
        
        // Replace index.html with /
        content = content.replace(/href="index\.html"/g, 'href="/"');
        content = content.replace(/href='index\.html'/g, "href='/'");
        content = content.replace(/window\.location\.href\s*=\s*['"]index\.html['"]/g, 'window.location.href = "/"');
        
        // Replace other pages
        pages.forEach(page => {
            const regexHref = new RegExp(`href="${page}\\.html"`, 'g');
            content = content.replace(regexHref, `href="/${page}"`);
            
            const regexHrefSingle = new RegExp(`href='${page}\\.html'`, 'g');
            content = content.replace(regexHrefSingle, `href='/${page}'`);
            
            const regexWinLoc = new RegExp(`window\\.location\\.href\\s*=\\s*['"]${page}\\.html['"]`, 'g');
            content = content.replace(regexWinLoc, `window.location.href = "/${page}"`);
        });
        
        if (content !== originalContent) {
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`Cleaned URLs in ${file}`);
        }
    }
});

// Create vercel.json
const vercelJson = {
  "cleanUrls": true,
  "trailingSlash": false
};
fs.writeFileSync(path.join(dir, 'vercel.json'), JSON.stringify(vercelJson, null, 2), 'utf8');
console.log('Created vercel.json');
