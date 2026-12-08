import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import SoloRol from '../../components/SoloRol';
import { listarProductos, crearProducto, eliminarProducto } from '../../services/productoService';
import { listarCategorias } from '../../services/categoriaService';
import { mensajeDeError } from '../../services/api';

async function obtenerDatosAdmin() {
  const [prods, cats] = await Promise.all([
    listarProductos(),
    listarCategorias()
  ]);
  const nombresCats = cats.map((c) => (typeof c === 'string' ? c : c.nombre));
  return { productos: prods, categorias: nombresCats };
}

export default function AdminProductos() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [mostrarModal, setMostrarModal] = useState(false);
  const [nuevo, setNuevo] = useState({
    codigo: '',
    nombre: '',
    marca: '',
    modelo: '',
    categoria: '',
    precio: '',
    stock: '',
    stockCritico: '3',
    descripcion: ''
  });
  const [mensaje, setMensaje] = useState(null);
  const [errorCarga, setErrorCarga] = useState('');
  const [errorModal, setErrorModal] = useState('');

  useEffect(() => {
    let activo = true;

    obtenerDatosAdmin()
      .then((datos) => {
        if (activo) {
          setProductos(datos.productos);
          setCategorias(datos.categorias);
          if (datos.categorias.length > 0) {
            setNuevo((prev) => ({ ...prev, categoria: datos.categorias[0] }));
          }
          setCargando(false);
        }
      })
      .catch((err) => {
        if (activo) {
          setErrorCarga(mensajeDeError(err));
          setCargando(false);
        }
      });

    return () => {
      activo = false;
    };
  }, []);

  const filtrados = productos.filter((p) => {
    const termino = filtro.toLowerCase();
    const coincideTexto =
      (p.nombre || '').toLowerCase().includes(termino) ||
      (p.codigo || '').toLowerCase().includes(termino) ||
      (p.marca || '').toLowerCase().includes(termino);
    const coincideCat = categoriaFiltro ? p.categoria === categoriaFiltro : true;
    return coincideTexto && coincideCat;
  });

  const handleEliminar = async (codigo) => {
    if (!window.confirm(`¿Estás seguro de eliminar el producto ${codigo}?`)) return;
    try {
      await eliminarProducto(codigo);
      setProductos((prev) => prev.filter((p) => p.codigo !== codigo));
      setMensaje({ tipo: 'success', texto: `Producto ${codigo} eliminado exitosamente.` });
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: mensajeDeError(err) });
    } finally {
      setTimeout(() => setMensaje(null), 3500);
    }
  };

  const imagenCategoria = (cat) => {
    const otro = productos.find((p) => p.categoria === cat);
    return otro ? otro.imagen : '/img/accesorios.jpg';
  };

  const handleGuardarNuevo = async (e) => {
    e.preventDefault();
    setErrorModal('');
    if (!nuevo.codigo || !nuevo.nombre || nuevo.precio === '' || nuevo.stock === '') {
      alert('Por favor completa todos los campos requeridos.');
      return;
    }

    if (Number(nuevo.precio) <= 0) {
      alert('El precio debe ser mayor a 0.');
      return;
    }

    if (Number(nuevo.stock) < 0) {
      alert('El stock no puede ser negativo.');
      return;
    }

    const stockCriticoParsed = parseInt(nuevo.stockCritico, 10);
    const stockCriticoFinal = Number.isNaN(stockCriticoParsed) ? 3 : stockCriticoParsed;
    if (stockCriticoFinal < 0) {
      alert('El stock crítico no puede ser negativo.');
      return;
    }

    if (productos.some((p) => (p.codigo || '').toUpperCase() === nuevo.codigo.toUpperCase())) {
      alert(`El código ${nuevo.codigo.toUpperCase()} ya existe en el catálogo.`);
      return;
    }

    const prodAgregado = {
      codigo: nuevo.codigo.toUpperCase(),
      nombre: nuevo.nombre,
      marca: nuevo.marca || 'Genérica',
      modelo: nuevo.modelo || 'Estándar',
      categoria: nuevo.categoria || categorias[0],
      precio: parseInt(nuevo.precio, 10),
      stock: parseInt(nuevo.stock, 10),
      stockCritico: stockCriticoFinal,
      descuento: 0,
      descripcion: nuevo.descripcion || 'Instrumento musical revisado por el taller de Sonido Vivo.',
      imagen: imagenCategoria(nuevo.categoria)
    };

    try {
      const creado = await crearProducto(prodAgregado);
      setProductos((prev) => [creado, ...prev]);
      setMostrarModal(false);
      setErrorModal('');
      setNuevo({
        codigo: '',
        nombre: '',
        marca: '',
        modelo: '',
        categoria: categorias[0] || '',
        precio: '',
        stock: '',
        stockCritico: '3',
        descripcion: ''
      });
      setMensaje({ tipo: 'success', texto: `Producto ${prodAgregado.codigo} creado con éxito.` });
      setTimeout(() => setMensaje(null), 3500);
    } catch (err) {
      setErrorModal(mensajeDeError(err));
    }
  };

  return (
    <div className="container my-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="h2 fw-bold mb-1">Mantenedor de Productos</h1>
          <p className="text-muted mb-0">Gestión de inventario, altas, bajas y alertas de stock</p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/admin/dashboard" className="btn btn-outline-secondary">
            <i className="bi bi-arrow-left me-1"></i> Dashboard
          </Link>
          <Link to="/admin/productos/criticos" className="btn btn-outline-danger">
            Críticos
          </Link>
          <SoloRol roles={['ADMIN']}>
            <button className="btn btn-amber fw-bold" onClick={() => setMostrarModal(true)}>
              <i className="bi bi-plus-circle me-1"></i> Nuevo Producto
            </button>
          </SoloRol>
        </div>
      </div>

      {mensaje && (
        <div className={`alert alert-${mensaje.tipo} alert-dismissible fade show`} role="alert">
          {mensaje.texto}
          <button type="button" className="btn-close" onClick={() => setMensaje(null)}></button>
        </div>
      )}

      {errorCarga && <div className="alert alert-danger">{errorCarga}</div>}

      <div className="card shadow-sm p-3 mb-4 bg-white border-0">
        <div className="row g-3">
          <div className="col-md-7">
            <input
              type="search"
              className="form-control"
              placeholder="Buscar por código, nombre o marca…"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
            />
          </div>
          <div className="col-md-5">
            <select
              className="form-select"
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
            >
              <option value="">Todas las categorías</option>
              {categorias.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {cargando ? (
        <div className="text-center py-5 text-muted">Cargando inventario...</div>
      ) : (
        <div className="card shadow-sm border-0 rounded-3 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-dark">
                <tr>
                  <th>Código</th>
                  <th>Producto</th>
                  <th>Marca / Modelo</th>
                  <th>Categoría</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((p) => {
                  const esCritico = p.stock <= p.stockCritico;
                  return (
                    <tr key={p.codigo}>
                      <td className="fw-bold font-monospace">{p.codigo}</td>
                      <td>{p.nombre}</td>
                      <td>{p.marca} {p.modelo}</td>
                      <td><span className="badge bg-secondary">{p.categoria}</span></td>
                      <td className="fw-semibold">${p.precio.toLocaleString('es-CL')}</td>
                      <td>
                        <span className={`badge ${esCritico ? 'bg-danger' : 'bg-success'}`}>
                          {p.stock} unid. {esCritico && '(Crítico)'}
                        </span>
                      </td>
                      <td className="text-center text-nowrap">
                        <Link to={'/admin/productos/' + p.codigo} className="btn btn-outline-primary btn-sm me-1" title="Ver detalle">
                          <i className="bi bi-eye"></i>
                        </Link>
                        <SoloRol roles={['ADMIN']}>
                          <button
                            className="btn btn-outline-danger btn-sm"
                            title="Eliminar producto"
                            onClick={() => handleEliminar(p.codigo)}
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </SoloRol>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="card-footer bg-white text-muted small p-3">
            Mostrando {filtrados.length} de {productos.length} productos en el inventario.
          </div>
        </div>
      )}

      {mostrarModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }} tabIndex="-1">
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content shadow-lg border-0">
              <div className="modal-header bg-tolex text-white">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-box-seam me-2"></i>Alta de Nuevo Producto
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setMostrarModal(false)}></button>
              </div>
              <form onSubmit={handleGuardarNuevo}>
                <div className="modal-body p-4">
                  {errorModal && <div className="alert alert-danger">{errorModal}</div>}
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">Código *</label>
                      <input
                        type="text"
                        className="form-control text-uppercase font-monospace"
                        placeholder="Ej: GA011"
                        required
                        value={nuevo.codigo}
                        onChange={(e) => setNuevo({ ...nuevo, codigo: e.target.value })}
                      />
                    </div>
                    <div className="col-md-8">
                      <label className="form-label small fw-semibold">Nombre del Instrumento *</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Guitarra Eléctrica Custom…"
                        required
                        value={nuevo.nombre}
                        onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Marca</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Fender, Yamaha, Boss…"
                        value={nuevo.marca}
                        onChange={(e) => setNuevo({ ...nuevo, marca: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Modelo</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Player Plus, FG800…"
                        value={nuevo.modelo}
                        onChange={(e) => setNuevo({ ...nuevo, modelo: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Categoría</label>
                      <select
                        className="form-select"
                        value={nuevo.categoria}
                        onChange={(e) => setNuevo({ ...nuevo, categoria: e.target.value })}
                      >
                        {categorias.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Precio ($ CLP) *</label>
                      <input
                        type="number"
                        className="form-control"
                        min="1"
                        required
                        placeholder="199990"
                        value={nuevo.precio}
                        onChange={(e) => setNuevo({ ...nuevo, precio: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Stock Inicial *</label>
                      <input
                        type="number"
                        className="form-control"
                        min="0"
                        required
                        placeholder="10"
                        value={nuevo.stock}
                        onChange={(e) => setNuevo({ ...nuevo, stock: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Stock Crítico</label>
                      <input
                        type="number"
                        className="form-control"
                        min="0"
                        placeholder="3"
                        value={nuevo.stockCritico}
                        onChange={(e) => setNuevo({ ...nuevo, stockCritico: e.target.value })}
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Descripción Técnica</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        placeholder="Especificaciones de maderas, cápsulas, herrajes…"
                        value={nuevo.descripcion}
                        onChange={(e) => setNuevo({ ...nuevo, descripcion: e.target.value })}
                      ></textarea>
                    </div>
                  </div>
                </div>
                <div className="modal-footer bg-light">
                  <button type="button" className="btn btn-secondary" onClick={() => setMostrarModal(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-amber fw-bold px-4">
                    Guardar Producto
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
