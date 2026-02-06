const express = require('express');
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const namesPath = path.join(__dirname, 'names.txt');
let folderNames = [];

try {
    const data = fs.readFileSync(namesPath, 'utf8');
    folderNames = data.split('\n').map(name => name.trim()).filter(Boolean);
} catch (err) {
    console.error("Error reading names.txt. Using defaults.");
    folderNames = ["Data", "Files", "System", "Config"];
}

const TEMP_DIR = path.join(__dirname, 'temp');
if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR);
}

app.post('/generate', (req, res) => {
    const { depth, message } = req.body;
    
    const safeDepth = Math.min(Math.max(parseInt(depth) || 10, 1), 100);
    const safeMessage = message || "Relax, it's just a prank!";

    const sessionID = uuidv4();
    const sessionPath = path.join(TEMP_DIR, sessionID);
    const rootFolderName = "Project work";
    const rootPath = path.join(sessionPath, rootFolderName);

    try {
        let currentPath = rootPath;
        fs.mkdirSync(currentPath, { recursive: true });

        for (let i = 0; i < safeDepth; i++) {
            const name = folderNames[i % folderNames.length];
            currentPath = path.join(currentPath, name);
            if (!fs.existsSync(currentPath)) {
                fs.mkdirSync(currentPath);
            }
        }

        fs.writeFileSync(path.join(currentPath, 'readme.txt'), safeMessage);

        const zipName = `${sessionID}.zip`;
        const zipPath = path.join(TEMP_DIR, zipName);
        const output = fs.createWriteStream(zipPath);
        const archive = archiver('zip', { zlib: { level: 9 } });

        output.on('close', () => {
            res.json({ 
                success: true, 
                downloadUrl: `/download/${zipName}` 
            });

            fs.rmSync(sessionPath, { recursive: true, force: true });
            
            setTimeout(() => {
                if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
            }, 10 * 60 * 1000);
        });

        archive.on('error', (err) => {
            throw err;
        });

        archive.pipe(output);
        archive.directory(rootPath, rootFolderName); 
        archive.finalize();

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, error: "Server error during generation." });
    }
});

app.get('/download/:filename', (req, res) => {
    const filePath = path.join(TEMP_DIR, req.params.filename);
    if (fs.existsSync(filePath)) {
        res.download(filePath);
    } else {
        res.status(404).send("File expired or not found.");
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});