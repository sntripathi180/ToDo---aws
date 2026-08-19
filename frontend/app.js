// Nginx proxies /api/* to the backend (see nginx.conf.template), so relative
// paths work whether that's the Internal ALB or the backend service directly.
const API_BASE = '/api/todos';

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const statusMsg = document.getElementById('status-msg');

function setStatus(msg, isError = false) {
  statusMsg.textContent = msg;
  statusMsg.style.color = isError ? '#d33' : '#999';
}

async function fetchTodos() {
  setStatus('Loading...');
  try {
    const res = await fetch(API_BASE);
    if (!res.ok) throw new Error(`Server responded ${res.status}`);
    const todos = await res.json();
    renderTodos(todos);
    setStatus('');
  } catch (err) {
    console.error(err);
    setStatus('Could not load todos. Is the backend reachable?', true);
  }
}

function renderTodos(todos) {
  list.innerHTML = '';
  if (todos.length === 0) {
    const empty = document.createElement('li');
    empty.textContent = 'No todos yet - add one above.';
    empty.style.color = '#999';
    list.appendChild(empty);
    return;
  }

  todos.forEach((todo) => {
    const li = document.createElement('li');
    li.className = todo.completed ? 'completed' : '';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = !!todo.completed;
    checkbox.addEventListener('change', () => toggleTodo(todo.id, checkbox.checked));

    const span = document.createElement('span');
    span.textContent = todo.title;

    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Delete';
    deleteBtn.className = 'delete-btn';
    deleteBtn.addEventListener('click', () => deleteTodo(todo.id));

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(deleteBtn);
    list.appendChild(li);
  });
}

async function createTodo(title) {
  try {
    const res = await fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title })
    });
    if (!res.ok) throw new Error(`Server responded ${res.status}`);
    await fetchTodos();
  } catch (err) {
    console.error(err);
    setStatus('Could not add todo.', true);
  }
}

async function toggleTodo(id, completed) {
  try {
    const res = await fetch(`${API_BASE}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed })
    });
    if (!res.ok) throw new Error(`Server responded ${res.status}`);
    await fetchTodos();
  } catch (err) {
    console.error(err);
    setStatus('Could not update todo.', true);
  }
}

async function deleteTodo(id) {
  try {
    const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error(`Server responded ${res.status}`);
    await fetchTodos();
  } catch (err) {
    console.error(err);
    setStatus('Could not delete todo.', true);
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = input.value.trim();
  if (!title) return;
  input.value = '';
  createTodo(title);
});

fetchTodos();
