const fs = require('fs');
const path = require('path');

const dir = __dirname;
const files = fs.readdirSync(dir);

const tagsToInject = `
    <!-- Open Graph & SEO Tags -->
    <meta property="og:title" content="Keven Marini | Portfolio">
    <meta property="og:description" content="Bridging hardware systems with intelligent software solutions.">
    <meta property="og:image" content="https://kevenmariniportfolio.vercel.app/image3.png">
    <meta property="og:url" content="https://kevenmariniportfolio.vercel.app/">
    <meta name="twitter:card" content="summary_large_image">
    <!-- Vercel Web Analytics & Speed Insights -->
    <script>
      window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
    </script>
    <script defer src="/_vercel/insights/script.js"></script>
    <script>
      window.si = window.si || function () { (window.siq = window.siq || []).push(arguments); };
    </script>
    <script defer src="/_vercel/speed-insights/script.js"></script>
`;

files.forEach(file => {
    if (file.endsWith('.html')) {
        const filePath = path.join(dir, file);
        let content = fs.readFileSync(filePath, 'utf8');
        
        // Check if already injected
        if (!content.includes('og:title')) {
            content = content.replace('</head>', tagsToInject + '\n</head>');
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`Injected SEO/Analytics into ${file}`);
        }
    }
});
