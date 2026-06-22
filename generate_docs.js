const fs = require('fs');
const path = require('path');

// Куда сохраняем результат
const HTML_FILE = 'important_project_code.html';

// Папка, которую сканируем
const TARGET_DIR = './src'; 

// Черный список (Исключаем мусор, тесты, моки)
const BLACKLIST_PATTERNS = [
    /\.test\.tsx?$/,    
    /\.spec\.tsx?$/,    
    /tests\//,          
    /generate_docs\.js/,
    /auto-seed\.ts/     
];

const GLOBAL_IGNORE_DIRS = ['node_modules', '.git', '.next', 'dist', 'build', 'out'];

let fileEntries = [];

function walkDir(dir) {
    if (!fs.existsSync(dir)) {
        console.log(`❌ Папка не существует: ${dir}. Если у вас нет папки src, измените TARGET_DIR на './'`);
        return;
    }
    const files = fs.readdirSync(dir);

    for (const file of files) {
        const filePath = path.join(dir, file);
        let stat;
        
        try {
            stat = fs.statSync(filePath);
        } catch (e) {
            continue; 
        }

        const relativePath = path.relative('./', filePath).replace(/\\/g, '/');

        if (stat.isDirectory()) {
            if (GLOBAL_IGNORE_DIRS.includes(file) || file.startsWith('.')) continue;
            walkDir(filePath);
        } else {
            const ext = path.extname(file).toLowerCase();
            const isCodeExt = ['.ts', '.tsx', '.js', '.jsx'].includes(ext);
            const isBlacklisted = BLACKLIST_PATTERNS.some(regex => regex.test(relativePath));

            if (isCodeExt && !isBlacklisted) {
                let content = '';
                try {
                    content = fs.readFileSync(filePath, 'utf-8');
                } catch (e) {
                    content = `// Ошибка чтения файла: ${e.message}`;
                }

                fileEntries.push({
                    name: file, 
                    fullName: relativePath, 
                    size: stat.size,
                    code: content
                });
            }
        }
    }
}

console.log(`Сканирую папку ${TARGET_DIR}...`);
walkDir(TARGET_DIR);

fileEntries.sort((a, b) => a.name.localeCompare(b.name));

function escapeHtml(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Абсолютно чистая разметка без встроенных CSS-стилей
let htmlContent = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
</head>
<body>

<h2>1. Структура основных программных модулей</h2>
<table border="1">
  <tr>
    <th>№ п/п</th>
    <th>Имя файла программного модуля</th>
    <th>Размер, байт</th>
  </tr>
`;

fileEntries.forEach((f, i) => {
    htmlContent += `
  <tr>
    <td>${i + 1}</td>
    <td>${f.name}</td>
    <td>${f.size}</td>
  </tr>`;
});

htmlContent += `</table>`;
htmlContent += `<h2>2. Листинг исходного кода ключевых модулей системы</h2>`;

fileEntries.forEach((f, i) => {
    htmlContent += `
<p><b>Листинг ${i + 1}. Исходный код файла ${f.fullName}</b></p>
<pre><code>${escapeHtml(f.code)}</code></pre>
`;
});

htmlContent += `
</body>
</html>`;

fs.writeFileSync(HTML_FILE, htmlContent);

console.log('---');
console.log(`Готово! Отобрано файлов: ${fileEntries.length}`);