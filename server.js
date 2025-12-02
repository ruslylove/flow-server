const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const app = express();
const port = 4000; // Using port 4000

// --- CONFIGURATION ---
const FLOWS_DIR = path.join(__dirname, 'flows');
const MANIFEST_PATH = path.join(__dirname, 'flowManifest.json');

// --- Multer Storage Configuration (for file uploads) ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Saves the file to the 'flows' directory
        cb(null, FLOWS_DIR); 
    },
    filename: (req, file, cb) => {
        // Uses the original filename (e.g., flows_2.1.0.json)
        cb(null, file.originalname); 
    }
});
const upload = multer({ storage: storage });

// Middleware to parse JSON body (for potential future JSON POSTs)
app.use(express.json()); 

// --- Helper Functions ---

/**
 * Reads the flow manifest file and returns the parsed JSON array.
 * @returns {Array} The flow manifest array.
 */
function readManifest() {
    try {
        const data = fs.readFileSync(MANIFEST_PATH, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error("Error reading or parsing manifest:", error.message);
        return []; // Return empty array on failure
    }
}

/**
 * Writes the updated manifest array back to the file.
 * @param {Array} manifestData - The array to write.
 */
function writeManifest(manifestData) {
    try {
        // Format the JSON nicely for readability (4 spaces)
        fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifestData, null, 4), 'utf8');
    } catch (error) {
        console.error("Error writing manifest:", error.message);
    }
}

// --- API ENDPOINTS ---

/**
 * Endpoint 1: Get the current latest version (GET /api/flow/version)
 */
app.get('/api/flow/version', (req, res) => {
    const flowManifest = readManifest();
    if (flowManifest.length === 0) {
        return res.status(503).json({ error: "Flow manifest is empty or inaccessible." });
    }
    
    // The last entry in the array is considered the latest
    const latestVersion = flowManifest[flowManifest.length - 1]; 
    
    res.json({
        latest: latestVersion.version,
        filename: latestVersion.filename,
        notes: latestVersion.notes
    });
});

/**
 * Endpoint 2: Get the latest flow file (GET /api/flow/latest)
 */
app.get('/api/flow/latest', (req, res) => {
    const flowManifest = readManifest();
    if (flowManifest.length === 0) {
        return res.status(503).json({ error: "Flow manifest is empty or inaccessible." });
    }
    
    const latestVersion = flowManifest[flowManifest.length - 1]; 
    const filePath = path.join(FLOWS_DIR, latestVersion.filename);
    
    res.sendFile(filePath, (err) => {
        if (err) {
            console.error(`Error serving latest flow file: ${err.message}`);
            // If the file exists in the manifest but is missing on disk
            res.status(404).json({ error: 'Latest flow file not found or inaccessible.' });
        }
    });
});

/**
 * Endpoint 3: Get a specific flow file version (GET /api/flow/:version)
 */
app.get('/api/flow/:version', (req, res) => {
    const flowManifest = readManifest();
    const requestedVersion = req.params.version;
    const versionEntry = flowManifest.find(entry => entry.version === requestedVersion);

    if (!versionEntry) {
        return res.status(404).json({ 
            error: `Flow version '${requestedVersion}' not found.`, 
            available_versions: flowManifest.map(e => e.version)
        });
    }

    const filePath = path.join(FLOWS_DIR, versionEntry.filename);

    res.sendFile(filePath, (err) => {
        if (err) {
            console.error(`Error serving flow version ${requestedVersion}: ${err.message}`);
            res.status(500).json({ error: 'Requested flow file found in manifest but is inaccessible on the server.' });
        }
    });
});


/**
 * Endpoint 4: Upload a new flow file and update the manifest. (POST /api/flow/upload)
 */
app.post('/api/flow/upload', upload.single('flowFile'), (req, res) => {
    // Check for required text fields first
    const version = req.body.version;
    const notes = req.body.notes || "No notes provided";
    
    // Check if the file was successfully uploaded by multer
    if (!req.file) {
        return res.status(400).json({ error: "Missing file field 'flowFile'." });
    }
    if (!version) {
        // If version is missing, clean up the file that Multer just saved
        fs.unlinkSync(req.file.path); 
        return res.status(400).json({ error: "Missing required field: 'version'. File was deleted." });
    }
    
    const filename = req.file.filename; 
    
    const flowManifest = readManifest();

    // Check if version already exists
    const exists = flowManifest.some(entry => entry.version === version);
    if (exists) {
        // If version exists, clean up the file
        fs.unlinkSync(req.file.path); 
        return res.status(409).json({ error: `Version ${version} already exists. File was deleted.` });
    }

    // Add the new entry to the manifest and save
    flowManifest.push({ version, filename, notes });
    writeManifest(flowManifest);

    res.status(201).json({ 
        message: `Flow file '${filename}' uploaded and version ${version} added as latest.`,
        latest: version
    });
});

/**
 * Endpoint 5: Serve the HTML upload form
 * GET /upload
 */
app.get('/upload', (req, res) => {
    // __dirname is the current directory of server.js
    res.sendFile(path.join(__dirname, 'upload.html'));
});


// --- START SERVER ---

app.listen(port, () => {
    console.log(`Node-RED Flow Server running on http://localhost:${port}`);
    console.log(`Flows directory: ${FLOWS_DIR}`);
});
