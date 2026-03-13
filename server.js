const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const bcrypt = require('bcryptjs');

const app = express();
app.use(express.json());

// Conexión a MongoDB (local con Compass)
// Si usas Atlas, reemplaza la cadena por la que te da MongoDB Atlas
mongoose.connect('mongodb://localhost:27017/agromercado')
  .then(() => console.log('✅ Conectado a MongoDB'))
  .catch(err => console.error('❌ Error de conexión:', err));

// Definir esquema y modelo de usuario
const userSchema = new mongoose.Schema({
  nombre:   { type: String, required: true },
  username: { type: String, required: true, unique: true },
  email:    { type: String, required: true, unique: true },
  telefono: { type: String, required: true },
  password: { type: String, required: true }
});
const User = mongoose.model('User', userSchema);

// Ruta de registro
app.post('/register', async (req, res) => {
  try {
    const { nombre, username, email, telefono, password } = req.body;

    // Encriptar contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    const nuevoUsuario = new User({
      nombre,
      username,
      email,
      telefono,
      password: hashedPassword
    });

    await nuevoUsuario.save();
    res.json({ message: 'Usuario registrado exitosamente' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Ruta de login
app.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    const usuario = await User.findOne({ username });
    if (!usuario) return res.status(400).json({ error: 'Usuario no encontrado' });

    const isMatch = await bcrypt.compare(password, usuario.password);
    if (!isMatch) return res.status(400).json({ error: 'Contraseña incorrecta' });

    res.json({ message: 'Inicio de sesión exitoso' });
  } catch (err) {
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Servir archivos estáticos (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, 'public')));

// Iniciar servidor
app.listen(5000, () => console.log('Servidor corriendo en http://localhost:5000'));