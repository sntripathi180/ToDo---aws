const express = require('express');
const cors = require('cors');
const { getPool } = require('./db');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// Health check - used by the Internal ALB target group
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// GET all todos
app.get('/api/todos', async (req, res) => {
  try {
    const pool = await getPool();
    const [rows] = await pool.query('SELECT * FROM todos ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    console.error('GET /api/todos failed:', err);
    res.status(500).json({ error: 'Failed to fetch todos' });
  }
});

// POST create a todo
app.post('/api/todos', async (req, res) => {
  try {
    const { title } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'title is required' });
    }
    const pool = await getPool();
    const [result] = await pool.query('INSERT INTO todos (title) VALUES (?)', [title.trim()]);
    const [rows] = await pool.query('SELECT * FROM todos WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('POST /api/todos failed:', err);
    res.status(500).json({ error: 'Failed to create todo' });
  }
});

// PUT toggle / update a todo
app.put('/api/todos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { completed, title } = req.body;
    const pool = await getPool();

    const [existingRows] = await pool.query('SELECT * FROM todos WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    const updated = {
      title: title !== undefined ? title : existingRows[0].title,
      completed: completed !== undefined ? completed : existingRows[0].completed
    };

    await pool.query('UPDATE todos SET title = ?, completed = ? WHERE id = ?', [
      updated.title,
      updated.completed,
      id
    ]);

    const [rows] = await pool.query('SELECT * FROM todos WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    console.error('PUT /api/todos/:id failed:', err);
    res.status(500).json({ error: 'Failed to update todo' });
  }
});

// DELETE a todo
app.delete('/api/todos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const pool = await getPool();
    const [result] = await pool.query('DELETE FROM todos WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Todo not found' });
    }
    res.status(204).send();
  } catch (err) {
    console.error('DELETE /api/todos/:id failed:', err);
    res.status(500).json({ error: 'Failed to delete todo' });
  }
});

app.listen(PORT, () => {
  console.log(`Todo backend listening on port ${PORT}`);
});
