const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const multer = require('multer');

const app = express();
const upload = multer({ dest: 'uploads/' });

// =========================
//  MIDDLEWARES
// =========================
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// =========================
//  CONEXIÓN
// =========================
mongoose.connect('mongodb://127.0.0.1:27017/agromercado')
  .then(() => console.log(" MongoDB conectado"))
  .catch(err => console.error(err));

// =========================
//  MODELOS
// =========================
const User = mongoose.model('User', new mongoose.Schema({
  nombre: String,
  username: String,
  email: String,
  telefono: String,
  password: String,
  role: { type: String, default: "user" }
}));

const Product = mongoose.model('Product', new mongoose.Schema({
  nombre: String,
  descripcion: String,
  precio: Number,
  stock: Number,
  categoria: String
}));

// =========================
//  REGISTRO
// =========================
app.post('/register', async (req, res) => {
  try {
    const { password, ...resto } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      ...resto,
      password: hashedPassword
    });

    await user.save();
    res.json({ message: "Usuario creado" });

  } catch (err) {
    res.status(400).json({ error: "Error al registrar" });
  }
});

// =========================
//  LOGIN
// =========================
app.post('/login', async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = await User.findOne({ username });

    if (!user) {
      return res.status(401).json({ error: "Usuario no existe" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ error: "Contraseña incorrecta" });
    }

    res.json({
      message: "Inicio de sesión exitoso",
      role: user.role
    });

  } catch (err) {
    res.status(500).json({ error: "Error en el servidor" });
  }
});

// =========================
//  EXPORTAR (DESCARGAR JSON)
// =========================
app.get('/admin/export', async (req, res) => {
  try {
    const users = await User.find();
    const products = await Product.find();

    const data = { users, products };

    res.json(data); //  lo manda al frontend

  } catch (err) {
    res.status(500).json({ error: "Error al exportar" });
  }
});

// =========================
//  IMPORTAR (SUBIR JSON)
// =========================
app.post('/admin/import', upload.single('file'), async (req, res) => {
  try {
    const filePath = req.file.path;

    const rawData = fs.readFileSync(filePath);
    const data = JSON.parse(rawData);

    //  BORRA TODO
    await User.deleteMany({});
    await Product.deleteMany({});

    //  INSERTA TODO
    if (data.users) await User.insertMany(data.users);
    if (data.products) await Product.insertMany(data.products);

    // 🧹 limpia archivo temporal
    fs.unlinkSync(filePath);

    res.json({ message: "Base de datos restaurada correctamente" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al importar" });
  }
});

// =========================
//  PRODUCTOS (ADMIN)
// =========================

// OBTENER PRODUCTOS
app.get('/admin/products', async (req, res) => {
  try {
    const productos = await Product.find();
    res.json(productos);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener productos" });
  }
});

// CREAR PRODUCTO
app.post('/admin/products', async (req, res) => {
  try {
    const producto = new Product(req.body);
    await producto.save();
    res.json({ message: "Producto creado" });
  } catch (err) {
    res.status(500).json({ error: "Error al crear producto" });
  }
});

// EDITAR PRODUCTO
app.put('/admin/products/:id', async (req, res) => {
  try {
    await Product.findByIdAndUpdate(req.params.id, req.body);
    res.json({ message: "Producto actualizado" });
  } catch (err) {
    res.status(500).json({ error: "Error al actualizar" });
  }
});

// ELIMINAR PRODUCTO
app.delete('/admin/products/:id', async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: "Producto eliminado" });
  } catch (err) {
    res.status(500).json({ error: "Error al eliminar" });
  }
});

// =========================
//  USUARIOS (ADMIN)
// =========================

//  OBTENER USUARIOS
app.get('/admin/users', async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener usuarios" });
  }
});

//  ELIMINAR USUARIO
app.delete('/admin/users/:id', async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "Usuario eliminado" });
  } catch (err) {
    res.status(500).json({ error: "Error al eliminar usuario" });
  }
});


// =========================
//  SERVIDOR
// =========================
const PORT = 5000;
app.listen(PORT, () => {
  console.log(` Servidor en http://localhost:${PORT}`);
});