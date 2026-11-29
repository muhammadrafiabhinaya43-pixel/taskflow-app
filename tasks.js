const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join('/tmp', 'tasks.json');
let memoryTasks = [];

function getTasks() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8') || '[]');
    }
  } catch (e) {}
  return memoryTasks;
}

function saveTasks(tasks) {
  memoryTasks = tasks;
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));
  } catch (e) {
    // Tetap aman di memoryTasks jika /tmp gagal ditulis
  }
}

module.exports = (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  const tasks = getTasks();

  // Ambil id dari URL jika ada (contoh: /api/tasks?id=123 atau /api/tasks/123)
  const urlParts = req.url.split('?')[0].split('/').filter(Boolean);
  const id = req.query.id || (urlParts.length > 2 ? urlParts[2] : null);

  if (req.method === 'GET') {
    return res.status(200).json(tasks);
  }

  if (req.method === 'POST') {
    const newTask = {
      id: Date.now().toString(),
      text: req.body.text || req.body.title || '',
      category: req.body.category || 'Umum',
      priority: req.body.priority || 'Sedang',
      completed: false,
      createdAt: new Date().toISOString()
    };
    tasks.push(newTask);
    saveTasks(tasks);
    return res.status(201).json(newTask);
  }

  if (req.method === 'PUT') {
    const index = tasks.findIndex(t => t.id === id);
    if (index === -1) return res.status(404).json({ error: 'Tidak ditemukan' });
    tasks[index] = { ...tasks[index], ...req.body };
    saveTasks(tasks);
    return res.status(200).json(tasks[index]);
  }

  if (req.method === 'DELETE') {
    const filtered = tasks.filter(t => t.id !== id);
    saveTasks(filtered);
    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: 'Method tidak didukung' });
};