const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATABASE_FILE = path.join(__dirname, 'project', 'database.json');

app.use(cors());
app.use(express.json());
app.use(express.static('project'));

// Initialize database file if it doesn't exist or is empty
function initializeDatabase() {
    if (!fs.existsSync(DATABASE_FILE) || fs.statSync(DATABASE_FILE).size === 0) {
        fs.writeFileSync(DATABASE_FILE, JSON.stringify({ solves: [], nextId: 1 }, null, 2));
    }
}

// Read solves from database
function readDatabase() {
    try {
        const data = fs.readFileSync(DATABASE_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading database:', error);
        return { solves: [], nextId: 1 };
    }
}

// Write solves to database
function writeDatabase(data) {
    try {
        fs.writeFileSync(DATABASE_FILE, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('Error writing database:', error);
    }
}

// GET: Fetch all solves
app.get('/api/solves', (req, res) => {
    const db = readDatabase();
    res.json(db.solves);
});

// POST: Save a new solve
app.post('/api/solves', (req, res) => {
    const db = readDatabase();
    const solve = {
        id: db.nextId,
        ...req.body,
    };
    db.solves.push(solve);
    db.nextId += 1;
    writeDatabase(db);
    res.status(201).json(solve);
});

// DELETE: Delete a solve by ID
app.delete('/api/solves/:id', (req, res) => {
    const db = readDatabase();
    const id = Number(req.params.id);
    const index = db.solves.findIndex((s) => s.id === id);
    
    if (index === -1) {
        return res.status(404).json({ error: 'Solve not found' });
    }
    
    db.solves.splice(index, 1);
    writeDatabase(db);
    res.json({ success: true });
});

initializeDatabase();

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
